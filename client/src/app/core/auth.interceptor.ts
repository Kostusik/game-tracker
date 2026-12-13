import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { tap } from 'rxjs';
import { Auth } from './auth';
import { errorMessage } from './error-message';
import { Toasts } from './toasts';

/** Adds the token to API calls and signs the user out once it is rejected. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(Auth);
  const toasts = inject(Toasts);
  const token = auth.token();
  if (!token || !req.url.startsWith('/api/')) return next(req);

  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })).pipe(
    tap({
      error: (error: unknown) => {
        // The token check avoids signing out twice when parallel requests fail.
        if (error instanceof HttpErrorResponse && error.status === 401 && auth.token() === token) {
          toasts.error(errorMessage(error));
          auth.logout();
        }
      },
    }),
  );
};
