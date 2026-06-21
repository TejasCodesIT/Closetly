import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { firstValueFrom } from 'rxjs';

export const adminGuard: CanActivateFn = async (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // Wait for auth initialization to complete
  while (authService.isLoading()) {
    await new Promise(resolve => setTimeout(resolve, 50));
  }

  const user = authService.getCurrentUserValue();

  // Check for both 'ADMIN' and 'ROLE_ADMIN' formats
  if (user?.roles?.some(role => role.name === 'ADMIN' || role.name === 'ROLE_ADMIN')) {
    return true;
  }

  router.navigate(['/']);
  return false;
};
