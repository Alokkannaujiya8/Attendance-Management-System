import { HttpErrorResponse } from '@angular/common/http';
import { extractHttpErrorMessage } from './http-error.util';

describe('extractHttpErrorMessage', () => {
  it('returns first validation error when ProblemDetails contains errors', () => {
    const err = new HttpErrorResponse({
      status: 400,
      error: { errors: { Email: ['Invalid email address.'] } }
    });
    expect(extractHttpErrorMessage(err)).toBe('Invalid email address.');
  });

  it('returns detail when ProblemDetails contains detail', () => {
    const err = new HttpErrorResponse({
      status: 409,
      error: { detail: 'Attendance already exists.' }
    });
    expect(extractHttpErrorMessage(err)).toBe('Attendance already exists.');
  });

  it('returns friendly offline message for status 0', () => {
    const err = new HttpErrorResponse({ status: 0 });
    expect(extractHttpErrorMessage(err)).toContain('Unable to reach the server');
  });

  it('returns fallback for non-HTTP errors', () => {
    expect(extractHttpErrorMessage(new Error('boom'), 'Fallback!')).toBe('Fallback!');
  });
});
