import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ShiftDto } from '../../../core/models/shift.models';
import { EmployeeService } from '../../../core/services/employee.service';
import { ShiftService } from '../../../core/services/shift.service';
import { ToastService } from '../../../core/services/toast.service';
import { extractHttpErrorMessage } from '../../../core/utils/http-error.util';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';

@Component({
  selector: 'app-employee-form',
  imports: [ReactiveFormsModule, RouterLink, PageHeaderComponent],
  templateUrl: './employee-form.component.html',
  styleUrl: './employee-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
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
    this.errorMessage.set(extractHttpErrorMessage(err, 'Could not save employee.'));
  }
}
