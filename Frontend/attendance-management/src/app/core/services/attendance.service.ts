import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AttendanceRecordDto,
  MarkAttendanceRequest,
  MonthlyAttendanceSummaryDto
} from '../models/attendance.models';
import { PagedResult } from '../models/employee.models';

@Injectable({ providedIn: 'root' })
export class AttendanceService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiBaseUrl}/api/attendance`;

  getToday(): Observable<AttendanceRecordDto | null> {
    return this.http.get<AttendanceRecordDto | null>(`${this.apiUrl}/today`);
  }

  checkIn(remarks?: string): Observable<AttendanceRecordDto> {
    return this.http.post<AttendanceRecordDto>(`${this.apiUrl}/check-in`, { remarks: remarks || null });
  }

  checkOut(remarks?: string): Observable<AttendanceRecordDto> {
    return this.http.post<AttendanceRecordDto>(`${this.apiUrl}/check-out`, { remarks: remarks || null });
  }

  mark(payload: MarkAttendanceRequest): Observable<AttendanceRecordDto> {
    return this.http.post<AttendanceRecordDto>(`${this.apiUrl}/mark`, payload);
  }

  getHistory(filters: {
    employeeId?: string;
    fromDate?: string;
    toDate?: string;
    status?: string;
    page?: number;
    pageSize?: number;
  }): Observable<PagedResult<AttendanceRecordDto>> {
    let params = new HttpParams()
      .set('page', filters.page ?? 1)
      .set('pageSize', filters.pageSize ?? 15);

    if (filters.employeeId) params = params.set('employeeId', filters.employeeId);
    if (filters.fromDate) params = params.set('fromDate', filters.fromDate);
    if (filters.toDate) params = params.set('toDate', filters.toDate);
    if (filters.status) params = params.set('status', filters.status);

    return this.http.get<PagedResult<AttendanceRecordDto>>(`${this.apiUrl}/history`, { params });
  }

  getMonthly(year: number, month: number, employeeId?: string): Observable<MonthlyAttendanceSummaryDto> {
    let params = new HttpParams().set('year', year).set('month', month);
    if (employeeId) params = params.set('employeeId', employeeId);
    return this.http.get<MonthlyAttendanceSummaryDto>(`${this.apiUrl}/monthly`, { params });
  }
}
