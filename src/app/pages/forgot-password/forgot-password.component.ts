import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../services/auth.service';
import { ForgotPasswordRequest } from '../../models/auth.model';
import { getErrorMessage } from '../../utils/error.utils';

@Component({
  selector: 'app-forgot-password',
  templateUrl: './forgot-password.component.html',
  styleUrls: ['./forgot-password.component.scss'],
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink]
})
export class ForgotPasswordComponent {
  forgotForm: FormGroup;
  loading = false;
  submitted = false;
  errorMessage = '';
  successMessage = '';

  constructor(
    private formBuilder: FormBuilder,
    private router: Router,
    private authService: AuthService
  ) {
    this.forgotForm = this.formBuilder.group({
      email: ['', [Validators.required, Validators.email]]
    });
  }

  get f() { return this.forgotForm.controls; }

  onSubmit() {
    this.submitted = true;
    this.errorMessage = '';
    this.successMessage = '';

    if (this.forgotForm.invalid) {
      return;
    }

    this.loading = true;
    const request: ForgotPasswordRequest = {
      email: this.f['email'].value
    };

    this.authService.forgotPassword(request).subscribe({
      next: (response) => {
        this.loading = false;
        const msg = response?.message || '';
        if (msg.toLowerCase().includes('no account found')) {
          this.errorMessage = msg;
        } else {
          this.successMessage = msg;
          this.forgotForm.reset();
          this.submitted = false;
        }
      },
      error: (error) => {
        this.loading = false;
        this.errorMessage = getErrorMessage(error, 'An error occurred. Please try again.');
      }
    });
  }
}
