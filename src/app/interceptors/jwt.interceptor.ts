import { Injectable } from '@angular/core';
import {
  HttpRequest,
  HttpHandler,
  HttpEvent,
  HttpInterceptor,
  HttpErrorResponse
} from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from '../services/auth.service';
import { Router } from '@angular/router';

@Injectable()
export class JwtInterceptor implements HttpInterceptor {
  constructor(private authService: AuthService, private router: Router) {}

  intercept(request: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const token = this.authService.getToken();

    if (token) {
      request = request.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`
        }
      });
    }

    return next.handle(request).pipe(
      catchError((error: HttpErrorResponse) => {
        // ✅ Handle both 401 (unauthorized) and 403 (forbidden) errors
        if (error.status === 401 || error.status === 403) {
          const url = error.url || '';
          // Don't logout on auth endpoints (login/register) to avoid loops
          const isAuthEndpoint = url.includes('/api/auth/login') ||
                                url.includes('/api/auth/register') ||
                                url.includes('/api/auth/forgot-password') ||
                                url.includes('/api/auth/reset-password');

          if (!isAuthEndpoint) {
            console.log('[Auth] Authentication expired or invalid. Logging out automatically...');
            this.authService.logout();
            this.router.navigate(['/login']);
          }
        }
        return throwError(() => error);
      })
    );
  }
}
