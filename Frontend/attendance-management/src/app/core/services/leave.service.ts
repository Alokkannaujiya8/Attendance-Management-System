import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PagedResult } from '../models/employee.models';
import { ApplyLeaveRequest, LeaveRequestDto } from '../models/leave.models';

@Injectable({ providedIn: 'root' })
export class LeaveService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiBaseUrl}/api/leaves`;

  apply(payload: ApplyLeaveRequest): Observable<LeaveRequestDto> {
    return this.http.post<LeaveRequestDto>(`${this.apiUrl}/apply`, payload);
  }

  getMyLeaves(page = 1, pageSize = 15): Observable<PagedResult<LeaveRequestDto>> {
    const params = new HttpParams().set('page', page).set('pageSize', pageSize);
    return this.http.get<PagedResult<LeaveRequestDto>>(`${this.apiUrl}/my`, { params });
  }

  getPending(page = 1, pageSize = 20): Observable<PagedResult<LeaveRequestDto>> {
    const params = new HttpParams().set('page', page).set('pageSize', pageSize);
    return this.http.get<PagedResult<LeaveRequestDto>>(`${this.apiUrl}/pending`, { params });
  }

  getAll(status?: string, page = 1, pageSize = 15): Observable<PagedResult<LeaveRequestDto>> {
    let params = new HttpParams().set('page', page).set('pageSize', pageSize);
    if (status) params = params.set('status', status);
    return this.http.get<PagedResult<LeaveRequestDto>>(this.apiUrl, { params });
  }

  approve(id: string, remarks?: string): Observable<LeaveRequestDto> {
    return this.http.post<LeaveRequestDto>(`${this.apiUrl}/${id}/approve`, { remarks: remarks || null });
  }

  reject(id: string, remarks?: string): Observable<LeaveRequestDto> {
    return this.http.post<LeaveRequestDto>(`${this.apiUrl}/${id}/reject`, { remarks: remarks || null });
  }
}
