import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { environment } from '../environments/environment';
import { HealthService } from './core/services/health.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App implements OnInit {
  private readonly healthService = inject(HealthService);

  protected readonly title = signal('Attendance Management System');
  protected readonly apiBaseUrl = signal(environment.apiBaseUrl || '(same origin)');
  protected readonly apiStatus = signal<'checking' | 'connected' | 'error'>('checking');
  protected readonly apiMessage = signal('Checking backend API connectivity...');

  ngOnInit(): void {
    this.verifyConnection();
  }

  protected verifyConnection(): void {
    this.apiStatus.set('checking');
    this.apiMessage.set('Checking backend API connectivity...');

    this.healthService.checkHealth().subscribe({
      next: (response) => {
        this.apiStatus.set('connected');
        this.apiMessage.set(`API Response: ${response}`);
      },
      error: () => {
        this.apiStatus.set('error');
        this.apiMessage.set('Unable to reach backend API. Ensure AttendanceManagement.API is running.');
      }
    });
  }
}
