import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ShiftDto } from '../../core/models/employee.models';
import { EmployeeService } from '../../core/services/employee.service';
import { ShiftService } from '../../core/services/shift.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-employee-form',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="d-flex align-items-center justify-content-between mb-4">
      <div>
        <h3 class="fw-bold mb-1">{{ isEdit() ? 'Edit Employee' : 'Add Employee' }}</h3>
        <p class="text-muted mb-0">Fill in employee details and assign a working shift.</p>
      </div>
      <a routerLink="/employees" class="btn btn-outline-secondary">
        <i class="bi bi-arrow-left me-1"></i> Back to List
      </a>
    </div>

    <div class="ams-card p-4">
      @if (errorMessage()) {
        <div class="alert alert-danger">{{ errorMessage() }}</div>
      }

      <form [formGroup]="form" (ngSubmit)="onSubmit()" novalidate>
        <div class="row g-3">
          <div class="col-md-4">
            <label class="form-label fw-semibold">Employee Code *</label>
            <input type="text" class="form-control" formControlName="employeeCode" [readonly]="isEdit()" [class.is-invalid]="invalid('employeeCode')" placeholder="EMP-001" />
            <div class="invalid-feedback">Employee code is required.</div>
          </div>

          <div class="col-md-4">
            <label class="form-label fw-semibold">First Name *</label>
            <input type="text" class="form-control" formControlName="firstName" [class.is-invalid]="invalid('firstName')" />
            <div class="invalid-feedback">First name is required.</div>
          </div>

          <div class="col-md-4">
            <label class="form-label fw-semibold">Last Name *</label>
            <input type="text" class="form-control" formControlName="lastName" [class.is-invalid]="invalid('lastName')" />
            <div class="invalid-feedback">Last name is required.</div>
          </div>

          <div class="col-md-6">
            <label class="form-label fw-semibold">Email *</label>
            <input type="email" class="form-control" formControlName="email" [class.is-invalid]="invalid('email')" placeholder="employee@company.com" />
            <div class="invalid-feedback">Valid email is required.</div>
          </div>

          <div class="col-md-6">
            <label class="form-label fw-semibold">Phone</label>
            <input type="text" class="form-control" formControlName="phone" placeholder="+91 ..." />
          </div>

          <div class="col-md-4">
            <label class="form-label fw-semibold">Department *</label>
            <input type="text" class="form-control" formControlName="department" [class.is-invalid]="invalid('department')" placeholder="Engineering" />
            <div class="invalid-feedback">Department is required.</div>
          </div>

          <div class="col-md-4">
            <label class="form-label fw-semibold">Designation *</label>
            <input type="text" class="form-control" formControlName="designation" [class.is-invalid]="invalid('designation')" placeholder="Software Engineer" />
            <div class="invalid-feedback">Designation is required.</div>
          </div>

          <div class="col-md-4">
            <label class="form-label fw-semibold">Date of Joining *</label>
            <input type="date" class="form-control" formControlName="dateOfJoining" [class.is-invalid]="invalid('dateOfJoining')" />
            <div class="invalid-feedback">Date of joining is required.</div>
          </div>

          <div class="col-md-6">
            <label class="form-label fw-semibold">Assigned Shift</label>
            <select class="form-select" formControlName="shiftId">
              <option value="">-- Select Shift --</option>
              @for (s of shifts(); track s.id) {
                <option [value]="s.id">{{ s.name }} ({{ s.startTime.slice(0,5) }} - {{ s.endTime.slice(0,5) }})</option>
              }
            </select>
          </div>

          @if (isEdit()) {
            <div class="col-md-6 d-flex align-items-end">
              <div class="form-check form-switch mb-2">
                <input class="form-check-input" type="checkbox" id="isActive" formControlName="isActive" />
                <label class="form-check-label fw-semibold" for="isActive">Active Employee</label>
              </div>
            </div>
          } @else {
            <div class="col-12 mt-4">
              <h6 class="fw-bold border-bottom pb-2 mb-3">Optional Login Account</h6>
              <div class="row g-3">
                <div class="col-md-6">
                  <label class="form-label fw-semibold">Initial Password (min 8 chars)</label>
                  <input type="password" class="form-control" formControlName="initialPassword" placeholder="Leave blank to skip login creation" [class.is-invalid]="invalid('initialPassword')" />
                  <div class="invalid-feedback">Password must be at least 8 characters.</div>
                </div>
                <div class="col-md-6">
                  <label class="form-label fw-semibold">Portal Role</label>
                  <select class="form-select" formControlName="loginRole">
                    <option value="Employee">Employee</option>
                    <option value="HR">HR</option>
                    <option value="Admin">Admin</option>
                  </select>
                </div>
              </div>
            </div>
          }
        </div>

        <div class="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
          <a routerLink="/employees" class="btn btn-outline-secondary">Cancel</a>
          <button type="submit" class="btn btn-primary px-4" [disabled]="saving()">
            @if (saving()) { <span class="spinner-border spinner-border-sm me-1"></span> }
            {{ isEdit() ? 'Update Employee' : 'Create Employee' }}
          </button>
        </div>
      </form>
    </div>
  `
})
export class EmployeeFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly employeeService = inject(EmployeeService);
  private readonly shiftService = inject(ShiftService);
  private readonly toastService = inject(ToastService);

  protected readonly isEdit = signal(false);
  protected readonly employeeId = signal<string | null>(null);
  protected readonly shifts = signal<ShiftDto[]>([]);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    employeeCode: ['', Validators.required],
    firstName: ['', Validators.required],
    lastName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    phone: [''],
    department: ['', Validators.required],
    designation: ['', Validators.required],
    dateOfJoining: [new Date().toISOString().slice(0, 10), Validators.required],
    shiftId: [''],
    isActive: [true],
    initialPassword: ['', [Validators.minLength(8)]],
    loginRole: ['Employee' as 'Admin' | 'HR' | 'Employee']
  });

  ngOnInit(): void {
    this.shiftService.getShifts(true).subscribe({
      next: (list) => this.shifts.set(list),
      error: () => undefined
    });

    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.isEdit.set(true);
      this.employeeId.set(id);
      this.employeeService.getById(id).subscribe({
        next: (emp) => {
          this.form.patchValue({
            employeeCode: emp.employeeCode,
            firstName: emp.firstName,
            lastName: emp.lastName,
            email: emp.email,
            phone: emp.phone,
            department: emp.department,
            designation: emp.designation,
            dateOfJoining: emp.dateOfJoining,
            shiftId: emp.shiftId ?? '',
            isActive: emp.isActive
          });
        },
        error: () => {
          this.toastService.error('Employee not found.');
          void this.router.navigate(['/employees']);
        }
      });
    }
  }

  protected invalid(name: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.dirty || c.touched);
  }

  protected onSubmit(): void {
    this.errorMessage.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const v = this.form.getRawValue();
    this.saving.set(true);

    if (this.isEdit() && this.employeeId()) {
      this.employeeService
        .update(this.employeeId()!, {
          firstName: v.firstName,
          lastName: v.lastName,
          email: v.email,
          phone: v.phone,
          department: v.department,
          designation: v.designation,
          dateOfJoining: v.dateOfJoining,
          shiftId: v.shiftId || null,
          isActive: v.isActive
        })
        .subscribe({
          next: () => {
            this.saving.set(false);
            this.toastService.success('Employee updated successfully.');
            void this.router.navigate(['/employees']);
          },
          error: (err) => this.handleError(err)
        });
    } else {
      this.employeeService
        .create({
          employeeCode: v.employeeCode,
          firstName: v.firstName,
          lastName: v.lastName,
          email: v.email,
          phone: v.phone,
          department: v.department,
          designation: v.designation,
          dateOfJoining: v.dateOfJoining,
          shiftId: v.shiftId || null,
          initialPassword: v.initialPassword || null,
          loginRole: v.initialPassword ? v.loginRole : null
        })
        .subscribe({
          next: () => {
            this.saving.set(false);
            this.toastService.success('Employee created successfully.');
            void this.router.navigate(['/employees']);
          },
          error: (err) => this.handleError(err)
        });
    }
  }

  private handleError(err: unknown): void {
    this.saving.set(false);
    if (err instanceof HttpErrorResponse && err.error?.detail) {
      this.errorMessage.set(err.error.detail);
    } else {
      this.errorMessage.set('Could not save employee. Please check inputs.');
    }
  }
}
