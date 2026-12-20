import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { PagedResult } from '../../core/models/employee.models';
import { LeaveRequestDto } from '../../core/models/leave.models';
import { AuthService } from '../../core/services/auth.service';
import { LeaveService } from '../../core/services/leave.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-leaves',
  imports: [ReactiveFormsModule, FormsModule],
  template: `
    <div class="mb-4">
      <h3 class="fw-bold mb-1">Leave Management</h3>
      <p class="text-muted mb-0">Apply for leave, track approval status, and manage pending requests.</p>
    </div>

    <div class="row g-3 mb-4">
      <!-- Apply Leave Form -->
      <div class="col-lg-5">
        <div class="ams-card p-4 h-100">
          <h5 class="fw-bold mb-3"><i class="bi bi-calendar-plus text-primary me-2"></i>Apply for Leave</h5>
          <form [formGroup]="form" (ngSubmit)="submitApply()" novalidate>
            <div class="mb-3">
              <label class="form-label small fw-semibold">Leave Type *</label>
              <select class="form-select" formControlName="leaveType">
                <option [ngValue]="1">Casual Leave</option>
                <option [ngValue]="2">Sick Leave</option>
                <option [ngValue]="3">Earned Leave</option>
                <option [ngValue]="4">Unpaid Leave</option>
              </select>
            </div>
            <div class="row g-2 mb-3">
              <div class="col-6">
                <label class="form-label small fw-semibold">Start Date *</label>
                <input type="date" class="form-control" formControlName="startDate" />
              </div>
              <div class="col-6">
                <label class="form-label small fw-semibold">End Date *</label>
                <input type="date" class="form-control" formControlName="endDate" />
              </div>
            </div>
            <div class="mb-3">
              <label class="form-label small fw-semibold">Reason *</label>
              <textarea class="form-control" rows="3" formControlName="reason" placeholder="Briefly explain your leave request..."></textarea>
            </div>
            <button type="submit" class="btn btn-primary w-100" [disabled]="busy() || form.invalid">
              @if (busy()) { <span class="spinner-border spinner-border-sm me-1"></span> }
              Submit Leave Request
            </button>
          </form>
        </div>
      </div>

      <!-- Pending Approvals Queue (Admin / HR) or Summary -->
      <div class="col-lg-7">
        @if (canManage()) {
          <div class="ams-card overflow-hidden h-100">
            <div class="px-4 py-3 border-bottom d-flex justify-content-between align-items-center">
              <h5 class="fw-bold mb-0"><i class="bi bi-hourglass-split text-warning me-2"></i>Pending Approvals</h5>
              <span class="badge text-bg-warning">{{ pending().totalCount }} Pending</span>
            </div>
            <div class="table-responsive">
              <table class="table table-hover align-middle mb-0">
                <thead class="table-light">
                  <tr>
                    <th>Employee</th>
                    <th>Dates</th>
                    <th>Type</th>
                    <th class="text-end">Action</th>
                  </tr>
                </thead>
                <tbody>
                  @for (req of pending().items; track req.id) {
                    <tr>
                      <td>
                        <div class="fw-semibold">{{ req.employeeName }}</div>
                        <div class="small text-muted">{{ req.reason }}</div>
                      </td>
                      <td class="small">
                        {{ req.startDate }} → {{ req.endDate }}
                        <div class="text-muted">{{ req.totalDays }} day(s)</div>
                      </td>
                      <td><span class="badge bg-light text-dark border">{{ req.leaveType }}</span></td>
                      <td class="text-end">
                        <div class="btn-group btn-group-sm">
                          <button type="button" class="btn btn-success" (click)="openReview(req, true)">Approve</button>
                          <button type="button" class="btn btn-danger" (click)="openReview(req, false)">Reject</button>
                        </div>
                      </td>
                    </tr>
                  } @empty {
                    <tr><td colspan="4" class="text-center text-muted py-4">No pending leave requests.</td></tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        } @else {
          <div class="ams-card p-4 h-100 d-flex flex-column justify-content-center">
            <h5 class="fw-bold mb-2">Leave Policy Guidelines</h5>
            <ul class="text-muted small mb-0">
              <li class="mb-2">Overlapping pending or approved leaves are automatically prevented.</li>
              <li class="mb-2">Leave cannot be applied for dates already marked Present or Half-Day.</li>
              <li>Once approved by Admin/HR, your attendance is automatically marked <strong>On Leave</strong>.</li>
            </ul>
          </div>
        }
      </div>
    </div>

    <!-- Leave History Table -->
    <div class="ams-card overflow-hidden">
      <div class="px-4 py-3 border-bottom d-flex flex-wrap justify-content-between align-items-center gap-2">
        <h5 class="fw-bold mb-0">{{ canManage() ? 'All Leave History' : 'My Leave History' }}</h5>
        @if (canManage()) {
          <select class="form-select form-select-sm w-auto" [ngModel]="statusFilter()" (ngModelChange)="statusFilter.set($event); loadHistory(1)">
            <option value="">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
          </select>
        }
      </div>
      <div class="table-responsive">
        <table class="table table-hover align-middle mb-0">
          <thead class="table-light">
            <tr>
              @if (canManage()) { <th>Employee</th> }
              <th>Type</th>
              <th>Start</th>
              <th>End</th>
              <th>Days</th>
              <th>Reason</th>
              <th>Status</th>
              <th>Remarks</th>
            </tr>
          </thead>
          <tbody>
            @for (row of history().items; track row.id) {
              <tr>
                @if (canManage()) {
                  <td>
                    <div class="fw-semibold">{{ row.employeeName }}</div>
                    <div class="small text-muted">{{ row.department }}</div>
                  </td>
                }
                <td>{{ row.leaveType }}</td>
                <td>{{ row.startDate }}</td>
                <td>{{ row.endDate }}</td>
                <td>{{ row.totalDays }}</td>
                <td class="small">{{ row.reason }}</td>
                <td><span class="badge" [class]="statusBadge(row.status)">{{ row.status }}</span></td>
                <td class="small text-muted">{{ row.reviewRemarks || '—' }}</td>
              </tr>
            } @empty {
              <tr><td [attr.colspan]="canManage() ? 8 : 7" class="text-center text-muted py-4">No leave records found.</td></tr>
            }
          </tbody>
        </table>
      </div>
    </div>

    <!-- Review Modal -->
    @if (reviewTarget(); as target) {
      <div class="modal d-block bg-dark bg-opacity-50" tabindex="-1">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content">
            <div class="modal-header">
              <h5 class="modal-title fw-bold">{{ approveMode() ? 'Approve Leave' : 'Reject Leave' }}</h5>
              <button type="button" class="btn-close" (click)="reviewTarget.set(null)"></button>
            </div>
            <div class="modal-body">
              <p class="mb-2">
                <strong>{{ target.employeeName }}</strong> — {{ target.leaveType }} ({{ target.startDate }} to {{ target.endDate }}, {{ target.totalDays }} day(s))
              </p>
              <label class="form-label small fw-semibold">Remarks (Optional)</label>
              <textarea class="form-control" rows="2" [ngModel]="reviewRemarks()" (ngModelChange)="reviewRemarks.set($event)"></textarea>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-outline-secondary" (click)="reviewTarget.set(null)">Cancel</button>
              <button
                type="button"
                class="btn"
                [class]="approveMode() ? 'btn-success' : 'btn-danger'"
                [disabled]="busy()"
                (click)="confirmReview(target)"
              >
                {{ approveMode() ? 'Confirm Approve' : 'Confirm Reject' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    }
  `
})
export class LeavesComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly leaveService = inject(LeaveService);
  private readonly toastService = inject(ToastService);

  protected readonly canManage = computed(() => this.authService.hasRole('Admin', 'HR'));
  protected readonly busy = signal(false);
  protected readonly statusFilter = signal('');
  protected readonly reviewTarget = signal<LeaveRequestDto | null>(null);
  protected readonly approveMode = signal(true);
  protected readonly reviewRemarks = signal('');

  protected readonly pending = signal<PagedResult<LeaveRequestDto>>(this.emptyPage());
  protected readonly history = signal<PagedResult<LeaveRequestDto>>(this.emptyPage());

  protected readonly form = this.fb.nonNullable.group({
    leaveType: [1 as 1 | 2 | 3 | 4, Validators.required],
    startDate: [new Date().toISOString().slice(0, 10), Validators.required],
    endDate: [new Date().toISOString().slice(0, 10), Validators.required],
    reason: ['', [Validators.required, Validators.maxLength(1000)]]
  });

  ngOnInit(): void {
    this.refreshAll();
  }

  protected submitApply(): void {
    if (this.form.invalid) return;
    this.busy.set(true);
    this.leaveService.apply(this.form.getRawValue()).subscribe({
      next: () => {
        this.busy.set(false);
        this.form.controls.reason.reset('');
        this.toastService.success('Leave request submitted.');
        this.refreshAll();
      },
      error: (err) => this.handleError(err)
    });
  }

  protected openReview(req: LeaveRequestDto, approve: boolean): void {
    this.reviewTarget.set(req);
    this.approveMode.set(approve);
    this.reviewRemarks.set('');
  }

  protected confirmReview(target: LeaveRequestDto): void {
    this.busy.set(true);
    const call = this.approveMode()
      ? this.leaveService.approve(target.id, this.reviewRemarks())
      : this.leaveService.reject(target.id, this.reviewRemarks());

    call.subscribe({
      next: () => {
        this.busy.set(false);
        this.reviewTarget.set(null);
        this.toastService.success(`Leave ${this.approveMode() ? 'approved' : 'rejected'}.`);
        this.refreshAll();
      },
      error: (err) => this.handleError(err)
    });
  }

  protected loadHistory(page: number): void {
    const req = this.canManage()
      ? this.leaveService.getAll(this.statusFilter() || undefined, page, 15)
      : this.leaveService.getMyLeaves(page, 15);

    req.subscribe({
      next: (res) => this.history.set(res),
      error: () => this.toastService.error('Unable to load leave history.')
    });
  }

  protected statusBadge(status: string): string {
    switch (status) {
      case 'Approved': return 'text-bg-success';
      case 'Rejected': return 'text-bg-danger';
      default: return 'text-bg-warning';
    }
  }

  private refreshAll(): void {
    this.loadHistory(1);
    if (this.canManage()) {
      this.leaveService.getPending().subscribe({
        next: (res) => this.pending.set(res),
        error: () => undefined
      });
    }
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

  private emptyPage(): PagedResult<LeaveRequestDto> {
    return { items: [], totalCount: 0, page: 1, pageSize: 15, totalPages: 0, hasPreviousPage: false, hasNextPage: false };
  }
}
