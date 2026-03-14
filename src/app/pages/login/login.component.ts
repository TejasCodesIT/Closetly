import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../services/auth.service';
import { LoginRequest } from '../../models/auth.model';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink]
})
export class LoginComponent {
  loginForm: FormGroup;
  loading = false;
  submitted = false;
  loginError = '';
  showPassword = false;

  constructor(
    private formBuilder: FormBuilder,
    private router: Router,
    private authService: AuthService
  ) {
    this.loginForm = this.formBuilder.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      keepSignedIn: [false]
    });
  }

  get f() { return this.loginForm.controls; }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  onSubmit() {
    this.submitted = true;
    this.loginError = '';

    if (this.loginForm.invalid) {
      return;
    }

    this.loading = true;
    const loginRequest: LoginRequest = {
      email: this.f['email'].value,
      password: this.f['password'].value
    };

    this.authService.login(loginRequest).subscribe({
      next: () => {
        // Handle keep signed in logic if needed
        if (this.f['keepSignedIn'].value) {
          // Store authentication state for longer period
          localStorage.setItem('keepSignedIn', 'true');
        }
        this.router.navigate(['/products']);
      },
      error: (error) => {
        console.error('Login failed:', error);
        this.loading = false;
        if (error.status === 401) {
          this.loginError = 'Invalid email or password';
        } else {
          this.loginError = 'Login failed. Please try again.';
        }
      }
    });
  }

  loginWithGoogle(): void {
    // TODO: Implement Google OAuth login
    console.log('Google login clicked');
    // For now, just show an alert
    alert('Google login functionality will be implemented soon');
  }

  loginWithFacebook(): void {
    // TODO: Implement Facebook OAuth login
    console.log('Facebook login clicked');
    // For now, just show an alert
    alert('Facebook login functionality will be implemented soon');
  }
}
