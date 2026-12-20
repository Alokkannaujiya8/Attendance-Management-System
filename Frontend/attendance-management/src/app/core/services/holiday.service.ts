import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CreateHolidayRequest, HolidayDto } from '../models/employee.models';

@Injectable({ providedIn: 'root' })
export class HolidayService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiBaseUrl}/api/holidays`;

  getHolidays(year?: number): Observable<HolidayDto[]> {
    const params = year ? new HttpParams().set('year', year) : new HttpParams();
    return this.http.get<HolidayDto[]>(this.apiUrl, { params });
  }

  create(payload: CreateHolidayRequest): Observable<HolidayDto> {
    return this.http.post<HolidayDto>(this.apiUrl, payload);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
