import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { STORAGE_KEYS } from '../constants/storage-keys.constants';
import { authGuard } from './auth.guard';
import { roleGuard } from './role.guard';

describe('Auth Guards', () => {
  const dummyRoute = {} as ActivatedRouteSnapshot;
  const dummyState = {} as RouterStateSnapshot;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    });
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('authGuard redirects unauthenticated user to /login', () => {
    const result = TestBed.runInInjectionContext(() => authGuard(dummyRoute, dummyState));
    expect(result instanceof UrlTree).toBeTrue();
    expect((result as UrlTree).toString()).toBe('/login');
  });

  it('roleGuard allows matching role and blocks non-matching role', () => {
    localStorage.setItem(STORAGE_KEYS.accessToken, 'tok');
    localStorage.setItem(STORAGE_KEYS.tokenExpiresAt, new Date(Date.now() + 60_000).toISOString());
    localStorage.setItem(
      STORAGE_KEYS.user,
      JSON.stringify({ id: '1', email: 'emp@ams.local', role: 'Employee', isActive: true, lastLoginAt: null })
    );

    const empGuard = roleGuard(['Admin', 'HR']);
    const denied = TestBed.runInInjectionContext(() => empGuard(dummyRoute, dummyState));
    expect(denied instanceof UrlTree).toBeTrue();
    expect((denied as UrlTree).toString()).toBe('/dashboard');

    const allowedGuard = roleGuard(['Employee', 'HR']);
    const allowed = TestBed.runInInjectionContext(() => allowedGuard(dummyRoute, dummyState));
    expect(allowed).toBeTrue();
  });
});
