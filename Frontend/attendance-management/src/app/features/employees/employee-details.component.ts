import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { EmployeeDto } from '../../core/models/employee.models';
import { EmployeeService } from '../../core/services/employee.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-employee-details',
  imports: [RouterLink],
  template: `
    <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
      <div>
        <h3 class="fw-bold mb-1">Employee Profile</h3>
        <p class="text-muted mb-0">Complete employment &amp; shift details.</p>
      </div>
      <div class="d-flex gap-2">
        <a routerLink="/employees" class="btn btn-outline-secondary">Back</a>
        @if (employee(); as emp) {
          <a [routerLink]="['/employees', emp.id, 'edit']" class="btn btn-primary">
            <i class="bi bi-pencil me-1"></i> Edit
          </a>
        }
      </div>
    </div>

    @if (loading()) {
      <div class="ams-card p-5 text-center text-muted">
        <div class="spinner-border text-primary mb-2"></div>
        <div>Loading profile...</div>
      </div>
    } @else if (employee(); as emp) {
      <div class="ams-card p-4">
        <div class="d-flex flex-wrap align-items-center gap-3 pb-4 mb-4 border-bottom">
          <div class="rounded-circle bg-primary text-white fw-bold d-flex align-items-center justify-content-center" style="width:64px;height:64px;font-size:1.5rem;">
            {{ emp.firstName[0] }}{{ emp.lastName[0] }}
          </div>
          <div>
            <h4 class="fw-bold mb-1">{{ emp.fullName }}</h4>
            <div class="text-muted">{{ emp.designation }} &bull; {{ emp.department }}</div>
            <div class="mt-1">
              <span class="badge me-2" [class]="emp.isActive ? 'text-bg-success' : 'text-bg-secondary'">
                {{ emp.isActive ? 'Active' : 'Inactive' }}
              </span>
              <code class="text-dark">{{ emp.employeeCode }}</code>
            </div>
          </div>
        </div>

        <div class="row g-3">
          <div class="col-md-4"><div class="small text-muted">Email</div><div class="fw-semibold">{{ emp.email }}</div></div>
          <div class="col-md-4"><div class="small text-muted">Phone</div><div class="fw-semibold">{{ emp.phone || '—' }}</div></div>
          <div class="col-md-4"><div class="small text-muted">Date of Joining</div><div class="fw-semibold">{{ emp.dateOfJoining }}</div></div>
          <div class="col-md-4"><div class="small text-muted">Assigned Shift</div><div class="fw-semibold">{{ emp.shiftName || 'Unassigned' }}</div></div>
          <div class="col-md-4"><div class="small text-muted">Login Account</div><div class="fw-semibold">{{ emp.userId ? 'Linked' : 'Not Linked' }}</div></div>
        </div>
      </div>
    }
  `
})
export class EmployeeDetailsComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly employeeService = inject(EmployeeService);
  private readonly toastService = inject(ToastService);

  protected readonly loading = signal(true);
  protected readonly employee = signal<EmployeeDto | null>(null);

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) return;

    this.employeeService.getById(id).subscribe({
      next: (emp) => {
        this.employee.set(emp);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toastService.error('Unable to load employee profile.');
      }
    });
  }
}
