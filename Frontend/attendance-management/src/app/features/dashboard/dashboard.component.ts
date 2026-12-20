import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { AuthService } from '../../core/services/auth.service';
import { HealthService } from '../../core/services/health.service';

@Component({
  selector: 'app-dashboard',
  template: `
    <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
      <div>
        <h3 class="fw-bold mb-1">Welcome, {{ userRole() }} Dashboard</h3>
        <p class="text-muted mb-0">Signed in as <strong>{{ userEmail() }}</strong></p>
      </div>
      <span class="badge rounded-pill px-3 py-2" [class]="apiStatus() === 'connected' ? 'text-bg-success' : 'text-bg-secondary'">
        <i class="bi bi-hdd-network me-1"></i>
        API: {{ apiStatus() === 'connected' ? 'Healthy' : 'Checking...' }}
      </span>
    </div>

    <div class="row g-3 mb-4">
      <div class="col-12 col-sm-6 col-xl-3">
        <div class="ams-card p-3 h-100">
          <div class="text-muted small mb-1">Authentication</div>
          <div class="fs-5 fw-bold text-success"><i class="bi bi-shield-check me-1"></i>JWT Active</div>
          <div class="small text-muted mt-1">Role-based access enabled</div>
        </div>
      </div>
      <div class="col-12 col-sm-6 col-xl-3">
        <div class="ams-card p-3 h-100">
          <div class="text-muted small mb-1">Database</div>
          <div class="fs-5 fw-bold text-primary"><i class="bi bi-database-check me-1"></i>SQL Server</div>
          <div class="small text-muted mt-1">7 schema-isolated tables ready</div>
        </div>
      </div>
      <div class="col-12 col-sm-6 col-xl-3">
        <div class="ams-card p-3 h-100">
          <div class="text-muted small mb-1">Current Role</div>
          <div class="fs-5 fw-bold">{{ userRole() }}</div>
          <div class="small text-muted mt-1">Protected by route guards</div>
        </div>
      </div>
      <div class="col-12 col-sm-6 col-xl-3">
        <div class="ams-card p-3 h-100">
          <div class="text-muted small mb-1">Next Phase</div>
          <div class="fs-5 fw-bold text-dark">Step 4: Employees</div>
          <div class="small text-muted mt-1">Full CRUD, search &amp; pagination</div>
        </div>
      </div>
    </div>

    <div class="ams-card p-4">
      <h5 class="fw-bold mb-2">Live KPIs Coming in Step 7</h5>
      <p class="text-muted mb-0">
        Authentication, JWT interceptor, route guards, and the dark navy HRMS shell are now active. Once Employees, Attendance, and Leaves modules are added in Steps 4–6, this dashboard will display real-time attendance metrics and role-specific views.
      </p>
    </div>
  `
})
export class DashboardComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly healthService = inject(HealthService);

  protected readonly userEmail = computed(() => this.authService.currentUser()?.email ?? '');
  protected readonly userRole = computed(() => this.authService.userRole() ?? 'Employee');
  protected readonly apiStatus = signal<'checking' | 'connected' | 'error'>('checking');

  ngOnInit(): void {
    this.healthService.checkHealth().subscribe({
      next: () => this.apiStatus.set('connected'),
      error: () => this.apiStatus.set('error')
    });
  }
}
