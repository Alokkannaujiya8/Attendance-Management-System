import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { AdminDashboardDto } from '../../../core/models/dashboard.models';

@Component({
  selector: 'app-admin-dashboard',
  templateUrl: './admin-dashboard.component.html',
  styleUrl: './admin-dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdminDashboardComponent {
  readonly data = input.required<AdminDashboardDto>();
}
