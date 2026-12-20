import { TestBed } from '@angular/core/testing';
import { StatusBadgeComponent } from './status-badge.component';

describe('StatusBadgeComponent', () => {
  it('renders success class for Present and danger class for Absent', () => {
    const fixture = TestBed.createComponent(StatusBadgeComponent);
    fixture.componentRef.setInput('status', 'Present');
    fixture.detectChanges();
    const span = fixture.nativeElement.querySelector('span') as HTMLElement;
    expect(span.classList.contains('text-bg-success')).toBeTrue();
    expect(span.textContent?.trim()).toBe('Present');

    fixture.componentRef.setInput('status', 'Absent');
    fixture.detectChanges();
    expect(span.classList.contains('text-bg-danger')).toBeTrue();
  });
});
