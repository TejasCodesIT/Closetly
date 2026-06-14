import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../services/auth.service';
import { RegisterRequest } from '../../models/auth.model';
import { getErrorMessage } from '../../utils/error.utils';

function passwordStrengthValidator(control: { value: string }): { [key: string]: boolean } | null {
  const v = control.value || '';
  if (!v) return null;
  if (v.length < 8) return { weakPassword: true };
  if (!/[A-Za-z]/.test(v) || !/\d/.test(v)) return { weakPassword: true };
  return null;
}

@Component({
  selector: 'app-register',
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.scss'],
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink]
})
export class RegisterComponent {
  registerForm: FormGroup;
  loading = false;
  submitted = false;
  errorMessage = '';
  showPassword = false;

  constructor(
    private formBuilder: FormBuilder,
    private router: Router,
    private authService: AuthService
  ) {
    this.registerForm = this.formBuilder.group({
      email: ['', [Validators.required, Validators.email]],
      fullName: ['', [Validators.required, Validators.minLength(3)]],
      password: ['', [Validators.required, passwordStrengthValidator]],
      termsAccepted: [false, Validators.requiredTrue],
      latitude: [null],
      longitude: [null]
    });
  }

  get f() { return this.registerForm.controls; }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  onSubmit() {
    this.submitted = true;
    this.errorMessage = '';

    if (this.registerForm.invalid) {
      return;
    }

    this.loading = true;

    const registerData: RegisterRequest = {
      email: this.f['email'].value,
      fullName: this.f['fullName'].value,
      password: this.f['password'].value,
      latitude: this.f['latitude'].value,
      longitude: this.f['longitude'].value
    };

    this.authService.register(registerData).subscribe({
      next: () => {
        this.loading = false;
        this.router.navigate(['/register-success']);
      },
      error: (error) => {
        this.loading = false;
        this.errorMessage = getErrorMessage(error, 'Registration failed. Please try again.');
      }
    });
  }

  getLocation() {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          this.registerForm.patchValue({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          });
        },
        (error) => {
          console.error('Error getting location:', error);
          this.errorMessage = 'Unable to get your location. Please try again.';
        }
      );
    } else {
      this.errorMessage = 'Geolocation is not supported by this browser.';
    }
  }
}
