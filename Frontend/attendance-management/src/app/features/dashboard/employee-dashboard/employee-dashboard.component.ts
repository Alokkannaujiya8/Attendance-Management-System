import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { EmployeeDashboardDto } from '../../../core/models/dashboard.models';

@Component({
  selector: 'app-employee-dashboard',
  imports: [DatePipe],
  templateUrl: './employee-dashboard.component.html',
  styleUrl: './employee-dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class EmployeeDashboardComponent {
  readonly data = input.required<EmployeeDashboardDto>();
}
