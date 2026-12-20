import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { AttendanceRecordDto } from '../../core/models/attendance.models';
import { EmployeeDto, PagedResult } from '../../core/models/employee.models';
import { AttendanceService } from '../../core/services/attendance.service';
import { AuthService } from '../../core/services/auth.service';
import { EmployeeService } from '../../core/services/employee.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-attendance',
  imports: [ReactiveFormsModule, FormsModule, DatePipe],
  template: `
    <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
      <div>
        <h3 class="fw-bold mb-1">Attendance</h3>
        <p class="text-muted mb-0">Daily check-in/check-out, manual marking, and attendance history.</p>
      </div>
    </div>

    <div class="row g-3 mb-4">
      <!-- Quick Check-In / Check-Out Card -->
      <div class="col-lg-5">
        <div class="ams-card p-4 h-100">
          <h5 class="fw-bold mb-3"><i class="bi bi-clock-history text-primary me-2"></i>Today's Attendance</h5>
          @if (today(); as rec) {
            <div class="d-flex flex-wrap gap-2 mb-3">
              <span class="badge px-3 py-2" [class]="statusBadge(rec.status)">{{ rec.status }}</span>
              @if (rec.isLate) { <span class="badge text-bg-warning px-3 py-2">Late Arrival</span> }
              @if (rec.isEarlyDeparture) { <span class="badge text-bg-info px-3 py-2">Early Departure</span> }
            </div>
            <div class="row g-2 mb-3 small">
              <div class="col-4">
                <div class="text-muted">Check-In</div>
                <div class="fw-semibold">{{ rec.checkInTime ? (rec.checkInTime | date:'shortTime') : '—' }}</div>
              </div>
              <div class="col-4">
                <div class="text-muted">Check-Out</div>
                <div class="fw-semibold">{{ rec.checkOutTime ? (rec.checkOutTime | date:'shortTime') : '—' }}</div>
              </div>
              <div class="col-4">
                <div class="text-muted">Hours</div>
                <div class="fw-semibold">{{ rec.workingHours }} hrs</div>
              </div>
            </div>
          } @else {
            <p class="text-muted small mb-3">You have not checked in yet today.</p>
          }

          <div class="mb-3">
            <input type="text" class="form-control" placeholder="Optional remarks..." [ngModel]="remarks()" (ngModelChange)="remarks.set($event)" />
          </div>

          <div class="d-flex gap-2">
            <button
              type="button"
              class="btn btn-success flex-grow-1"
              [disabled]="busy() || today() !== null"
              (click)="doCheckIn()"
            >
              <i class="bi bi-box-arrow-in-right me-1"></i> Check In
            </button>
            <button
              type="button"
              class="btn btn-danger flex-grow-1"
              [disabled]="busy() || !today() || !today()?.checkInTime || !!today()?.checkOutTime"
              (click)="doCheckOut()"
            >
              <i class="bi bi-box-arrow-right me-1"></i> Check Out
            </button>
          </div>
        </div>
      </div>

      <!-- Admin / HR Manual Mark Card -->
      @if (canManage()) {
        <div class="col-lg-7">
          <div class="ams-card p-4 h-100">
            <h5 class="fw-bold mb-3"><i class="bi bi-check2-square text-success me-2"></i>Mark Attendance (Admin / HR)</h5>
            <form [formGroup]="markForm" (ngSubmit)="submitMark()" novalidate>
              <div class="row g-2">
                <div class="col-md-5">
                  <label class="form-label small fw-semibold">Employee *</label>
                  <select class="form-select" formControlName="employeeId">
                    <option value="">-- Select Employee --</option>
                    @for (emp of employees(); track emp.id) {
                      <option [value]="emp.id">{{ emp.employeeCode }} - {{ emp.fullName }}</option>
                    }
                  </select>
                </div>
                <div class="col-md-4">
                  <label class="form-label small fw-semibold">Date *</label>
                  <input type="date" class="form-control" formControlName="attendanceDate" />
                </div>
                <div class="col-md-3">
                  <label class="form-label small fw-semibold">Status *</label>
                  <select class="form-select" formControlName="status">
                    <option [ngValue]="1">Present</option>
                    <option [ngValue]="2">Absent</option>
                    <option [ngValue]="3">Half-Day</option>
                  </select>
                </div>
                <div class="col-md-4">
                  <label class="form-label small fw-semibold">Check-In (Optional)</label>
                  <input type="time" class="form-control" formControlName="checkIn" />
                </div>
                <div class="col-md-4">
                  <label class="form-label small fw-semibold">Check-Out (Optional)</label>
                  <input type="time" class="form-control" formControlName="checkOut" />
                </div>
                <div class="col-md-4">
                  <label class="form-label small fw-semibold">Remarks</label>
                  <input type="text" class="form-control" formControlName="remarks" placeholder="Note..." />
                </div>
              </div>
              <div class="d-flex justify-content-end mt-3">
                <button type="submit" class="btn btn-primary" [disabled]="busy() || markForm.invalid">
                  Save Attendance
                </button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>

    <!-- Filters & History Table -->
    <div class="ams-card p-3 mb-3">
      <div class="row g-2 align-items-end">
        <div class="col-6 col-md-3">
          <label class="form-label small fw-semibold text-muted">From Date</label>
          <input type="date" class="form-control" [ngModel]="fromDate()" (ngModelChange)="fromDate.set($event)" />
        </div>
        <div class="col-6 col-md-3">
          <label class="form-label small fw-semibold text-muted">To Date</label>
          <input type="date" class="form-control" [ngModel]="toDate()" (ngModelChange)="toDate.set($event)" />
        </div>
        <div class="col-6 col-md-3">
          <label class="form-label small fw-semibold text-muted">Status</label>
          <select class="form-select" [ngModel]="statusFilter()" (ngModelChange)="statusFilter.set($event)">
            <option value="">All Statuses</option>
            <option value="Present">Present</option>
            <option value="Absent">Absent</option>
            <option value="HalfDay">Half-Day</option>
            <option value="OnLeave">On Leave</option>
          </select>
        </div>
        <div class="col-6 col-md-3">
          <button type="button" class="btn btn-outline-primary w-100" (click)="loadHistory(1)">
            <i class="bi bi-funnel me-1"></i> Apply Filter
          </button>
        </div>
      </div>
    </div>

    <div class="ams-card overflow-hidden">
      <div class="table-responsive">
        <table class="table table-hover align-middle mb-0">
          <thead class="table-light">
            <tr>
              <th>Date</th>
              <th>Employee</th>
              <th>Check-In</th>
              <th>Check-Out</th>
              <th>Hours</th>
              <th>Status</th>
              <th>Flags</th>
            </tr>
          </thead>
          <tbody>
            @for (row of history().items; track row.id) {
              <tr>
                <td class="fw-semibold">{{ row.attendanceDate }}</td>
                <td>
                  <div class="fw-semibold">{{ row.employeeName }}</div>
                  <div class="small text-muted">{{ row.employeeCode }} &bull; {{ row.department }}</div>
                </td>
                <td>{{ row.checkInTime ? (row.checkInTime | date:'shortTime') : '—' }}</td>
                <td>{{ row.checkOutTime ? (row.checkOutTime | date:'shortTime') : '—' }}</td>
                <td>{{ row.workingHours }}</td>
                <td><span class="badge" [class]="statusBadge(row.status)">{{ row.status }}</span></td>
                <td>
                  @if (row.isLate) { <span class="badge text-bg-warning me-1">Late</span> }
                  @if (row.isEarlyDeparture) { <span class="badge text-bg-info">Early</span> }
                  @if (!row.isLate && !row.isEarlyDeparture) { <span class="text-muted small">—</span> }
                </td>
              </tr>
            } @empty {
              <tr><td colspan="7" class="text-center text-muted py-4">No attendance records found.</td></tr>
            }
          </tbody>
        </table>
      </div>
      <div class="d-flex justify-content-between align-items-center px-3 py-2 border-top bg-light">
        <small class="text-muted">{{ history().totalCount }} total records</small>
        <div class="btn-group btn-group-sm">
          <button type="button" class="btn btn-outline-secondary" [disabled]="!history().hasPreviousPage" (click)="loadHistory(history().page - 1)">Prev</button>
          <button type="button" class="btn btn-outline-secondary" [disabled]="!history().hasNextPage" (click)="loadHistory(history().page + 1)">Next</button>
        </div>
      </div>
    </div>
  `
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
      error: () => this.toastService.error('Unable to load attendance history.')
    });
  }

  protected statusBadge(status: string): string {
    switch (status) {
      case 'Present': return 'text-bg-success';
      case 'Absent': return 'text-bg-danger';
      case 'HalfDay': return 'text-bg-warning';
      case 'OnLeave': return 'text-bg-info';
      default: return 'text-bg-secondary';
    }
  }

  private loadToday(): void {
    this.attendanceService.getToday().subscribe({
      next: (rec) => this.today.set(rec),
      error: () => undefined
    });
  }

  private handleError(err: unknown): void {
    this.busy.set(false);
    if (err instanceof HttpErrorResponse && err.error?.detail) {
      this.toastService.error(err.error.detail);
    } else if (err instanceof HttpErrorResponse && err.error?.message) {
      this.toastService.error(err.error.message);
    } else {
      this.toastService.error('Operation failed.');
    }
  }
}
