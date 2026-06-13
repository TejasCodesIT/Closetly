import { Component, OnInit, Inject, PLATFORM_ID } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';
import { HeaderComponent } from "./components/header/header.component";
import { ToastContainerComponent } from "./components/toast-container.component";
import { AuthService } from './services/auth.service';
import { Router } from '@angular/router';


@Component({
  selector: 'app-root',
  standalone:true,
  imports: [RouterOutlet,  ToastContainerComponent],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent implements OnInit {
  title = 'closetly';

  constructor(
    private authService: AuthService,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}

  ngOnInit(): void {
    // Skip token validation during SSR - only run on browser
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    // Try to validate token - check if stored token is still valid
    console.log('[App] Validating current user session...');
    this.authService.validateToken().subscribe({
      next: (user) => {
        console.log('[App] Current user refreshed successfully:', user.email);
      },
      error: (error) => {
        console.log('[App] No valid session found (401/403), clearing invalid session state');
        // Clear invalid session state but don't redirect - let auth guards handle routing
        // This prevents automatic logout loops while ensuring clean state
        this.authService.clearInvalidSession();
      }
    });
  }
}
