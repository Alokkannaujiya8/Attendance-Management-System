import { HttpErrorResponse } from '@angular/common/http';

interface ProblemLike {
  detail?: string;
  title?: string;
  message?: string;
  errors?: Record<string, string[]>;
}

export function extractHttpErrorMessage(error: unknown, fallback = 'An unexpected error occurred.'): string {
  if (!(error instanceof HttpErrorResponse)) {
    return fallback;
  }

  const body = error.error as ProblemLike | string | null | undefined;
  if (body && typeof body === 'object') {
    if (body.errors) {
      const firstError = Object.values(body.errors).flat().find(Boolean);
      if (firstError) {
        return firstError;
      }
    }
    if (body.detail) {
      return body.detail;
    }
    if (body.message) {
      return body.message;
    }
  }

  switch (error.status) {
    case 0:
      return 'Unable to reach the server. Please check that the API is running.';
    case 401:
      return 'Invalid credentials or session expired.';
    case 403:
      return 'You do not have permission to perform this action.';
    case 404:
      return 'Requested resource was not found.';
    default:
      return fallback;
  }
}
