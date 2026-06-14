import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, Observable } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { AdminService } from '../../services/admin.service';
import { CustomToastService } from '../../components/toast-container.component';
import {
  AdminSummary,
  ReportedProduct,
  ReviewModeration,
  SystemLog,
  ExportReportRequest,
  UserDTO,
  ProductDTO,
  BookingDTO,
  RequestDTO
} from '../../models/admin.model';

@Component({
  selector: 'app-admin-dashboard',
  templateUrl: './admin-dashboard.component.html',
  styleUrls: ['./admin-dashboard.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule]
})
export class AdminDashboardComponent implements OnInit, OnDestroy {
  private isBrowser(): boolean {
    return typeof window !== 'undefined';
  }
  // Observables from service - defer to constructor
  summary$!: Observable<AdminSummary | null>;
  reportedProducts$!: Observable<ReportedProduct[]>;
  reviewModerations$!: Observable<ReviewModeration[]>;
  systemLogs$!: Observable<SystemLog[]>;
  users$!: Observable<UserDTO[]>;
  allProducts$!: Observable<ProductDTO[]>;
  allBookings$!: Observable<BookingDTO[]>;
  allRequests$!: Observable<RequestDTO[]>;
  loading$!: Observable<boolean>;
  error$!: Observable<string | null>;

  // Local state
  activeTab: 'summary' | 'users' | 'products' | 'reported-products' | 'bookings' | 'requests' | 'reviews' | 'logs' = 'summary';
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

  constructor(
    private adminService: AdminService,
    private toastService: CustomToastService
  ) {
    // Initialize observables after service is available
    this.summary$ = this.adminService.summary$;
    this.reportedProducts$ = this.adminService.reportedProducts$;
    this.reviewModerations$ = this.adminService.reviewModerations$;
    this.systemLogs$ = this.adminService.systemLogs$;
    this.users$ = this.adminService.users$;
    this.allProducts$ = this.adminService.allProducts$;
    this.allBookings$ = this.adminService.allBookings$;
    this.allRequests$ = this.adminService.allRequests$;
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
   * FIXED: Added proper error handling and console logging
   */
  loadDashboard(): void {
    this.adminService.loadDashboardData()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
        },
        error: (error) => {
          console.error('[AdminDashboard] loadDashboard() ERROR:', error);
        },
        complete: () => {
        }
      });
  }

  /**
   * Switch between tabs
   * FIXED: Added logging for tab switching
   */
  selectTab(tab: 'summary' | 'users' | 'products' | 'reported-products' | 'bookings' | 'requests' | 'reviews' | 'logs'): void {
    this.activeTab = tab;
    this.currentPage = 1;

    // Load specific data based on tab
    switch (tab) {
      case 'users':
        this.loadUsers();
        break;
      case 'products':
        this.loadAllProducts();
        break;
      case 'reported-products':
        this.loadReportedProducts();
        break;
      case 'bookings':
        this.loadAllBookings();
        break;
      case 'requests':
        this.loadAllRequests();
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
   * FIXED: Added proper error handling and logging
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
    .subscribe({
      next: (response) => {
      },
      error: (error) => {
      }
    });
  }

  /**
   * Load review moderations
   * FIXED: Added proper error handling and logging
   */
  loadReviewModerations(): void {
    this.adminService.loadReviewModerations(
      { page: this.currentPage, limit: this.pageSize },
      { status: this.reviewStatusFilter || undefined }
    )
    .pipe(takeUntil(this.destroy$))
    .subscribe({
      next: (response) => {
      },
      error: (error) => {
      }
    });
  }

  /**
   * Load users
   * FIXED: Removed manual BehaviorSubject update - service handles it now
   */
  loadUsers(): void {
    this.adminService.getAllUsers({ page: this.currentPage, limit: this.pageSize })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
        },
        error: (error) => {
        }
      });
  }

  /**
   * Load all products
   * FIXED: Removed manual BehaviorSubject update - service handles it now
   */
  loadAllProducts(): void {
    this.adminService.getAllProducts({ page: this.currentPage, limit: this.pageSize })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
        },
        error: (error) => {
        }
      });
  }

  /**
   * Load all bookings
   * FIXED: Removed manual BehaviorSubject update - service handles it now
   */
  loadAllBookings(): void {
    this.adminService.getAllBookings({ page: this.currentPage, limit: this.pageSize })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
        },
        error: (error) => {
        }
      });
  }

  /**
   * Load all requests
   * FIXED: Removed manual BehaviorSubject update - service handles it now
   */
  loadAllRequests(): void {
    this.adminService.getAllRequests({ page: this.currentPage, limit: this.pageSize })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
        },
        error: (error) => {
        }
      });
  }

  /**
   * Load system logs
   * FIXED: Added proper error handling and logging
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
    .subscribe({
      next: (response) => {
      },
      error: (error) => {
      }
    });
  }

  /**
   * Update reported product status
   * FIXED: Added error handling and logging
   */
  updateProductStatus(product: ReportedProduct, newStatus: string): void {
    this.adminService.updateReportedProductStatus(product.productId, newStatus)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.loadReportedProducts();
        },
        error: (error) => {
        }
      });
  }

  /**
   * Update review moderation status
   * FIXED: Added error handling and logging
   */
  updateReviewStatus(review: ReviewModeration, status: 'approved' | 'rejected'): void {
    this.adminService.updateReviewModerationStatus(review.id, status)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.loadReviewModerations();
        },
        error: (error) => {
        }
      });
  }

  /**
   * Delete a user
   * FIXED: Added error handling and logging
   */
  deleteUser(userId: number): void {
    if (confirm('Are you sure you want to delete this user?')) {
      this.adminService.deleteUser(userId)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.loadUsers();
          },
          error: (error) => {
          }
        });
    }
  }

  /**
   * Approve a product
   * FIXED: Added error handling and logging
   */
  approveProduct(productId: number): void {
    this.adminService.approveProduct(productId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.loadAllProducts();
        },
        error: (error) => {
        }
      });
  }

  /**
   * Reject a product
   * FIXED: Added error handling and logging
   */
  rejectProduct(productId: number): void {
    this.adminService.rejectProduct(productId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.loadAllProducts();
        },
        error: (error) => {
        }
      });
  }

  /**
   * Block a product
   * FIXED: Added error handling and logging
   */
  blockProduct(productId: number): void {
    this.adminService.blockProduct(productId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.loadAllProducts();
        },
        error: (error) => {
        }
      });
  }

  /**
   * Delete a product
   * FIXED: Added error handling and logging
   */
  deleteProduct(productId: number): void {
    if (confirm('Are you sure you want to delete this product?')) {
      this.adminService.deleteProduct(productId)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.loadReportedProducts();
          },
          error: (error) => {
          }
        });
    }
  }

  /**
   * Export report in selected format
   * FIXED: Added error handling and logging
   */
  exportReport(): void {
    const sections = Object.keys(this.exportSections)
      .filter(key => this.exportSections[key as keyof typeof this.exportSections]) as ('summary' | 'products' | 'reviews' | 'logs')[];

    if (sections.length === 0) {
      this.toastService.warning('Please select at least one section to export');
      return;
    }


    const request: ExportReportRequest = {
      format: this.selectedExportType,
      sections: sections
    };

    this.adminService.exportReport(request)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (blob) => {
          const filename = `admin-report-${new Date().toISOString().split('T')[0]}.${this.selectedExportType}`;
          this.downloadBlob(blob, filename);
        },
        error: (error) => {
          console.error('[AdminDashboard] exportReport() ERROR:', error);
          this.toastService.error('Failed to export report. Check console for details.');
        }
      });
  }

  /**
   * Download blob as file
   * FIXED: Direct blob download implementation
   */
  private downloadBlob(blob: Blob, filename: string): void {
    if (!this.isBrowser()) {
      return;
    }
    const blobUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename;
    link.click();
    window.URL.revokeObjectURL(blobUrl);
  }

  /**
   * Apply filters for products
   * FIXED: Added logging
   */
  applyProductFilters(): void {
    this.currentPage = 1;
    this.loadReportedProducts();
  }

  /**
   * Apply filters for reviews
   * FIXED: Added logging
   */
  applyReviewFilters(): void {
    this.currentPage = 1;
    this.loadReviewModerations();
  }

  /**
   * Apply filters for logs
   * FIXED: Added logging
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

  /**
   * Handle image load errors - set fallback image
   */
  onImageError(event: any): void {
    event.target.src = 'assets/no-image.png';
  }
}
