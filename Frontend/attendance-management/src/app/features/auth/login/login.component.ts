import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  template: `
    <div class="login-page min-vh-100 d-flex align-items-center justify-content-center p-3">
      <div class="row g-0 login-card shadow-lg rounded-4 overflow-hidden bg-white w-100" style="max-width: 920px;">
        <!-- Left HRMS Brand Panel -->
        <div class="col-md-5 brand-panel text-white p-4 p-md-5 d-flex flex-column justify-content-between">
          <div>
            <div class="d-flex align-items-center gap-2 mb-4">
              <span class="brand-icon rounded-3 d-inline-flex align-items-center justify-content-center">
                <i class="bi bi-calendar2-check-fill"></i>
              </span>
              <span class="fs-5 fw-bold">AMS HRMS</span>
            </div>
            <h2 class="fw-bold mb-3">Attendance Management System</h2>
            <p class="text-white-50 mb-0">
              Track daily attendance, manage shifts, streamline leave approvals, and export real-time HRMS reports securely.
            </p>
          </div>
          <div class="pt-4 mt-4 border-top border-light border-opacity-25 small text-white-50">
            <i class="bi bi-shield-lock me-1"></i> Secured with JWT &amp; Role-Based Access Control
          </div>
        </div>

        <!-- Right Login Form Panel -->
        <div class="col-md-7 p-4 p-md-5 d-flex flex-column justify-content-center">
          <h3 class="fw-bold text-dark mb-1">Welcome back</h3>
          <p class="text-muted mb-4">Sign in with your organization email and password.</p>

          @if (errorMessage()) {
            <div class="alert alert-danger d-flex align-items-center gap-2 py-2" role="alert">
              <i class="bi bi-exclamation-triangle-fill"></i>
              <span>{{ errorMessage() }}</span>
            </div>
          }

          <form [formGroup]="form" (ngSubmit)="onSubmit()" novalidate>
            <div class="mb-3">
              <label for="email" class="form-label fw-semibold">Email address</label>
              <input
                id="email"
                type="email"
                class="form-control form-control-lg"
                placeholder="name@company.com"
                formControlName="email"
                [class.is-invalid]="isInvalid('email')"
                autocomplete="username"
              />
              @if (isInvalid('email')) {
                <div class="invalid-feedback">
                  @if (form.controls.email.errors?.['required']) {
                    Email is required.
                  } @else {
                    Please enter a valid email address.
                  }
                </div>
              }
            </div>

            <div class="mb-4">
              <label for="password" class="form-label fw-semibold">Password</label>
              <div class="input-group input-group-lg">
                <input
                  id="password"
                  [type]="showPassword() ? 'text' : 'password'"
                  class="form-control"
                  placeholder="Enter your password"
                  formControlName="password"
                  [class.is-invalid]="isInvalid('password')"
                  autocomplete="current-password"
                />
                <button
                  type="button"
                  class="btn btn-outline-secondary"
                  (click)="showPassword.set(!showPassword())"
                  [attr.aria-label]="showPassword() ? 'Hide password' : 'Show password'"
                >
                  <i class="bi" [class]="showPassword() ? 'bi-eye-slash' : 'bi-eye'"></i>
                </button>
              </div>
              @if (isInvalid('password')) {
                <div class="text-danger small mt-1">Password is required.</div>
              }
            </div>

            <button
              type="submit"
              class="btn btn-primary btn-lg w-100 fw-semibold d-flex align-items-center justify-content-center gap-2"
              [disabled]="isSubmitting()"
            >
              @if (isSubmitting()) {
                <span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                <span>Signing in...</span>
              } @else {
                <i class="bi bi-box-arrow-in-right"></i>
                <span>Sign In</span>
              }
            </button>
          </form>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .login-page {
      background: linear-gradient(135deg, #e2e8f0 0%, #f1f5f9 100%);
    }

    .brand-panel {
      background: linear-gradient(160deg, #0f172a 0%, #1e293b 65%, #1d4ed8 100%);
    }

    .brand-icon {
      width: 40px;
      height: 40px;
      background: linear-gradient(135deg, #1d4ed8, #16a34a);
      font-size: 1.25rem;
    }
  `]
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly showPassword = signal(false);
  protected readonly isSubmitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]]
  });

  protected isInvalid(controlName: 'email' | 'password'): boolean {
    const control = this.form.controls[controlName];
    return control.invalid && (control.dirty || control.touched);
  }

  protected onSubmit(): void {
    this.errorMessage.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    const { email, password } = this.form.getRawValue();

    this.authService.login({ email, password }).subscribe({
      next: (res) => {
        this.isSubmitting.set(false);
        this.toastService.success(`Welcome back, ${res.user.email} (${res.user.role})!`);
        void this.router.navigate(['/dashboard']);
      },
      error: (err: unknown) => {
        this.isSubmitting.set(false);
        if (err instanceof HttpErrorResponse) {
          this.errorMessage.set(
            err.status === 401
              ? 'Invalid email or password.'
              : 'Unable to sign in right now. Please try again.'
          );
        } else {
          this.errorMessage.set('An unexpected error occurred.');
        }
      }
    });
  }
}
