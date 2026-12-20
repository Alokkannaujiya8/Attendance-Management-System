import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { UserRole } from '../../core/models/auth.models';
import { AuthService } from '../../core/services/auth.service';

interface NavItem {
  label: string;
  route: string;
  icon: string;
  roles: UserRole[];
  ready: boolean;
}

@Component({
  selector: 'app-main-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="ams-shell d-flex min-vh-100">
      <!-- Dark Navy Sidebar -->
      <aside class="ams-sidebar d-flex flex-column text-white" [class.open]="sidebarOpen()">
        <div class="ams-brand d-flex align-items-center justify-content-between px-3 py-3 border-bottom border-secondary border-opacity-25">
          <div class="d-flex align-items-center gap-2">
            <span class="brand-badge rounded-3 d-inline-flex align-items-center justify-content-center">
              <i class="bi bi-calendar2-check-fill"></i>
            </span>
            <div>
              <div class="fw-bold lh-1">AMS Portal</div>
              <small class="text-white-50">HRMS Suite</small>
            </div>
          </div>
          <button type="button" class="btn btn-sm btn-link text-white d-lg-none" (click)="sidebarOpen.set(false)">
            <i class="bi bi-x-lg"></i>
          </button>
        </div>

        <nav class="flex-grow-1 px-2 py-3 overflow-auto">
          <div class="text-uppercase text-white-50 small px-3 mb-2 fw-semibold" style="font-size: 0.7rem; letter-spacing: 0.08em;">
            Navigation
          </div>
          @for (item of visibleNavItems(); track item.route) {
            <a
              [routerLink]="item.ready ? item.route : null"
              routerLinkActive="active"
              class="nav-link ams-nav-link d-flex align-items-center gap-2 px-3 py-2 rounded-2 mb-1"
              [class.disabled]="!item.ready"
              (click)="sidebarOpen.set(false)"
            >
              <i class="bi" [class]="item.icon"></i>
              <span class="flex-grow-1">{{ item.label }}</span>
              @if (!item.ready) {
                <span class="badge bg-secondary bg-opacity-50 fw-normal" style="font-size: 0.65rem;">Soon</span>
              }
            </a>
          }
        </nav>

        <div class="p-3 border-top border-secondary border-opacity-25">
          <button
            type="button"
            class="btn btn-outline-light btn-sm w-100 d-flex align-items-center justify-content-center gap-2"
            (click)="logout()"
          >
            <i class="bi bi-box-arrow-left"></i>
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <!-- Main Area -->
      <div class="flex-grow-1 d-flex flex-column min-w-0">
        <!-- Top Navbar -->
        <header class="ams-topbar bg-white border-bottom px-3 px-md-4 py-2 d-flex align-items-center justify-content-between">
          <div class="d-flex align-items-center gap-2">
            <button type="button" class="btn btn-outline-secondary btn-sm d-lg-none" (click)="sidebarOpen.set(true)">
              <i class="bi bi-list"></i>
            </button>
            <span class="fw-semibold text-dark d-none d-sm-inline">Attendance Management System</span>
          </div>

          <div class="dropdown">
            <button
              class="btn btn-light border d-flex align-items-center gap-2 dropdown-toggle"
              type="button"
              data-bs-toggle="dropdown"
              aria-expanded="false"
            >
              <span class="avatar-circle d-inline-flex align-items-center justify-content-center rounded-circle text-white fw-semibold">
                {{ userInitial() }}
              </span>
              <span class="d-none d-md-inline small text-start lh-sm">
                <span class="d-block fw-semibold text-dark">{{ userEmail() }}</span>
                <span class="text-muted">{{ userRole() }}</span>
              </span>
            </button>
            <ul class="dropdown-menu dropdown-menu-end shadow-sm">
              <li class="px-3 py-2 border-bottom d-md-none">
                <div class="fw-semibold small">{{ userEmail() }}</div>
                <span class="badge bg-primary">{{ userRole() }}</span>
              </li>
              <li>
                <button type="button" class="dropdown-item text-danger d-flex align-items-center gap-2" (click)="logout()">
                  <i class="bi bi-box-arrow-right"></i> Logout
                </button>
              </li>
            </ul>
          </div>
        </header>

        <!-- Page Content -->
        <main class="flex-grow-1 p-3 p-md-4">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
  styles: [`
    .ams-sidebar {
      width: var(--ams-sidebar-width, 260px);
      background: var(--ams-navy, #0f172a);
      flex-shrink: 0;
    }

    .brand-badge {
      width: 36px;
      height: 36px;
      background: linear-gradient(135deg, #1d4ed8, #16a34a);
      color: #fff;
      font-size: 1.1rem;
    }

    .ams-nav-link {
      color: rgba(255, 255, 255, 0.78);
      text-decoration: none;
      font-size: 0.92rem;
      transition: background 0.15s ease, color 0.15s ease;

      &:hover:not(.disabled) {
        background: rgba(255, 255, 255, 0.08);
        color: #fff;
      }

      &.active {
        background: #1d4ed8;
        color: #fff;
      }

      &.disabled {
        opacity: 0.45;
        cursor: not-allowed;
      }
    }

    .avatar-circle {
      width: 32px;
      height: 32px;
      background: #0f172a;
      font-size: 0.85rem;
    }

    @media (max-width: 991.98px) {
      .ams-sidebar {
        position: fixed;
        top: 0;
        left: 0;
        bottom: 0;
        z-index: 1050;
        transform: translateX(-100%);
        transition: transform 0.2s ease;

        &.open {
          transform: translateX(0);
        }
      }
    }
  `]
})
export class MainLayoutComponent {
  private readonly authService = inject(AuthService);

  protected readonly sidebarOpen = signal(false);
  protected readonly userEmail = computed(() => this.authService.currentUser()?.email ?? '');
  protected readonly userRole = computed(() => this.authService.userRole() ?? 'Employee');
  protected readonly userInitial = computed(() => (this.userEmail()[0] ?? 'U').toUpperCase());

  private readonly navItems: NavItem[] = [
    { label: 'Dashboard', route: '/dashboard', icon: 'bi-speedometer2', roles: ['Admin', 'HR', 'Employee'], ready: true },
    { label: 'Employees', route: '/employees', icon: 'bi-people', roles: ['Admin', 'HR'], ready: false },
    { label: 'Attendance', route: '/attendance', icon: 'bi-clock-history', roles: ['Admin', 'HR', 'Employee'], ready: false },
    { label: 'Leaves', route: '/leaves', icon: 'bi-calendar-event', roles: ['Admin', 'HR', 'Employee'], ready: false },
    { label: 'Shifts', route: '/shifts', icon: 'bi-alarm', roles: ['Admin', 'HR'], ready: false },
    { label: 'Holidays', route: '/holidays', icon: 'bi-sun', roles: ['Admin', 'HR', 'Employee'], ready: false },
    { label: 'Reports', route: '/reports', icon: 'bi-file-earmark-bar-graph', roles: ['Admin', 'HR'], ready: false }
  ];

  protected readonly visibleNavItems = computed(() => {
    const role = this.authService.userRole();
    return this.navItems.filter((item) => role !== null && item.roles.includes(role));
  });

  protected logout(): void {
    this.authService.logout(true);
  }
}
