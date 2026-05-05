import { Injectable, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ToastComponent, Toast } from './toast/toast.component';

@Injectable({
  providedIn: 'root'
})
export class CustomToastService {
  private container: ToastContainerComponent | null = null;

  setContainer(container: ToastContainerComponent): void {
    this.container = container;
  }

  success(message: string, duration = 6000): void {
    this.addToast(message, 'success', duration);
  }

  error(message: string, duration = 6000): void {
    this.addToast(message, 'error', duration);
  }

  warning(message: string, duration = 6000): void {
    this.addToast(message, 'warning', duration);
  }

  info(message: string, duration = 6000): void {
    this.addToast(message, 'info', duration);
  }

  private addToast(message: string, type: 'success' | 'error' | 'warning' | 'info', duration: number): void {
    if (this.container) {
      this.container.addToast(message, type, duration);
    }
  }
}

@Component({
  selector: 'app-toast-container',
  template: `
    <div class="toast-container">
      <app-toast
        *ngFor="let toast of toasts"
        [message]="toast.message"
        [type]="toast.type"
        [duration]="toast.duration"
        (closed)="removeToast(toast.id)">
      </app-toast>
    </div>
  `,
  styleUrls: ['./toast-container.component.scss'],
  standalone: true,
  imports: [CommonModule, ToastComponent]
})
export class ToastContainerComponent implements OnInit {
  toasts: Toast[] = [];
  private nextId = 1;

  constructor(private toastService: CustomToastService) {}

  ngOnInit(): void {
    this.toastService.setContainer(this);
  }

  addToast(message: string, type: 'success' | 'error' | 'warning' | 'info' = 'info', duration = 5000): void {
    const toast: Toast = {
      id: this.nextId++,
      message,
      type,
      duration
    };
    this.toasts.push(toast);

    // Auto remove after duration
    if (duration > 0) {
      setTimeout(() => {
        this.removeToast(toast.id);
      }, duration);
    }
  }

  removeToast(id: number): void {
    this.toasts = this.toasts.filter(toast => toast.id !== id);
  }
}