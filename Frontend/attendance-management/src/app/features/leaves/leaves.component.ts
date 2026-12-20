import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { PagedResult } from '../../core/models/common.models';
import { LeaveRequestDto } from '../../core/models/leave.models';
import { AuthService } from '../../core/services/auth.service';
import { LeaveService } from '../../core/services/leave.service';
import { ToastService } from '../../core/services/toast.service';
import { extractHttpErrorMessage } from '../../core/utils/http-error.util';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-leaves',
  imports: [
    ReactiveFormsModule,
    FormsModule,
    PageHeaderComponent,
    StatusBadgeComponent,
    EmptyStateComponent,
    ConfirmModalComponent
  ],
  templateUrl: './leaves.component.html',
  styleUrl: './leaves.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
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
      error: (err) => this.toastService.error(extractHttpErrorMessage(err, 'Unable to load leave history.'))
    });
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
    this.toastService.error(extractHttpErrorMessage(err, 'Operation failed.'));
  }

  private emptyPage(): PagedResult<LeaveRequestDto> {
    return { items: [], totalCount: 0, page: 1, pageSize: 15, totalPages: 0, hasPreviousPage: false, hasNextPage: false };
  }
}
