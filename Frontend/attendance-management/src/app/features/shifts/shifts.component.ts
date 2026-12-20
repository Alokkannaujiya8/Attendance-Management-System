import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ShiftDto } from '../../core/models/shift.models';
import { ShiftService } from '../../core/services/shift.service';
import { ToastService } from '../../core/services/toast.service';
import { extractHttpErrorMessage } from '../../core/utils/http-error.util';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-shifts',
  imports: [ReactiveFormsModule, PageHeaderComponent, StatusBadgeComponent, EmptyStateComponent],
  templateUrl: './shifts.component.html',
  styleUrl: './shifts.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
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
      error: (err) => {
        this.saving.set(false);
        this.toastService.error(extractHttpErrorMessage(err, 'Could not create shift.'));
      }
    });
  }

  private loadShifts(): void {
    this.shiftService.getShifts(false).subscribe({
      next: (list) => this.shifts.set(list),
      error: (err) => this.toastService.error(extractHttpErrorMessage(err, 'Unable to load shifts.'))
    });
  }
}
