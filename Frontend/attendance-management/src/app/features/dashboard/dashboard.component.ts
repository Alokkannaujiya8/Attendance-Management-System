import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminDashboardDto, EmployeeDashboardDto } from '../../core/models/dashboard-reports.models';
import { AuthService } from '../../core/services/auth.service';
import { DashboardService } from '../../core/services/dashboard-reports.service';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, DatePipe],
  template: `
    <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
      <div>
        <h3 class="fw-bold mb-1">{{ userRole() }} Dashboard</h3>
        <p class="text-muted mb-0">Live HRMS overview for <strong>{{ userEmail() }}</strong></p>
      </div>
      <div class="d-flex gap-2">
        @if (isPrivileged()) {
          <a routerLink="/reports" class="btn btn-outline-primary btn-sm"><i class="bi bi-file-earmark-bar-graph me-1"></i> Reports</a>
          <a routerLink="/employees/new" class="btn btn-primary btn-sm"><i class="bi bi-person-plus me-1"></i> Add Employee</a>
        } @else {
          <a routerLink="/attendance" class="btn btn-success btn-sm"><i class="bi bi-clock-history me-1"></i> Check-In / Out</a>
          <a routerLink="/leaves" class="btn btn-outline-primary btn-sm"><i class="bi bi-calendar-plus me-1"></i> Apply Leave</a>
        }
      </div>
    </div>

    @if (loading()) {
      <div class="ams-card p-5 text-center text-muted">
        <div class="spinner-border text-primary mb-2"></div>
        <div>Loading dashboard metrics...</div>
      </div>
    } @else if (isPrivileged() && adminData(); as d) {
      <!-- Admin / HR KPI Cards -->
      <div class="row g-3 mb-4">
        <div class="col-6 col-xl-2">
          <div class="ams-card p-3 h-100 border-start border-4 border-primary">
            <div class="small text-muted">Total Employees</div>
            <div class="fs-3 fw-bold">{{ d.totalEmployees }}</div>
          </div>
        </div>
        <div class="col-6 col-xl-2">
          <div class="ams-card p-3 h-100 border-start border-4 border-success">
            <div class="small text-muted">Present Today</div>
            <div class="fs-3 fw-bold text-success">{{ d.presentToday }}</div>
          </div>
        </div>
        <div class="col-6 col-xl-2">
          <div class="ams-card p-3 h-100 border-start border-4 border-danger">
            <div class="small text-muted">Absent Today</div>
            <div class="fs-3 fw-bold text-danger">{{ d.absentToday }}</div>
          </div>
        </div>
        <div class="col-6 col-xl-2">
          <div class="ams-card p-3 h-100 border-start border-4 border-info">
            <div class="small text-muted">On Leave</div>
            <div class="fs-3 fw-bold text-info">{{ d.onLeaveToday }}</div>
          </div>
        </div>
        <div class="col-6 col-xl-2">
          <div class="ams-card p-3 h-100 border-start border-4 border-warning">
            <div class="small text-muted">Pending Leaves</div>
            <div class="fs-3 fw-bold text-warning">{{ d.pendingLeaveRequests }}</div>
          </div>
        </div>
        <div class="col-6 col-xl-2">
          <div class="ams-card p-3 h-100 border-start border-4 border-dark">
            <div class="small text-muted">Attendance %</div>
            <div class="fs-3 fw-bold">{{ d.attendancePercentage }}%</div>
          </div>
        </div>
      </div>

      <div class="row g-3">
        <div class="col-lg-6">
          <div class="ams-card p-4 h-100">
            <h6 class="fw-bold mb-3">Quick Attendance Breakdown ({{ d.date }})</h6>
            <div class="mb-2 d-flex justify-content-between small">
              <span>Attendance Rate</span>
              <span class="fw-semibold">{{ d.attendancePercentage }}%</span>
            </div>
            <div class="progress mb-3" style="height: 10px;">
              <div class="progress-bar bg-success" [style.width.%]="d.attendancePercentage"></div>
            </div>
            <div class="row g-2 small text-muted">
              <div class="col-6"><i class="bi bi-circle-fill text-warning me-1"></i> Half-Day: <strong class="text-dark">{{ d.halfDayToday }}</strong></div>
              <div class="col-6"><i class="bi bi-circle-fill text-danger me-1"></i> Late Arrivals: <strong class="text-dark">{{ d.lateToday }}</strong></div>
            </div>
          </div>
        </div>

        <div class="col-lg-6">
          <div class="ams-card p-4 h-100">
            <h6 class="fw-bold mb-3"><i class="bi bi-sun text-warning me-1"></i> Upcoming Holidays</h6>
            <ul class="list-group list-group-flush">
              @for (h of d.upcomingHolidays; track h.id) {
                <li class="list-group-item px-0 d-flex justify-content-between align-items-center">
                  <div>
                    <div class="fw-semibold">{{ h.name }}</div>
                    <small class="text-muted">{{ h.description || (h.isOptional ? 'Optional' : 'Mandatory') }}</small>
                  </div>
                  <span class="badge bg-light text-dark border">{{ h.holidayDate }}</span>
                </li>
              } @empty {
                <li class="list-group-item px-0 text-muted small">No upcoming holidays scheduled.</li>
              }
            </ul>
          </div>
        </div>
      </div>
    } @else if (employeeData(); as e) {
      <!-- Employee Dashboard -->
      <div class="row g-3 mb-4">
        <div class="col-6 col-xl-3">
          <div class="ams-card p-3 h-100">
            <div class="small text-muted">Today's Status</div>
            <div class="fs-5 fw-bold text-primary mt-1">{{ e.todayStatus }}</div>
            <div class="small text-muted mt-1">
              {{ e.todayCheckIn ? (e.todayCheckIn | date:'shortTime') : '—' }} / {{ e.todayCheckOut ? (e.todayCheckOut | date:'shortTime') : '—' }}
            </div>
          </div>
        </div>
        <div class="col-6 col-xl-3">
          <div class="ams-card p-3 h-100">
            <div class="small text-muted">Month Present / Half</div>
            <div class="fs-3 fw-bold text-success">{{ e.monthPresentDays }} / {{ e.monthHalfDays }}</div>
          </div>
        </div>
        <div class="col-6 col-xl-3">
          <div class="ams-card p-3 h-100">
            <div class="small text-muted">Month Working Hours</div>
            <div class="fs-3 fw-bold">{{ e.monthTotalHours }} hrs</div>
          </div>
        </div>
        <div class="col-6 col-xl-3">
          <div class="ams-card p-3 h-100">
            <div class="small text-muted">Pending / Approved Leaves</div>
            <div class="fs-3 fw-bold text-warning">{{ e.pendingLeaveRequests }} / {{ e.approvedLeavesThisYear }}</div>
          </div>
        </div>
      </div>

      <div class="ams-card p-4">
        <h6 class="fw-bold mb-3"><i class="bi bi-sun text-warning me-1"></i> Upcoming Holidays</h6>
        <ul class="list-group list-group-flush">
          @for (h of e.upcomingHolidays; track h.id) {
            <li class="list-group-item px-0 d-flex justify-content-between align-items-center">
              <span class="fw-semibold">{{ h.name }}</span>
              <span class="badge bg-light text-dark border">{{ h.holidayDate }}</span>
            </li>
          } @empty {
            <li class="list-group-item px-0 text-muted small">No upcoming holidays scheduled.</li>
          }
        </ul>
      </div>
    } @else {
      <div class="ams-card p-4 text-muted">
        Dashboard data is not yet available for this account. If you are an Employee, ask Admin/HR to link your user login to an Employee profile.
      </div>
    }
  `
})
export class DashboardComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly dashboardService = inject(DashboardService);

  protected readonly userEmail = computed(() => this.authService.currentUser()?.email ?? '');
  protected readonly userRole = computed(() => this.authService.userRole() ?? 'Employee');
  protected readonly isPrivileged = computed(() => this.authService.hasRole('Admin', 'HR'));

  protected readonly loading = signal(true);
  protected readonly adminData = signal<AdminDashboardDto | null>(null);
  protected readonly employeeData = signal<EmployeeDashboardDto | null>(null);

  ngOnInit(): void {
    if (this.isPrivileged()) {
      this.dashboardService.getAdminDashboard().subscribe({
        next: (data) => {
          this.adminData.set(data);
          this.loading.set(false);
        },
        error: () => this.loading.set(false)
      });
    } else {
      this.dashboardService.getEmployeeDashboard().subscribe({
        next: (data) => {
          this.employeeData.set(data);
          this.loading.set(false);
        },
        error: () => this.loading.set(false)
      });
    }
  }
}
