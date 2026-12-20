import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminDashboardDto, EmployeeDashboardDto } from '../../core/models/dashboard.models';
import { AuthService } from '../../core/services/auth.service';
import { DashboardService } from '../../core/services/dashboard.service';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner/loading-spinner.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { AdminDashboardComponent } from './admin-dashboard/admin-dashboard.component';
import { EmployeeDashboardComponent } from './employee-dashboard/employee-dashboard.component';

@Component({
  selector: 'app-dashboard',
  imports: [
    RouterLink,
    PageHeaderComponent,
    LoadingSpinnerComponent,
    AdminDashboardComponent,
    EmployeeDashboardComponent
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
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
