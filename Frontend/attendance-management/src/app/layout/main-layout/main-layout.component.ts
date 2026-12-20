import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { SIDEBAR_NAV_ITEMS } from '../../core/constants/navigation.constants';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-main-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './main-layout.component.html',
  styleUrl: './main-layout.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MainLayoutComponent {
  private readonly authService = inject(AuthService);

  protected readonly sidebarOpen = signal(false);
  protected readonly userEmail = computed(() => this.authService.currentUser()?.email ?? '');
  protected readonly userRole = computed(() => this.authService.userRole() ?? 'Employee');
  protected readonly userInitial = computed(() => (this.userEmail()[0] ?? 'U').toUpperCase());

  protected readonly visibleNavItems = computed(() => {
    const role = this.authService.userRole();
    return SIDEBAR_NAV_ITEMS.filter((item) => role !== null && item.roles.includes(role));
  });

  protected toggleSidebar(open: boolean): void {
    this.sidebarOpen.set(open);
  }

  protected logout(): void {
    this.authService.logout(true);
  }
}
