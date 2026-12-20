import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AttendanceReportDto } from '../../core/models/dashboard-reports.models';
import { EmployeeDto } from '../../core/models/employee.models';
import { ReportsService } from '../../core/services/dashboard-reports.service';
import { EmployeeService } from '../../core/services/employee.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-reports',
  imports: [FormsModule, DatePipe],
  template: `
    <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
      <div>
        <h3 class="fw-bold mb-1">Reports &amp; Analytics</h3>
        <p class="text-muted mb-0">Daily, monthly, and employee-wise attendance reports with Excel &amp; PDF exports.</p>
      </div>
      <div class="d-flex gap-2">
        <button type="button" class="btn btn-success" [disabled]="exporting()" (click)="downloadExcel()">
          <i class="bi bi-file-earmark-excel me-1"></i> Export Excel
        </button>
        <button type="button" class="btn btn-danger" [disabled]="exporting()" (click)="downloadPdf()">
          <i class="bi bi-file-earmark-pdf me-1"></i> Export PDF
        </button>
      </div>
    </div>

    <!-- Filters -->
    <div class="ams-card p-3 mb-4">
      <div class="row g-2 align-items-end">
        <div class="col-6 col-md-2">
          <label class="form-label small fw-semibold text-muted">Report Type</label>
          <select class="form-select" [ngModel]="mode()" (ngModelChange)="mode.set($event)">
            <option value="monthly">Monthly</option>
            <option value="daily">Daily</option>
            <option value="employee">Employee-wise</option>
          </select>
        </div>

        @if (mode() === 'daily') {
          <div class="col-6 col-md-3">
            <label class="form-label small fw-semibold text-muted">Date</label>
            <input type="date" class="form-control" [ngModel]="selectedDate()" (ngModelChange)="selectedDate.set($event)" />
          </div>
        } @else if (mode() === 'monthly') {
          <div class="col-3 col-md-2">
            <label class="form-label small fw-semibold text-muted">Year</label>
            <input type="number" class="form-control" [ngModel]="year()" (ngModelChange)="year.set($event)" />
          </div>
          <div class="col-3 col-md-2">
            <label class="form-label small fw-semibold text-muted">Month</label>
            <select class="form-select" [ngModel]="month()" (ngModelChange)="month.set(+$event)">
              @for (m of months; track m.value) {
                <option [value]="m.value">{{ m.label }}</option>
              }
            </select>
          </div>
        } @else {
          <div class="col-6 col-md-3">
            <label class="form-label small fw-semibold text-muted">Employee</label>
            <select class="form-select" [ngModel]="employeeId()" (ngModelChange)="employeeId.set($event)">
              <option value="">-- Select --</option>
              @for (e of employees(); track e.id) {
                <option [value]="e.id">{{ e.employeeCode }} - {{ e.fullName }}</option>
              }
            </select>
          </div>
          <div class="col-6 col-md-2">
            <label class="form-label small fw-semibold text-muted">From</label>
            <input type="date" class="form-control" [ngModel]="fromDate()" (ngModelChange)="fromDate.set($event)" />
          </div>
          <div class="col-6 col-md-2">
            <label class="form-label small fw-semibold text-muted">To</label>
            <input type="date" class="form-control" [ngModel]="toDate()" (ngModelChange)="toDate.set($event)" />
          </div>
        }

        @if (mode() !== 'employee') {
          <div class="col-6 col-md-2">
            <label class="form-label small fw-semibold text-muted">Department</label>
            <input type="text" class="form-control" placeholder="All" [ngModel]="department()" (ngModelChange)="department.set($event)" />
          </div>
        }

        <div class="col-12 col-md-2">
          <button type="button" class="btn btn-primary w-100" [disabled]="loading()" (click)="generate()">
            <i class="bi bi-arrow-repeat me-1"></i> Generate
          </button>
        </div>
      </div>
    </div>

    @if (report(); as r) {
      <div class="row g-2 mb-3">
        <div class="col-4 col-md-2"><div class="ams-card p-2 text-center"><div class="small text-muted">Total</div><div class="fw-bold fs-5">{{ r.totalRecords }}</div></div></div>
        <div class="col-4 col-md-2"><div class="ams-card p-2 text-center"><div class="small text-muted">Present</div><div class="fw-bold fs-5 text-success">{{ r.presentCount }}</div></div></div>
        <div class="col-4 col-md-2"><div class="ams-card p-2 text-center"><div class="small text-muted">Absent</div><div class="fw-bold fs-5 text-danger">{{ r.absentCount }}</div></div></div>
        <div class="col-4 col-md-2"><div class="ams-card p-2 text-center"><div class="small text-muted">Half-Day</div><div class="fw-bold fs-5 text-warning">{{ r.halfDayCount }}</div></div></div>
        <div class="col-4 col-md-2"><div class="ams-card p-2 text-center"><div class="small text-muted">On Leave</div><div class="fw-bold fs-5 text-info">{{ r.onLeaveCount }}</div></div></div>
        <div class="col-4 col-md-2"><div class="ams-card p-2 text-center"><div class="small text-muted">Hours</div><div class="fw-bold fs-5">{{ r.totalWorkingHours }}</div></div></div>
      </div>

      <div class="ams-card overflow-hidden">
        <div class="px-4 py-3 border-bottom">
          <h6 class="fw-bold mb-0">{{ r.title }}</h6>
        </div>
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead class="table-light">
              <tr><th>Date</th><th>Code</th><th>Employee</th><th>Department</th><th>In</th><th>Out</th><th>Hours</th><th>Status</th></tr>
            </thead>
            <tbody>
              @for (row of r.records; track row.id) {
                <tr>
                  <td>{{ row.attendanceDate }}</td>
                  <td><code>{{ row.employeeCode }}</code></td>
                  <td>{{ row.employeeName }}</td>
                  <td>{{ row.department }}</td>
                  <td>{{ row.checkInTime ? (row.checkInTime | date:'shortTime') : '—' }}</td>
                  <td>{{ row.checkOutTime ? (row.checkOutTime | date:'shortTime') : '—' }}</td>
                  <td>{{ row.workingHours }}</td>
                  <td><span class="badge bg-light text-dark border">{{ row.status }}</span></td>
                </tr>
              } @empty {
                <tr><td colspan="8" class="text-center text-muted py-4">No records for the selected period.</td></tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    }
  `
})
export class ReportsComponent implements OnInit {
  private readonly reportsService = inject(ReportsService);
  private readonly employeeService = inject(EmployeeService);
  private readonly toastService = inject(ToastService);

  private readonly now = new Date();
  protected readonly mode = signal<'daily' | 'monthly' | 'employee'>('monthly');
  protected readonly selectedDate = signal(this.now.toISOString().slice(0, 10));
  protected readonly year = signal(this.now.getFullYear());
  protected readonly month = signal(this.now.getMonth() + 1);
  protected readonly fromDate = signal(new Date(this.now.getFullYear(), this.now.getMonth(), 1).toISOString().slice(0, 10));
  protected readonly toDate = signal(this.now.toISOString().slice(0, 10));
  protected readonly employeeId = signal('');
  protected readonly department = signal('');
  protected readonly loading = signal(false);
  protected readonly exporting = signal(false);
  protected readonly employees = signal<EmployeeDto[]>([]);
  protected readonly report = signal<AttendanceReportDto | null>(null);

  protected readonly months = [
    { value: 1, label: 'January' }, { value: 2, label: 'February' }, { value: 3, label: 'March' },
    { value: 4, label: 'April' }, { value: 5, label: 'May' }, { value: 6, label: 'June' },
    { value: 7, label: 'July' }, { value: 8, label: 'August' }, { value: 9, label: 'September' },
    { value: 10, label: 'October' }, { value: 11, label: 'November' }, { value: 12, label: 'December' }
  ];

  ngOnInit(): void {
    this.employeeService.getEmployees({ page: 1, pageSize: 100 }).subscribe({
      next: (res) => this.employees.set(res.items),
      error: () => undefined
    });
    this.generate();
  }

  protected generate(): void {
    this.loading.set(true);
    const dept = this.department().trim() || undefined;

    const req = this.mode() === 'daily'
      ? this.reportsService.getDaily(this.selectedDate(), dept)
      : this.mode() === 'monthly'
        ? this.reportsService.getMonthly(this.year(), this.month(), dept)
        : this.employeeId()
          ? this.reportsService.getByEmployee(this.employeeId(), this.fromDate(), this.toDate())
          : null;

    if (!req) {
      this.loading.set(false);
      this.toastService.warning('Please select an employee.');
      return;
    }

    req.subscribe({
      next: (res) => {
        this.report.set(res);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toastService.error('Unable to generate report.');
      }
    });
  }

  protected downloadExcel(): void {
    const { from, to, empId, dept } = this.currentRange();
    this.exporting.set(true);
    this.reportsService.exportExcel(from, to, empId, dept).subscribe({
      next: (blob) => {
        this.exporting.set(false);
        this.triggerDownload(blob, `Attendance_${from}_${to}.xlsx`);
      },
      error: () => {
        this.exporting.set(false);
        this.toastService.error('Excel export failed.');
      }
    });
  }

  protected downloadPdf(): void {
    const { from, to, empId, dept } = this.currentRange();
    this.exporting.set(true);
    this.reportsService.exportPdf(from, to, empId, dept).subscribe({
      next: (blob) => {
        this.exporting.set(false);
        this.triggerDownload(blob, `Attendance_${from}_${to}.pdf`);
      },
      error: () => {
        this.exporting.set(false);
        this.toastService.error('PDF export failed.');
      }
    });
  }

  private currentRange(): { from: string; to: string; empId?: string; dept?: string } {
    if (this.mode() === 'daily') {
      return { from: this.selectedDate(), to: this.selectedDate(), dept: this.department().trim() || undefined };
    }
    if (this.mode() === 'monthly') {
      const from = `${this.year()}-${String(this.month()).padStart(2, '0')}-01`;
      const lastDay = new Date(this.year(), this.month(), 0).getDate();
      const to = `${this.year()}-${String(this.month()).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
      return { from, to, dept: this.department().trim() || undefined };
    }
    return { from: this.fromDate(), to: this.toDate(), empId: this.employeeId() || undefined };
  }

  private triggerDownload(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }
}
