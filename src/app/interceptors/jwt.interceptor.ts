import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import {
  HttpRequest,
  HttpHandler,
  HttpEvent,
  HttpInterceptor,
  HttpErrorResponse
} from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { isPlatformBrowser } from '@angular/common';
import { AuthService } from '../services/auth.service';
import { Router } from '@angular/router';
import { AUTH_STORAGE_KEYS } from '../constants/auth.constants';

@Injectable()
export class JwtInterceptor implements HttpInterceptor {
  constructor(
    private authService: AuthService,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}

  intercept(request: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const runningOnServer = !isPlatformBrowser(this.platformId);
    if (runningOnServer) {
      try {
        console.log('[JwtInterceptor] SSR outgoing request:', request.method, request.url);
      } catch (e) {}
      return next.handle(request);
    }

    // Add Authorization header with JWT token from localStorage
    const token = this.authService.getToken();
    console.log('[AUTH INTERCEPTOR]', 'token exists:', !!token, 'for URL:', request.url);

    if (token) {
      request = request.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`
        }
      });
      console.log('[AUTH INTERCEPTOR]', 'Authorization header added');
    } else {
      console.log('[AUTH INTERCEPTOR]', 'No token found, request will proceed without Authorization header');
    }

    return next.handle(request).pipe(
      catchError((error: HttpErrorResponse) => {
        // Handle both 401 (unauthorized) and 403 (forbidden) errors
        if (error.status === 401 || error.status === 403) {
          const url = error.url || '';
          // Don't logout on auth endpoints (login/register/me) to avoid loops and allow session validation
          const isAuthEndpoint = url.includes('/api/auth/login') ||
                                url.includes('/api/auth/register') ||
                                url.includes('/api/auth/forgot-password') ||
                                url.includes('/api/auth/reset-password') ||
                                url.includes('/api/auth/me');

          // Only navigate on browser, not during SSR
          if (!isAuthEndpoint && isPlatformBrowser(this.platformId)) {
            console.log('[AUTH INTERCEPTOR]', '401/403 error. URL:', url, 'Is auth endpoint:', isAuthEndpoint);
            console.log('[AUTH INTERCEPTOR]', 'Authentication expired or invalid. Logging out automatically...');
            this.authService.logout();
            this.router.navigate(['/login']);
          } else if (isAuthEndpoint) {
            console.log('[AUTH INTERCEPTOR]', '401/403 on auth endpoint (', url, ') - not auto-logging out to allow session validation');
          }
        }
        return throwError(() => error);
      })
    );
  }
}
