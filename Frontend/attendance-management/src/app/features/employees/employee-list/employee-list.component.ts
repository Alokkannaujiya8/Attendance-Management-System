import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { PagedResult } from '../../../core/models/common.models';
import { EmployeeDto } from '../../../core/models/employee.models';
import { AuthService } from '../../../core/services/auth.service';
import { EmployeeService } from '../../../core/services/employee.service';
import { ToastService } from '../../../core/services/toast.service';
import { extractHttpErrorMessage } from '../../../core/utils/http-error.util';
import { ConfirmModalComponent } from '../../../shared/components/confirm-modal/confirm-modal.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-employee-list',
  imports: [
    RouterLink,
    FormsModule,
    PageHeaderComponent,
    LoadingSpinnerComponent,
    EmptyStateComponent,
    PaginationComponent,
    ConfirmModalComponent,
    StatusBadgeComponent
  ],
  templateUrl: './employee-list.component.html',
  styleUrl: './employee-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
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
      error: (err) => {
        this.deleting.set(false);
        this.toastService.error(extractHttpErrorMessage(err, 'Failed to deactivate employee.'));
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
        error: (err) => {
          this.loading.set(false);
          this.toastService.error(extractHttpErrorMessage(err, 'Unable to load employees.'));
        }
      });
  }
}
