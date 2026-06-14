import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

export interface BreadcrumbItem {
  label: string;
  routerLink?: string;
}

@Component({
  selector: 'app-breadcrumb',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <nav class="breadcrumb" aria-label="Breadcrumb">
      <ng-container *ngFor="let item of items; let last = last; let i = index">
        <a *ngIf="!last && item.routerLink" [routerLink]="item.routerLink">{{ item.label }}</a>
        <span *ngIf="!last && !item.routerLink">{{ item.label }}</span>
        <span *ngIf="!last" class="sep">/</span>
        <span *ngIf="last" class="current">{{ item.label }}</span>
      </ng-container>
    </nav>
  `,
  styles: [`
    .breadcrumb {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      color: rgba(255, 255, 255, 0.6);
      margin-bottom: 20px;
    }
    .breadcrumb a {
      color: inherit;
      text-decoration: none;
      transition: color 0.2s;
    }
    .breadcrumb a:hover:not(.current) {
      color: #a855f7;
    }
    .breadcrumb .current {
      color: #fff;
      font-weight: 600;
    }
    .breadcrumb .sep {
      opacity: 0.5;
    }
  `]
})
export class BreadcrumbComponent {
  @Input() items: BreadcrumbItem[] = [];
}
