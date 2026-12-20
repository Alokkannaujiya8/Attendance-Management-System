import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ShiftDto } from '../../core/models/employee.models';
import { ShiftService } from '../../core/services/shift.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-shifts',
  imports: [ReactiveFormsModule],
  template: `
    <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
      <div>
        <h3 class="fw-bold mb-1">Shifts</h3>
        <p class="text-muted mb-0">Configure working hours and late-arrival grace periods.</p>
      </div>
    </div>

    <div class="row g-3">
      <div class="col-lg-5">
        <div class="ams-card p-4">
          <h5 class="fw-bold mb-3">Add Shift</h5>
          <form [formGroup]="form" (ngSubmit)="createShift()" novalidate>
            <div class="mb-3">
              <label class="form-label fw-semibold">Shift Name *</label>
              <input type="text" class="form-control" formControlName="name" placeholder="Morning Shift" />
            </div>
            <div class="row g-2 mb-3">
              <div class="col-6">
                <label class="form-label fw-semibold">Start Time *</label>
                <input type="time" class="form-control" formControlName="startTime" />
              </div>
              <div class="col-6">
                <label class="form-label fw-semibold">End Time *</label>
                <input type="time" class="form-control" formControlName="endTime" />
              </div>
            </div>
            <div class="mb-3">
              <label class="form-label fw-semibold">Grace Minutes</label>
              <input type="number" class="form-control" formControlName="graceMinutes" min="0" max="120" />
            </div>
            <button type="submit" class="btn btn-primary w-100" [disabled]="saving() || form.invalid">
              @if (saving()) { <span class="spinner-border spinner-border-sm me-1"></span> }
              Save Shift
            </button>
          </form>
        </div>
      </div>

      <div class="col-lg-7">
        <div class="ams-card overflow-hidden">
          <div class="table-responsive">
            <table class="table table-hover align-middle mb-0">
              <thead class="table-light">
                <tr><th>Name</th><th>Timing</th><th>Grace</th><th>Status</th></tr>
              </thead>
              <tbody>
                @for (s of shifts(); track s.id) {
                  <tr>
                    <td class="fw-semibold">{{ s.name }}</td>
                    <td>{{ s.startTime.slice(0,5) }} - {{ s.endTime.slice(0,5) }}</td>
                    <td>{{ s.graceMinutes }} mins</td>
                    <td><span class="badge" [class]="s.isActive ? 'text-bg-success' : 'text-bg-secondary'">{{ s.isActive ? 'Active' : 'Inactive' }}</span></td>
                  </tr>
                } @empty {
                  <tr><td colspan="4" class="text-center text-muted py-4">No shifts configured yet.</td></tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `
})
export class ShiftsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly shiftService = inject(ShiftService);
  private readonly toastService = inject(ToastService);

  protected readonly shifts = signal<ShiftDto[]>([]);
  protected readonly saving = signal(false);

  protected readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    startTime: ['09:00', Validators.required],
    endTime: ['18:00', Validators.required],
    graceMinutes: [15, [Validators.required, Validators.min(0), Validators.max(120)]]
  });

  ngOnInit(): void {
    this.loadShifts();
  }

  protected createShift(): void {
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    this.saving.set(true);
    this.shiftService.create({
      name: v.name,
      startTime: `${v.startTime}:00`,
      endTime: `${v.endTime}:00`,
      graceMinutes: v.graceMinutes
    }).subscribe({
      next: () => {
        this.saving.set(false);
        this.form.reset({ name: '', startTime: '09:00', endTime: '18:00', graceMinutes: 15 });
        this.toastService.success('Shift created.');
        this.loadShifts();
      },
      error: () => {
        this.saving.set(false);
        this.toastService.error('Could not create shift.');
      }
    });
  }

  private loadShifts(): void {
    this.shiftService.getShifts(false).subscribe({
      next: (list) => this.shifts.set(list),
      error: () => this.toastService.error('Unable to load shifts.')
    });
  }
}
