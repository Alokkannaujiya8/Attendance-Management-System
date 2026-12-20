import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('stores session signals after login and clears on clearSession', () => {
    const future = new Date(Date.now() + 60 * 60 * 1000).toISOString();

    service.login({ email: 'admin@ams.local', password: 'secret' }).subscribe();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/api/auth/login`);
    expect(req.request.method).toBe('POST');
    req.flush({
      accessToken: 'jwt-token',
      expiresAtUtc: future,
      user: { id: '1', email: 'admin@ams.local', role: 'Admin', isActive: true, lastLoginAt: null }
    });

    expect(service.isAuthenticated()).toBeTrue();
    expect(service.userRole()).toBe('Admin');
    expect(service.hasRole('Admin', 'HR')).toBeTrue();

    service.clearSession();
    expect(service.isAuthenticated()).toBeFalse();
    expect(service.userRole()).toBeNull();
  });
});
