import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { EmployeeDto } from '../../core/models/employee.models';
import { AttendanceReportDto } from '../../core/models/reports.models';
import { EmployeeService } from '../../core/services/employee.service';
import { ReportsService } from '../../core/services/reports.service';
import { ToastService } from '../../core/services/toast.service';
import { extractHttpErrorMessage } from '../../core/utils/http-error.util';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-reports',
  imports: [FormsModule, DatePipe, PageHeaderComponent, StatusBadgeComponent, EmptyStateComponent],
  templateUrl: './reports.component.html',
  styleUrl: './reports.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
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
      error: (err) => {
        this.loading.set(false);
        this.toastService.error(extractHttpErrorMessage(err, 'Unable to generate report.'));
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
      error: (err) => {
        this.exporting.set(false);
        this.toastService.error(extractHttpErrorMessage(err, 'Excel export failed.'));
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
      error: (err) => {
        this.exporting.set(false);
        this.toastService.error(extractHttpErrorMessage(err, 'PDF export failed.'));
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
