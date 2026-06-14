import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { CustomToastService } from '../../components/toast-container.component';

@Component({
  selector: 'app-register-success',
  templateUrl: './register-success.component.html',
  styleUrls: ['./register-success.component.scss'],
  standalone: true,
  imports: [CommonModule]
})
export class RegisterSuccessComponent implements OnInit {

  constructor(
    private router: Router,
    private toastService: CustomToastService
  ) {}

  ngOnInit(): void {
    // Show toast notification
    this.toastService.success('Verification link has been sent to your email. Please check your inbox.');

    // Auto redirect after 3 seconds
    setTimeout(() => {
      this.router.navigate(['/login'], {
        state: { showBanner: true }
      });
    }, 3000);
  }
}