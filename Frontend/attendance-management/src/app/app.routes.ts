import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';
import { roleGuard } from './core/guards/role.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/login/login.component').then((m) => m.LoginComponent)
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./layout/main-layout/main-layout.component').then((m) => m.MainLayoutComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent)
      },
      {
        path: 'employees',
        loadChildren: () =>
          import('./features/employees/employees.routes').then((m) => m.EMPLOYEES_ROUTES)
      },
      {
        path: 'shifts',
        canActivate: [roleGuard(['Admin', 'HR'])],
        loadComponent: () =>
          import('./features/shifts/shifts.component').then((m) => m.ShiftsComponent)
      },
      {
        path: 'holidays',
        loadComponent: () =>
          import('./features/holidays/holidays.component').then((m) => m.HolidaysComponent)
      },
      {
        path: 'attendance',
        loadComponent: () =>
          import('./features/attendance/attendance.component').then((m) => m.AttendanceComponent)
      },
      {
        path: 'leaves',
        loadComponent: () =>
          import('./features/leaves/leaves.component').then((m) => m.LeavesComponent)
      },
      {
        path: 'reports',
        canActivate: [roleGuard(['Admin', 'HR'])],
        loadComponent: () =>
          import('./features/reports/reports.component').then((m) => m.ReportsComponent)
      }
    ]
  },
  { path: '**', redirectTo: 'dashboard' }
];
