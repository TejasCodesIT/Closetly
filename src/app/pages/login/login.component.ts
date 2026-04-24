import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../services/auth.service';
import { LoginRequest } from '../../models/auth.model';
import { getErrorMessage } from '../../utils/error.utils';
import { HeaderComponent } from "../../components/header/header.component";

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, HeaderComponent]
})
export class LoginComponent {
  loginForm: FormGroup;
  loading = false;
  submitted = false;
  loginError = '';
  showPassword = false;
  successMessage = ''; 
  showNav = false; // ✅ Add this property to control header visibility
  showBanner = false;

  constructor(
    private formBuilder: FormBuilder,
    private router: Router,
    private authService: AuthService
  ) {
    this.loginForm = this.formBuilder.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required]],
      keepSignedIn: [false]
    });

     // ✅ GET MESSAGE FROM REGISTER PAGE
  const navigation = this.router.getCurrentNavigation();
  this.successMessage = navigation?.extras?.state?.['message'] || '';
  this.showBanner = navigation?.extras?.state?.['showBanner'] || false;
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
        if (this.f['keepSignedIn'].value) {
          localStorage.setItem('keepSignedIn', 'true');
        }
        this.router.navigate(['/products']);
      },
      error: (error) => {
        this.loading = false;
        this.loginError = getErrorMessage(error, 'Login failed. Please try again.');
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
