import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AdminDashboardDto,
  AttendanceReportDto,
  EmployeeDashboardDto
} from '../models/dashboard-reports.models';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiBaseUrl}/api/dashboard`;

  getAdminDashboard(): Observable<AdminDashboardDto> {
    return this.http.get<AdminDashboardDto>(`${this.apiUrl}/admin`);
  }

  getEmployeeDashboard(): Observable<EmployeeDashboardDto> {
    return this.http.get<EmployeeDashboardDto>(`${this.apiUrl}/employee`);
  }
}

@Injectable({ providedIn: 'root' })
export class ReportsService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiBaseUrl}/api/reports`;

  getDaily(date: string, department?: string): Observable<AttendanceReportDto> {
    let params = new HttpParams().set('date', date);
    if (department) params = params.set('department', department);
    return this.http.get<AttendanceReportDto>(`${this.apiUrl}/daily`, { params });
  }

  getMonthly(year: number, month: number, department?: string): Observable<AttendanceReportDto> {
    let params = new HttpParams().set('year', year).set('month', month);
    if (department) params = params.set('department', department);
    return this.http.get<AttendanceReportDto>(`${this.apiUrl}/monthly`, { params });
  }

  getByEmployee(employeeId: string, fromDate: string, toDate: string): Observable<AttendanceReportDto> {
    const params = new HttpParams().set('fromDate', fromDate).set('toDate', toDate);
    return this.http.get<AttendanceReportDto>(`${this.apiUrl}/employee/${employeeId}`, { params });
  }

  exportExcel(fromDate: string, toDate: string, employeeId?: string, department?: string): Observable<Blob> {
    let params = new HttpParams().set('fromDate', fromDate).set('toDate', toDate);
    if (employeeId) params = params.set('employeeId', employeeId);
    if (department) params = params.set('department', department);
    return this.http.get(`${this.apiUrl}/export/excel`, { params, responseType: 'blob' });
  }

  exportPdf(fromDate: string, toDate: string, employeeId?: string, department?: string): Observable<Blob> {
    let params = new HttpParams().set('fromDate', fromDate).set('toDate', toDate);
    if (employeeId) params = params.set('employeeId', employeeId);
    if (department) params = params.set('department', department);
    return this.http.get(`${this.apiUrl}/export/pdf`, { params, responseType: 'blob' });
  }
}
