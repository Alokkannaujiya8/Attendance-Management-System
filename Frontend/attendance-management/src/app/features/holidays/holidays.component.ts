import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HolidayDto } from '../../core/models/employee.models';
import { AuthService } from '../../core/services/auth.service';
import { HolidayService } from '../../core/services/holiday.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-holidays',
  imports: [ReactiveFormsModule],
  template: `
    <div class="mb-4">
      <h3 class="fw-bold mb-1">Holidays</h3>
      <p class="text-muted mb-0">Organization holiday calendar.</p>
    </div>

    <div class="row g-3">
      @if (canManage()) {
        <div class="col-lg-5">
          <div class="ams-card p-4">
            <h5 class="fw-bold mb-3">Add Holiday</h5>
            <form [formGroup]="form" (ngSubmit)="createHoliday()" novalidate>
              <div class="mb-3">
                <label class="form-label fw-semibold">Holiday Name *</label>
                <input type="text" class="form-control" formControlName="name" placeholder="Republic Day" />
              </div>
              <div class="mb-3">
                <label class="form-label fw-semibold">Date *</label>
                <input type="date" class="form-control" formControlName="holidayDate" />
              </div>
              <div class="mb-3">
                <label class="form-label fw-semibold">Description</label>
                <textarea class="form-control" rows="2" formControlName="description"></textarea>
              </div>
              <div class="form-check form-switch mb-3">
                <input class="form-check-input" type="checkbox" id="isOptional" formControlName="isOptional" />
                <label class="form-check-label" for="isOptional">Optional Holiday</label>
              </div>
              <button type="submit" class="btn btn-primary w-100" [disabled]="saving() || form.invalid">
                @if (saving()) { <span class="spinner-border spinner-border-sm me-1"></span> }
                Add Holiday
              </button>
            </form>
          </div>
        </div>
      }

      <div [class]="canManage() ? 'col-lg-7' : 'col-12'">
        <div class="ams-card overflow-hidden">
          <div class="table-responsive">
            <table class="table table-hover align-middle mb-0">
              <thead class="table-light">
                <tr>
                  <th>Date</th>
                  <th>Holiday</th>
                  <th>Type</th>
                  @if (canManage()) { <th class="text-end">Action</th> }
                </tr>
              </thead>
              <tbody>
                @for (h of holidays(); track h.id) {
                  <tr>
                    <td class="fw-semibold">{{ h.holidayDate }}</td>
                    <td>
                      <div class="fw-semibold">{{ h.name }}</div>
                      <div class="small text-muted">{{ h.description }}</div>
                    </td>
                    <td>
                      <span class="badge" [class]="h.isOptional ? 'text-bg-info' : 'text-bg-primary'">
                        {{ h.isOptional ? 'Optional' : 'Mandatory' }}
                      </span>
                    </td>
                    @if (canManage()) {
                      <td class="text-end">
                        <button type="button" class="btn btn-sm btn-outline-danger" (click)="removeHoliday(h)">
                          <i class="bi bi-trash"></i>
                        </button>
                      </td>
                    }
                  </tr>
                } @empty {
                  <tr><td [attr.colspan]="canManage() ? 4 : 3" class="text-center text-muted py-4">No holidays added yet.</td></tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `
})
export class HolidaysComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly holidayService = inject(HolidayService);
  private readonly toastService = inject(ToastService);

  protected readonly canManage = computed(() => this.authService.hasRole('Admin', 'HR'));
  protected readonly holidays = signal<HolidayDto[]>([]);
  protected readonly saving = signal(false);

  protected readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    holidayDate: ['', Validators.required],
    description: [''],
    isOptional: [false]
  });

  ngOnInit(): void {
    this.loadHolidays();
  }

  protected createHoliday(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    this.holidayService.create(this.form.getRawValue()).subscribe({
      next: () => {
        this.saving.set(false);
        this.form.reset({ name: '', holidayDate: '', description: '', isOptional: false });
        this.toastService.success('Holiday added.');
        this.loadHolidays();
      },
      error: () => {
        this.saving.set(false);
        this.toastService.error('Could not add holiday.');
      }
    });
  }

  protected removeHoliday(h: HolidayDto): void {
    this.holidayService.delete(h.id).subscribe({
      next: () => {
        this.toastService.success(`Removed ${h.name}.`);
        this.loadHolidays();
      },
      error: () => this.toastService.error('Failed to remove holiday.')
    });
  }

  private loadHolidays(): void {
    this.holidayService.getHolidays().subscribe({
      next: (list) => this.holidays.set(list),
      error: () => this.toastService.error('Unable to load holidays.')
    });
  }
}
