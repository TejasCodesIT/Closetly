import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../services/auth.service';
import { ForgotPasswordRequest, ResetPasswordRequest } from '../../models/auth.model';

@Component({
  selector: 'app-forgot-password',
  templateUrl: './forgot-password.component.html',
  styleUrls: ['./forgot-password.component.scss'],
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink]
})
export class ForgotPasswordComponent {
  step: 'request' | 'reset' = 'request';
  requestForm: FormGroup;
  resetForm: FormGroup;
  loading = false;
  submitted = false;
  errorMessage = '';
  successMessage = '';

  constructor(
    private formBuilder: FormBuilder,
    private router: Router,
    private authService: AuthService
  ) {
    this.requestForm = this.formBuilder.group({
      email: ['', [Validators.required, Validators.email]]
    });

    this.resetForm = this.formBuilder.group({
      token: ['', [Validators.required]],
      newPassword: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', [Validators.required]]
    }, { validators: this.passwordMatchValidator });
  }

  get requestF() { return this.requestForm.controls; }
  get resetF() { return this.resetForm.controls; }

  passwordMatchValidator(group: FormGroup) {
    const password = group.get('newPassword')?.value;
    const confirmPassword = group.get('confirmPassword')?.value;
    return password === confirmPassword ? null : { passwordMismatch: true };
  }

  onRequestSubmit() {
    this.submitted = true;
    this.errorMessage = '';
    this.successMessage = '';

    if (this.requestForm.invalid) {
      return;
    }

    this.loading = true;

    const request: ForgotPasswordRequest = {
      email: this.requestF['email'].value
    };

    this.authService.forgotPassword(request).subscribe({
      next: () => {
        this.loading = false;
        this.successMessage = 'Password reset email sent successfully. Please check your email for the reset token.';
        this.step = 'reset';
      },
      error: (error) => {
        this.loading = false;
        this.errorMessage = error.error?.message || 'Failed to send reset email. Please try again.';
      }
    });
  }

  onResetSubmit() {
    this.submitted = true;
    this.errorMessage = '';
    this.successMessage = '';

    if (this.resetForm.invalid) {
      return;
    }

    this.loading = true;

    const resetRequest: ResetPasswordRequest = {
      token: this.resetF['token'].value,
      newPassword: this.resetF['newPassword'].value
    };

    this.authService.resetPassword(resetRequest).subscribe({
      next: () => {
        this.loading = false;
        this.successMessage = 'Password reset successfully. You can now log in with your new password.';
        setTimeout(() => {
          this.router.navigate(['/login']);
        }, 3000);
      },
      error: (error) => {
        this.loading = false;
        this.errorMessage = error.error?.message || 'Failed to reset password. Please try again.';
      }
    });
  }

  backToRequest() {
    this.step = 'request';
    this.errorMessage = '';
    this.successMessage = '';
    this.submitted = false;
  }
}
