import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, RouterStateSnapshot, Router, UrlTree } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';
import { AuthService } from '../services/auth.service';
import { map } from 'rxjs/operators';

import { Observable, of } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AdminGuard implements CanActivate {

  constructor(
    private authService: AuthService,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): Observable<boolean | UrlTree> {
    // Skip admin check on SSR - allow rendering, client will verify
    if (!isPlatformBrowser(this.platformId)) {
      return of(true);  // Allow SSR to proceed, browser will check permissions
    }

    return this.authService.getCurrentUser().pipe(
      map(user => {
        // Check for both 'ADMIN' and 'ROLE_ADMIN' formats
        if (user?.roles?.some(role => role.name === 'ADMIN' || role.name === 'ROLE_ADMIN')) {
          return true;
        }
        return this.router.createUrlTree(['/']);
      })
    );
  }
} 