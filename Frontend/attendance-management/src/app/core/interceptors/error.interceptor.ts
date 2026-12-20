import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { ToastService } from '../services/toast.service';
import { extractHttpErrorMessage } from '../utils/http-error.util';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const toastService = inject(ToastService);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse) {
        if (error.status === 403) {
          toastService.error(extractHttpErrorMessage(error));
        } else if (error.status >= 500) {
          toastService.error('Server error occurred. Please try again shortly.');
        }
      }
      return throwError(() => error);
    })
  );
};
