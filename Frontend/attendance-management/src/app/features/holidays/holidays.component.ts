import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HolidayDto } from '../../core/models/holiday.models';
import { AuthService } from '../../core/services/auth.service';
import { HolidayService } from '../../core/services/holiday.service';
import { ToastService } from '../../core/services/toast.service';
import { extractHttpErrorMessage } from '../../core/utils/http-error.util';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-holidays',
  imports: [ReactiveFormsModule, PageHeaderComponent, StatusBadgeComponent, EmptyStateComponent],
  templateUrl: './holidays.component.html',
  styleUrl: './holidays.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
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
      error: (err) => {
        this.saving.set(false);
        this.toastService.error(extractHttpErrorMessage(err, 'Could not add holiday.'));
      }
    });
  }

  protected removeHoliday(h: HolidayDto): void {
    this.holidayService.delete(h.id).subscribe({
      next: () => {
        this.toastService.success(`Removed ${h.name}.`);
        this.loadHolidays();
      },
      error: (err) => this.toastService.error(extractHttpErrorMessage(err, 'Failed to remove holiday.'))
    });
  }

  private loadHolidays(): void {
    this.holidayService.getHolidays().subscribe({
      next: (list) => this.holidays.set(list),
      error: (err) => this.toastService.error(extractHttpErrorMessage(err, 'Unable to load holidays.'))
    });
  }
}
