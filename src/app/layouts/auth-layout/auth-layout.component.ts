import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, RouterLink } from '@angular/router';

@Component({
  selector: 'app-auth-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink],
  template: `
    <div class="auth-layout">
      <header class="auth-header">
        <a routerLink="/home" class="auth-logo">
          <span class="auth-logo-text">Closetly</span>
        </a>
      </header>
      <main class="auth-content">
        <router-outlet></router-outlet>
      </main>
    </div>
  `,
  styles: [`
    .auth-layout {
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      background: linear-gradient(180deg, #0f0a18 0%, #120b16 100%);
    }
    .auth-header {
      padding: 16px 24px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.06);
    }
    .auth-logo {
      text-decoration: none;
      font-size: 20px;
      font-weight: 700;
      color: #a855f7;
      transition: color 0.2s;
    }
    .auth-logo:hover {
      color: #c084fc;
    }
    .auth-content {
      flex: 1;
      display: flex;
      flex-direction: column;
    }
  `]
})
export class AuthLayoutComponent {}
