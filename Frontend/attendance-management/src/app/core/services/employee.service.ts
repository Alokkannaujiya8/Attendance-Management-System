import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PagedResult } from '../models/common.models';
import {
  CreateEmployeeRequest,
  EmployeeDto,
  UpdateEmployeeRequest
} from '../models/employee.models';

@Injectable({ providedIn: 'root' })
export class EmployeeService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiBaseUrl}/api/employees`;

  getEmployees(filters: {
    search?: string;
    department?: string;
    isActive?: boolean | null;
    page?: number;
    pageSize?: number;
  }): Observable<PagedResult<EmployeeDto>> {
    let params = new HttpParams()
      .set('page', filters.page ?? 1)
      .set('pageSize', filters.pageSize ?? 10);

    if (filters.search?.trim()) params = params.set('search', filters.search.trim());
    if (filters.department?.trim()) params = params.set('department', filters.department.trim());
    if (filters.isActive !== null && filters.isActive !== undefined) {
      params = params.set('isActive', String(filters.isActive));
    }

    return this.http.get<PagedResult<EmployeeDto>>(this.apiUrl, { params });
  }

  getDepartments(): Observable<string[]> {
    return this.http.get<string[]>(`${this.apiUrl}/departments`);
  }

  getById(id: string): Observable<EmployeeDto> {
    return this.http.get<EmployeeDto>(`${this.apiUrl}/${id}`);
  }

  getMyProfile(): Observable<EmployeeDto> {
    return this.http.get<EmployeeDto>(`${this.apiUrl}/me`);
  }

  create(payload: CreateEmployeeRequest): Observable<EmployeeDto> {
    return this.http.post<EmployeeDto>(this.apiUrl, payload);
  }

  update(id: string, payload: UpdateEmployeeRequest): Observable<EmployeeDto> {
    return this.http.put<EmployeeDto>(`${this.apiUrl}/${id}`, payload);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
