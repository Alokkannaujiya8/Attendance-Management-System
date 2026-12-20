import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthUser, LoginRequest, LoginResponse, UserRole } from '../models/auth.models';

const TOKEN_KEY = 'ams_access_token';
const EXPIRES_KEY = 'ams_token_expires_at';
const USER_KEY = 'ams_user';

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
        localStorage.setItem(TOKEN_KEY, response.accessToken);
        localStorage.setItem(EXPIRES_KEY, response.expiresAtUtc);
        localStorage.setItem(USER_KEY, JSON.stringify(response.user));
        this._token.set(response.accessToken);
        this._currentUser.set(response.user);
      })
    );
  }

  refreshProfile(): Observable<AuthUser> {
    return this.http.get<AuthUser>(`${this.apiUrl}/me`).pipe(
      tap((user) => {
        localStorage.setItem(USER_KEY, JSON.stringify(user));
        this._currentUser.set(user);
      })
    );
  }

  logout(redirect = true): void {
    const hasToken = this._token() !== null;
    if (hasToken) {
      this.http.post(`${this.apiUrl}/logout`, {}).subscribe({ error: () => undefined });
    }
    this.clearSession();
    if (redirect) {
      void this.router.navigate(['/login']);
    }
  }

  clearSession(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(EXPIRES_KEY);
    localStorage.removeItem(USER_KEY);
    this._token.set(null);
    this._currentUser.set(null);
  }

  hasRole(...roles: UserRole[]): boolean {
    const role = this.userRole();
    return role !== null && roles.includes(role);
  }

  private readValidToken(): string | null {
    const token = localStorage.getItem(TOKEN_KEY);
    const expiresAt = localStorage.getItem(EXPIRES_KEY);
    if (!token || !expiresAt) {
      return null;
    }
    if (new Date(expiresAt).getTime() <= Date.now()) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(EXPIRES_KEY);
      localStorage.removeItem(USER_KEY);
      return null;
    }
    return token;
  }

  private readStoredUser(): AuthUser | null {
    if (!this.readValidToken()) {
      return null;
    }
    const raw = localStorage.getItem(USER_KEY);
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
