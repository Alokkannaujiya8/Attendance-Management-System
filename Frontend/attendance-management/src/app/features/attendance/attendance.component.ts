import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { AttendanceRecordDto } from '../../core/models/attendance.models';
import { PagedResult } from '../../core/models/common.models';
import { EmployeeDto } from '../../core/models/employee.models';
import { AttendanceService } from '../../core/services/attendance.service';
import { AuthService } from '../../core/services/auth.service';
import { EmployeeService } from '../../core/services/employee.service';
import { ToastService } from '../../core/services/toast.service';
import { extractHttpErrorMessage } from '../../core/utils/http-error.util';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-attendance',
  imports: [
    ReactiveFormsModule,
    FormsModule,
    DatePipe,
    PageHeaderComponent,
    StatusBadgeComponent,
    PaginationComponent,
    EmptyStateComponent
  ],
  templateUrl: './attendance.component.html',
  styleUrl: './attendance.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AttendanceComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly attendanceService = inject(AttendanceService);
  private readonly employeeService = inject(EmployeeService);
  private readonly toastService = inject(ToastService);

  protected readonly canManage = computed(() => this.authService.hasRole('Admin', 'HR'));
  protected readonly today = signal<AttendanceRecordDto | null>(null);
  protected readonly employees = signal<EmployeeDto[]>([]);
  protected readonly remarks = signal('');
  protected readonly busy = signal(false);
  protected readonly fromDate = signal('');
  protected readonly toDate = signal('');
  protected readonly statusFilter = signal('');
  protected readonly history = signal<PagedResult<AttendanceRecordDto>>({
    items: [],
    totalCount: 0,
    page: 1,
    pageSize: 15,
    totalPages: 0,
    hasPreviousPage: false,
    hasNextPage: false
  });

  protected readonly markForm = this.fb.nonNullable.group({
    employeeId: ['', Validators.required],
    attendanceDate: [new Date().toISOString().slice(0, 10), Validators.required],
    status: [1 as 1 | 2 | 3, Validators.required],
    checkIn: ['09:00'],
    checkOut: ['18:00'],
    remarks: ['']
  });

  ngOnInit(): void {
    this.loadToday();
    this.loadHistory(1);
    if (this.canManage()) {
      this.employeeService.getEmployees({ isActive: true, page: 1, pageSize: 100 }).subscribe({
        next: (res) => this.employees.set(res.items),
        error: () => undefined
      });
    }
  }

  protected doCheckIn(): void {
    this.busy.set(true);
    this.attendanceService.checkIn(this.remarks()).subscribe({
      next: (rec) => {
        this.busy.set(false);
        this.remarks.set('');
        this.today.set(rec);
        this.toastService.success('Checked in successfully.');
        this.loadHistory(1);
      },
      error: (err) => this.handleError(err)
    });
  }

  protected doCheckOut(): void {
    this.busy.set(true);
    this.attendanceService.checkOut(this.remarks()).subscribe({
      next: (rec) => {
        this.busy.set(false);
        this.remarks.set('');
        this.today.set(rec);
        this.toastService.success(`Checked out (${rec.workingHours} hrs - ${rec.status}).`);
        this.loadHistory(1);
      },
      error: (err) => this.handleError(err)
    });
  }

  protected submitMark(): void {
    if (this.markForm.invalid) return;
    const v = this.markForm.getRawValue();
    this.busy.set(true);
    this.attendanceService.mark({
      employeeId: v.employeeId,
      attendanceDate: v.attendanceDate,
      status: v.status,
      checkInTime: v.status === 2 || !v.checkIn ? null : `${v.attendanceDate}T${v.checkIn}:00`,
      checkOutTime: v.status === 2 || !v.checkOut ? null : `${v.attendanceDate}T${v.checkOut}:00`,
      remarks: v.remarks || null
    }).subscribe({
      next: () => {
        this.busy.set(false);
        this.toastService.success('Attendance marked successfully.');
        this.loadHistory(1);
      },
      error: (err) => this.handleError(err)
    });
  }

  protected loadHistory(page: number): void {
    this.attendanceService.getHistory({
      fromDate: this.fromDate() || undefined,
      toDate: this.toDate() || undefined,
      status: this.statusFilter() || undefined,
      page,
      pageSize: 15
    }).subscribe({
      next: (res) => this.history.set(res),
      error: (err) => this.toastService.error(extractHttpErrorMessage(err, 'Unable to load attendance history.'))
    });
  }

  private loadToday(): void {
    this.attendanceService.getToday().subscribe({
      next: (rec) => this.today.set(rec),
      error: () => undefined
    });
  }

  private handleError(err: unknown): void {
    this.busy.set(false);
    this.toastService.error(extractHttpErrorMessage(err, 'Operation failed.'));
  }
}
