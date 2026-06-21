import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../services/auth.service';
import { CustomToastService } from '../../components/toast-container.component';
import { LoginRequest } from '../../models/auth.model';
import { getErrorMessage } from '../../utils/error.utils';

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
  successMessage = ''; 
  showNav = false; // ✅ Add this property to control header visibility
  showBanner = false;

  constructor(
    private formBuilder: FormBuilder,
    private router: Router,
    private route: ActivatedRoute,
    private authService: AuthService,
    private toastService: CustomToastService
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

    const returnUrl = this.router.getCurrentNavigation()?.extras?.state?.['returnUrl']
      || this.route.snapshot.queryParams['returnUrl']
      || '/home';

    this.authService.login(loginRequest).subscribe({
      next: () => {
        if (this.f['keepSignedIn'].value && typeof window !== 'undefined') {
          localStorage.setItem('keepSignedIn', 'true');
        }
        this.router.navigateByUrl(returnUrl);
      },
      error: (error) => {
        this.loading = false;
        this.loginError = getErrorMessage(error, 'Login failed. Please try again.');
      }
    });
  }

  loginWithGoogle(): void {
    // TODO: Implement Google OAuth login
     ('Google login clicked');
    // For now, just show an info toast
    this.toastService.info('Google login functionality will be implemented soon');
  }

  loginWithFacebook(): void {
    // TODO: Implement Facebook OAuth login
     ('Facebook login clicked');
    // For now, just show an info toast
    this.toastService.info('Facebook login functionality will be implemented soon');
  }
}
