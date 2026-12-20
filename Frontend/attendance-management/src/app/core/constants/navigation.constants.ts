import { UserRole } from '../models/auth.models';

export interface NavItem {
  label: string;
  route: string;
  icon: string;
  roles: UserRole[];
}

export const SIDEBAR_NAV_ITEMS: readonly NavItem[] = [
  { label: 'Dashboard', route: '/dashboard', icon: 'bi-speedometer2', roles: ['Admin', 'HR', 'Employee'] },
  { label: 'Employees', route: '/employees', icon: 'bi-people', roles: ['Admin', 'HR'] },
  { label: 'Attendance', route: '/attendance', icon: 'bi-clock-history', roles: ['Admin', 'HR', 'Employee'] },
  { label: 'Leaves', route: '/leaves', icon: 'bi-calendar-event', roles: ['Admin', 'HR', 'Employee'] },
  { label: 'Shifts', route: '/shifts', icon: 'bi-alarm', roles: ['Admin', 'HR'] },
  { label: 'Holidays', route: '/holidays', icon: 'bi-sun', roles: ['Admin', 'HR', 'Employee'] },
  { label: 'Reports', route: '/reports', icon: 'bi-file-earmark-bar-graph', roles: ['Admin', 'HR'] }
];
