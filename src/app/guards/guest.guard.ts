import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';
import { AuthService } from '../services/auth.service';

@Injectable({
  providedIn: 'root'
})
export class GuestGuard implements CanActivate {
  constructor(
    private authService: AuthService,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}

  canActivate(): boolean {
    if (this.authService.isAuthenticated()) {
      // Only navigate on browser, not during SSR
      if (isPlatformBrowser(this.platformId)) {
        this.router.navigate(['/home']);
      }
      return false;
    }
    return true;
  }
}