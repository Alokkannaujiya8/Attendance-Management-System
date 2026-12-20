import { Routes } from '@angular/router';
import { roleGuard } from '../../core/guards/role.guard';

export const EMPLOYEES_ROUTES: Routes = [
  {
    path: '',
    canActivate: [roleGuard(['Admin', 'HR'])],
    loadComponent: () =>
      import('./employee-list/employee-list.component').then((m) => m.EmployeeListComponent)
  },
  {
    path: 'new',
    canActivate: [roleGuard(['Admin', 'HR'])],
    loadComponent: () =>
      import('./employee-form/employee-form.component').then((m) => m.EmployeeFormComponent)
  },
  {
    path: ':id',
    loadComponent: () =>
      import('./employee-details/employee-details.component').then((m) => m.EmployeeDetailsComponent)
  },
  {
    path: ':id/edit',
    canActivate: [roleGuard(['Admin', 'HR'])],
    loadComponent: () =>
      import('./employee-form/employee-form.component').then((m) => m.EmployeeFormComponent)
  }
];
