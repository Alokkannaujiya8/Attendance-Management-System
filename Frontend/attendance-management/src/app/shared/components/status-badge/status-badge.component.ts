import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-status-badge',
  templateUrl: './status-badge.component.html',
  styleUrl: './status-badge.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class StatusBadgeComponent {
  readonly status = input.required<string>();
  readonly label = input<string>();
  readonly pill = input<boolean>(false);

  protected readonly displayText = computed(() => this.label() ?? this.status());

  protected readonly badgeClass = computed(() => {
    switch (this.status()) {
      case 'Present':
      case 'Approved':
      case 'Active':
        return 'text-bg-success';
      case 'Absent':
      case 'Rejected':
        return 'text-bg-danger';
      case 'HalfDay':
      case 'Pending':
      case 'Late':
        return 'text-bg-warning';
      case 'OnLeave':
      case 'Optional':
        return 'text-bg-info';
      case 'Mandatory':
        return 'text-bg-primary';
      case 'Inactive':
        return 'text-bg-secondary';
      default:
        return 'bg-light text-dark border';
    }
  });
}
