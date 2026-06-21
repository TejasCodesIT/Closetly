import { Injectable, Inject, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { AuthService } from '../services/auth.service';
import { Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

@Injectable({ providedIn: 'root' })
export class AuthInitializer {
  private authService = inject(AuthService);
  private platformId = inject(PLATFORM_ID);

  initialize(): Observable<void> {
    if (isPlatformBrowser(this.platformId)) {
      return this.initializeBrowser();
    }

    // On the server we cannot access localStorage; keep auth state pending
    // and avoid rendering auth-specific UI until the browser resolves it.
return of(void 0);
  }

  private initializeBrowser(): Observable<void> {
    const token = this.authService.getToken();

    if (!token) {
this.authService['isLoading'].set(false);
      return of(void 0);
    }

return this.authService.validateToken().pipe(
      catchError((error) => {
this.authService.clearInvalidSession();
        this.authService['isLoading'].set(false);
        return of(void 0);
      })
    );
  }
}

// Factory function for APP_INITIALIZER
export function authInitializerFactory(authInitializer: AuthInitializer) {
  return () => authInitializer.initialize();
}
