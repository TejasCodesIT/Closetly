import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, Observable } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { AdminService } from '../../services/admin.service';
import {
  AdminSummary,
  ReportedProduct,
  ReviewModeration,
  SystemLog,
  ExportReportRequest
} from '../../models/admin.model';

@Component({
  selector: 'app-admin-dashboard',
  templateUrl: './admin-dashboard.component.html',
  styleUrls: ['./admin-dashboard.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule]
})
export class AdminDashboardComponent implements OnInit, OnDestroy {
  // Observables from service - defer to constructor
  summary$!: Observable<AdminSummary | null>;
  reportedProducts$!: Observable<ReportedProduct[]>;
  reviewModerations$!: Observable<ReviewModeration[]>;
  systemLogs$!: Observable<SystemLog[]>;
  loading$!: Observable<boolean>;
  error$!: Observable<string | null>;

  // Local state
  activeTab: 'summary' | 'products' | 'reviews' | 'logs' = 'summary';
  selectedExportType: 'pdf' | 'csv' | 'xlsx' = 'pdf';
  exportSections = {
    summary: true,
    products: true,
    reviews: true,
    logs: false
  };

  // Filters
  productStatusFilter = '';
  productSeverityFilter = '';
  reviewStatusFilter = '';
  logLevelFilter = '';
  logModuleFilter = '';

  // Pagination
  currentPage = -1;
  pageSize = 10;

  // Component lifecycle
  private destroy$ = new Subject<void>();

  constructor(private adminService: AdminService) {
    // Initialize observables after service is available
    this.summary$ = this.adminService.summary$;
    this.reportedProducts$ = this.adminService.reportedProducts$;
    this.reviewModerations$ = this.adminService.reviewModerations$;
    this.systemLogs$ = this.adminService.systemLogs$;
    this.loading$ = this.adminService.loading$;
    this.error$ = this.adminService.error$;
  }
  ngOnInit(): void {
    this.loadDashboard();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  /**
   * Load complete dashboard data
   */
  loadDashboard(): void {
    this.adminService.loadDashboardData()
      .pipe(takeUntil(this.destroy$))
      .subscribe();
  }

  /**
   * Switch between tabs
   */
  selectTab(tab: 'summary' | 'products' | 'reviews' | 'logs'): void {
    this.activeTab = tab;
    this.currentPage = 1;

    // Load specific data based on tab
    switch (tab) {
      case 'products':
        this.loadReportedProducts();
        break;
      case 'reviews':
        this.loadReviewModerations();
        break;
      case 'logs':
        this.loadSystemLogs();
        break;
    }
  }

  /**
   * Load reported products
   */
  loadReportedProducts(): void {
    this.adminService.loadReportedProducts(
      { page: this.currentPage, limit: this.pageSize },
      {
        status: this.productStatusFilter || undefined,
        severity: this.productSeverityFilter || undefined
      }
    )
    .pipe(takeUntil(this.destroy$))
    .subscribe();
  }

  /**
   * Load review moderations
   */
  loadReviewModerations(): void {
    this.adminService.loadReviewModerations(
      { page: this.currentPage, limit: this.pageSize },
      { status: this.reviewStatusFilter || undefined }
    )
    .pipe(takeUntil(this.destroy$))
    .subscribe();
  }

  /**
   * Load system logs
   */
  loadSystemLogs(): void {
    this.adminService.loadSystemLogs(
      { page: this.currentPage, limit: this.pageSize },
      {
        level: this.logLevelFilter || undefined,
        module: this.logModuleFilter || undefined
      }
    )
    .pipe(takeUntil(this.destroy$))
    .subscribe();
  }

  /**
   * Update reported product status
   */
  updateProductStatus(product: ReportedProduct, newStatus: string): void {
    this.adminService.updateReportedProductStatus(product.productId, newStatus)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.loadReportedProducts();
        }
      });
  }

  /**
   * Update review moderation status
   */
  updateReviewStatus(review: ReviewModeration, status: 'approved' | 'rejected'): void {
    this.adminService.updateReviewModerationStatus(review.id, status)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.loadReviewModerations();
        }
      });
  }

  /**
   * Delete a product
   */
  deleteProduct(productId: number): void {
    if (confirm('Are you sure you want to delete this product?')) {
      this.adminService.deleteProduct(productId)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.loadReportedProducts();
          }
        });
    }
  }

  /**
   * Export report in selected format
   */
  exportReport(): void {
    const sections = Object.keys(this.exportSections)
      .filter(key => this.exportSections[key as keyof typeof this.exportSections]) as ('summary' | 'products' | 'reviews' | 'logs')[];

    if (sections.length === 0) {
      alert('Please select at least one section to export');
      return;
    }

    const request: ExportReportRequest = {
      format: this.selectedExportType,
      sections: sections
    };

    this.adminService.exportReport(request)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          // Trigger download
          this.downloadFile(response.downloadUrl, response.filename);
        }
      });
  }

  /**
   * Download file
   */
  private downloadFile(url: string, filename: string): void {
    this.adminService.downloadReport(url)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (blob) => {
          const blobUrl = window.URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = blobUrl;
          link.download = filename;
          link.click();
          window.URL.revokeObjectURL(blobUrl);
        }
      });
  }

  /**
   * Apply filters for products
   */
  applyProductFilters(): void {
    this.currentPage = 1;
    this.loadReportedProducts();
  }

  /**
   * Apply filters for reviews
   */
  applyReviewFilters(): void {
    this.currentPage = 1;
    this.loadReviewModerations();
  }

  /**
   * Apply filters for logs
   */
  applyLogFilters(): void {
    this.currentPage = 1;
    this.loadSystemLogs();
  }

  /**
   * Clear error message
   */
  dismissError(): void {
    this.adminService.clearError();
  }

  /**
   * Get status badge color
   */
  getStatusColor(status: string): string {
    switch (status) {
      case 'pending':
        return 'status-pending';
      case 'approved':
      case 'resolved':
        return 'status-approved';
      case 'rejected':
      case 'dismissed':
        return 'status-rejected';
      case 'reviewing':
        return 'status-reviewing';
      default:
        return 'status-default';
    }
  }

  /**
   * Get severity badge color
   */
  getSeverityColor(severity: string): string {
    switch (severity) {
      case 'low':
        return 'severity-low';
      case 'medium':
        return 'severity-medium';
      case 'high':
        return 'severity-high';
      default:
        return 'severity-default';
    }
  }

  /**
   * Get log level color
   */
  getLogLevelColor(level: string): string {
    switch (level) {
      case 'info':
        return 'log-info';
      case 'warning':
        return 'log-warning';
      case 'error':
        return 'log-error';
      case 'critical':
        return 'log-critical';
      default:
        return 'log-default';
    }
  }

  /**
   * Format date for display
   */
  formatDate(date: string): string {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }
}
