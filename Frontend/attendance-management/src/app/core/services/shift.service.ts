import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { SaveShiftRequest, ShiftDto } from '../models/employee.models';

@Injectable({ providedIn: 'root' })
export class ShiftService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiBaseUrl}/api/shifts`;

  getShifts(activeOnly = false): Observable<ShiftDto[]> {
    const params = new HttpParams().set('activeOnly', String(activeOnly));
    return this.http.get<ShiftDto[]>(this.apiUrl, { params });
  }

  create(payload: SaveShiftRequest): Observable<ShiftDto> {
    return this.http.post<ShiftDto>(this.apiUrl, payload);
  }

  update(id: string, payload: SaveShiftRequest): Observable<ShiftDto> {
    return this.http.put<ShiftDto>(`${this.apiUrl}/${id}`, payload);
  }
}
