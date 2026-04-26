import { Component, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HeaderComponent } from "./components/header/header.component";
import { ToastContainerComponent } from "./components/toast-container.component";
import { AuthService } from './services/auth.service';
import { Router } from '@angular/router';


@Component({
  selector: 'app-root',
  imports: [RouterOutlet, HeaderComponent, ToastContainerComponent],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent implements OnInit {
  title = 'closetly';

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // ✅ TASK 3: Validate token on app load
    const token = this.authService.getToken();

    if (token) {
      console.log('[App] Token found, validating...');
      this.authService.validateToken().subscribe({
        next: (user) => {
          console.log('[App] Token valid, user:', user.email);
          // Token is valid, user stays logged in
        },
        error: (error) => {
          console.log('[App] Token invalid, logging out:', error.message);
          // Token is invalid, logout user
          this.authService.logout();
          this.router.navigate(['/login']);
        }
      });
    } else {
      console.log('[App] No token found');
    }
  }
}
