import { Injectable } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, RouterStateSnapshot, Router, UrlTree } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { map } from 'rxjs/operators'; // ✅ FIX import

import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AdminGuard implements CanActivate {

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): Observable<boolean | UrlTree> {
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