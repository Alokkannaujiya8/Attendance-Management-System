import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { EmployeeDto, PagedResult } from '../../core/models/employee.models';
import { AuthService } from '../../core/services/auth.service';
import { EmployeeService } from '../../core/services/employee.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-employee-list',
  imports: [RouterLink, FormsModule],
  template: `
    <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
      <div>
        <h3 class="fw-bold mb-1">Employees</h3>
        <p class="text-muted mb-0">Manage employee directory, shifts, and account access.</p>
      </div>
      <a routerLink="/employees/new" class="btn btn-primary d-inline-flex align-items-center gap-2">
        <i class="bi bi-person-plus-fill"></i> Add Employee
      </a>
    </div>

    <!-- Filters -->
    <div class="ams-card p-3 mb-3">
      <div class="row g-2 align-items-end">
        <div class="col-12 col-md-5">
          <label class="form-label small fw-semibold text-muted">Search</label>
          <input
            type="text"
            class="form-control"
            placeholder="Name, code, or email..."
            [ngModel]="search()"
            (ngModelChange)="search.set($event)"
            (keyup.enter)="applyFilters()"
          />
        </div>
        <div class="col-6 col-md-3">
          <label class="form-label small fw-semibold text-muted">Department</label>
          <select class="form-select" [ngModel]="department()" (ngModelChange)="department.set($event); applyFilters()">
            <option value="">All Departments</option>
            @for (dept of departments(); track dept) {
              <option [value]="dept">{{ dept }}</option>
            }
          </select>
        </div>
        <div class="col-6 col-md-2">
          <label class="form-label small fw-semibold text-muted">Status</label>
          <select class="form-select" [ngModel]="statusFilter()" (ngModelChange)="statusFilter.set($event); applyFilters()">
            <option value="all">All</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </div>
        <div class="col-12 col-md-2 d-flex gap-2">
          <button type="button" class="btn btn-outline-primary flex-grow-1" (click)="applyFilters()">
            <i class="bi bi-search"></i> Filter
          </button>
        </div>
      </div>
    </div>

    <!-- Table Card -->
    <div class="ams-card overflow-hidden">
      @if (loading()) {
        <div class="p-5 text-center text-muted">
          <div class="spinner-border text-primary mb-2" role="status"></div>
          <div>Loading employees...</div>
        </div>
      } @else if (paged().items.length === 0) {
        <div class="p-5 text-center text-muted">
          <i class="bi bi-people fs-1 d-block mb-2 opacity-50"></i>
          <h6 class="fw-semibold text-dark">No employees found</h6>
          <p class="small mb-3">Try adjusting your filters or add your first employee.</p>
          <a routerLink="/employees/new" class="btn btn-sm btn-primary">Add Employee</a>
        </div>
      } @else {
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead class="table-light">
              <tr>
                <th>Code</th>
                <th>Employee</th>
                <th>Department</th>
                <th>Designation</th>
                <th>Shift</th>
                <th>Status</th>
                <th class="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (emp of paged().items; track emp.id) {
                <tr>
                  <td><code class="text-dark fw-semibold">{{ emp.employeeCode }}</code></td>
                  <td>
                    <div class="fw-semibold">{{ emp.fullName }}</div>
                    <div class="small text-muted">{{ emp.email }}</div>
                  </td>
                  <td>{{ emp.department }}</td>
                  <td>{{ emp.designation }}</td>
                  <td>
                    <span class="badge bg-light text-dark border">{{ emp.shiftName || 'Unassigned' }}</span>
                  </td>
                  <td>
                    <span class="badge rounded-pill" [class]="emp.isActive ? 'text-bg-success' : 'text-bg-secondary'">
                      {{ emp.isActive ? 'Active' : 'Inactive' }}
                    </span>
                  </td>
                  <td class="text-end">
                    <div class="btn-group btn-group-sm">
                      <a [routerLink]="['/employees', emp.id]" class="btn btn-outline-secondary" title="View Details">
                        <i class="bi bi-eye"></i>
                      </a>
                      <a [routerLink]="['/employees', emp.id, 'edit']" class="btn btn-outline-primary" title="Edit">
                        <i class="bi bi-pencil"></i>
                      </a>
                      @if (isAdmin() && emp.isActive) {
                        <button type="button" class="btn btn-outline-danger" title="Deactivate" (click)="pendingDelete.set(emp)">
                          <i class="bi bi-trash"></i>
                        </button>
                      }
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <!-- Pagination -->
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 px-3 py-2 border-top bg-light">
          <small class="text-muted">
            Showing {{ paged().items.length }} of {{ paged().totalCount }} employees (Page {{ paged().page }} of {{ paged().totalPages || 1 }})
          </small>
          <div class="btn-group btn-group-sm">
            <button type="button" class="btn btn-outline-secondary" [disabled]="!paged().hasPreviousPage" (click)="changePage(paged().page - 1)">
              Previous
            </button>
            <button type="button" class="btn btn-outline-secondary" [disabled]="!paged().hasNextPage" (click)="changePage(paged().page + 1)">
              Next
            </button>
          </div>
        </div>
      }
    </div>

    <!-- Delete Confirmation Modal -->
    @if (pendingDelete(); as target) {
      <div class="modal d-block bg-dark bg-opacity-50" tabindex="-1" role="dialog">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content">
            <div class="modal-header">
              <h5 class="modal-title fw-bold">Deactivate Employee</h5>
              <button type="button" class="btn-close" (click)="pendingDelete.set(null)"></button>
            </div>
            <div class="modal-body">
              Are you sure you want to deactivate <strong>{{ target.fullName }}</strong> ({{ target.employeeCode }})?
              Historical attendance and leave records will be preserved, and their login access will be disabled.
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-outline-secondary" (click)="pendingDelete.set(null)">Cancel</button>
              <button type="button" class="btn btn-danger" [disabled]="deleting()" (click)="confirmDelete(target)">
                @if (deleting()) { <span class="spinner-border spinner-border-sm me-1"></span> }
                Deactivate
              </button>
            </div>
          </div>
        </div>
      </div>
    }
  `
})
export class EmployeeListComponent implements OnInit {
  private readonly employeeService = inject(EmployeeService);
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);

  protected readonly isAdmin = computed(() => this.authService.hasRole('Admin'));
  protected readonly loading = signal(false);
  protected readonly deleting = signal(false);
  protected readonly search = signal('');
  protected readonly department = signal('');
  protected readonly statusFilter = signal<'all' | 'true' | 'false'>('all');
  protected readonly departments = signal<string[]>([]);
  protected readonly pendingDelete = signal<EmployeeDto | null>(null);
  protected readonly paged = signal<PagedResult<EmployeeDto>>({
    items: [],
    totalCount: 0,
    page: 1,
    pageSize: 10,
    totalPages: 0,
    hasPreviousPage: false,
    hasNextPage: false
  });

  ngOnInit(): void {
    this.loadDepartments();
    this.loadEmployees(1);
  }

  protected applyFilters(): void {
    this.loadEmployees(1);
  }

  protected changePage(page: number): void {
    this.loadEmployees(page);
  }

  protected confirmDelete(target: EmployeeDto): void {
    this.deleting.set(true);
    this.employeeService.delete(target.id).subscribe({
      next: () => {
        this.deleting.set(false);
        this.pendingDelete.set(null);
        this.toastService.success(`${target.fullName} has been deactivated.`);
        this.loadEmployees(this.paged().page);
      },
      error: () => {
        this.deleting.set(false);
        this.toastService.error('Failed to deactivate employee.');
      }
    });
  }

  private loadDepartments(): void {
    this.employeeService.getDepartments().subscribe({
      next: (depts) => this.departments.set(depts),
      error: () => undefined
    });
  }

  private loadEmployees(page: number): void {
    this.loading.set(true);
    const isActive = this.statusFilter() === 'all' ? null : this.statusFilter() === 'true';

    this.employeeService
      .getEmployees({
        search: this.search(),
        department: this.department(),
        isActive,
        page,
        pageSize: 10
      })
      .subscribe({
        next: (result) => {
          this.paged.set(result);
          this.loading.set(false);
        },
        error: () => {
          this.loading.set(false);
          this.toastService.error('Unable to load employees.');
        }
      });
  }
}
