import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../services/auth.service';
import { CustomToastService } from '../../components/toast-container.component';

type VerificationState = 'loading' | 'success' | 'error';

@Component({
  selector: 'app-email-verification',
  templateUrl: './email-verification.component.html',
  styleUrls: ['./email-verification.component.scss'],
  standalone: true,
  imports: [CommonModule]
})
export class EmailVerificationComponent implements OnInit {
  state: VerificationState = 'loading';
  errorMessage = '';
  resendCooldown = 0;
  private cooldownInterval: any;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService,
    private toastService: CustomToastService
  ) {}

  ngOnInit(): void {
    const token = this.route.snapshot.queryParams['token'];
    if (token) {
      this.verifyEmail(token);
    } else {
      this.state = 'error';
      this.errorMessage = 'Invalid verification link. No token provided.';
    }
  }

  ngOnDestroy(): void {
    if (this.cooldownInterval) {
      clearInterval(this.cooldownInterval);
    }
  }

  private verifyEmail(token: string): void {
    this.authService.verifyEmail(token).subscribe({
      next: () => {
        this.state = 'success';
        this.toastService.success('Email verified successfully!');
        // Auto redirect after 3 seconds
        setTimeout(() => {
          this.router.navigate(['/login']);
        }, 3000);
      },
      error: (error) => {
        this.state = 'error';
        this.errorMessage = error.error?.message || 'Verification failed. The link may be expired or invalid.';
        this.toastService.error(this.errorMessage);
      }
    });
  }

  resendVerification(): void {
    // Assuming we have the email from somewhere, or prompt user
    // For now, just show a message
    this.toastService.info('Please check your email for the verification link.');
    this.startCooldown();
  }

  private startCooldown(): void {
    this.resendCooldown = 60; // 60 seconds
    this.cooldownInterval = setInterval(() => {
      this.resendCooldown--;
      if (this.resendCooldown <= 0) {
        clearInterval(this.cooldownInterval);
      }
    }, 1000);
  }

  goToLogin(): void {
    this.router.navigate(['/login']);
  }

  goToRegister(): void {
    this.router.navigate(['/register']);
  }
}