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

    const token = this.authService.getToken();

    if (token) {
      console.log('[App] Token found, refreshing current user...');
      this.authService.validateToken().subscribe({
        next: (user) => {
          console.log('[App] Current user refreshed:', user.email);
        },
        error: (error) => {
          console.log('[App] Token invalid or user refresh failed, logging out:', error?.message || error);
          this.authService.logout();
          this.router.navigate(['/login']);
        }
      });
    } else {
      console.log('[App] No token found');
    }
  }
}
