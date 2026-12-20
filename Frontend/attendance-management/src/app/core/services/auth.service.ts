import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { STORAGE_KEYS } from '../constants/storage-keys.constants';
import { AuthUser, LoginRequest, LoginResponse, UserRole } from '../models/auth.models';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly apiUrl = `${environment.apiBaseUrl}/api/auth`;

  private readonly _token = signal<string | null>(this.readValidToken());
  private readonly _currentUser = signal<AuthUser | null>(this.readStoredUser());

  readonly token = this._token.asReadonly();
  readonly currentUser = this._currentUser.asReadonly();
  readonly isAuthenticated = computed(() => this._token() !== null && this._currentUser() !== null);
  readonly userRole = computed<UserRole | null>(() => this._currentUser()?.role ?? null);

  login(request: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/login`, request).pipe(
      tap((response) => {
        localStorage.setItem(STORAGE_KEYS.accessToken, response.accessToken);
        localStorage.setItem(STORAGE_KEYS.tokenExpiresAt, response.expiresAtUtc);
        localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(response.user));
        this._token.set(response.accessToken);
        this._currentUser.set(response.user);
      })
    );
  }

  refreshProfile(): Observable<AuthUser> {
    return this.http.get<AuthUser>(`${this.apiUrl}/me`).pipe(
      tap((user) => {
        localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user));
        this._currentUser.set(user);
      })
    );
  }

  logout(redirect = true): void {
    if (this._token() !== null) {
      this.http.post(`${this.apiUrl}/logout`, {}).subscribe({ error: () => undefined });
    }
    this.clearSession();
    if (redirect) {
      void this.router.navigate(['/login']);
    }
  }

  clearSession(): void {
    localStorage.removeItem(STORAGE_KEYS.accessToken);
    localStorage.removeItem(STORAGE_KEYS.tokenExpiresAt);
    localStorage.removeItem(STORAGE_KEYS.user);
    this._token.set(null);
    this._currentUser.set(null);
  }

  hasRole(...roles: UserRole[]): boolean {
    const role = this.userRole();
    return role !== null && roles.includes(role);
  }

  private readValidToken(): string | null {
    const token = localStorage.getItem(STORAGE_KEYS.accessToken);
    const expiresAt = localStorage.getItem(STORAGE_KEYS.tokenExpiresAt);
    if (!token || !expiresAt) {
      return null;
    }
    if (new Date(expiresAt).getTime() <= Date.now()) {
      localStorage.removeItem(STORAGE_KEYS.accessToken);
      localStorage.removeItem(STORAGE_KEYS.tokenExpiresAt);
      localStorage.removeItem(STORAGE_KEYS.user);
      return null;
    }
    return token;
  }

  private readStoredUser(): AuthUser | null {
    if (!this.readValidToken()) {
      return null;
    }
    const raw = localStorage.getItem(STORAGE_KEYS.user);
    if (!raw) {
      return null;
    }
    try {
      return JSON.parse(raw) as AuthUser;
    } catch {
      return null;
    }
  }
}
