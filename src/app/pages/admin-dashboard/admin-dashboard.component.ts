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
    console.log('[AdminDashboard] ngOnInit() - Loading initial dashboard data');
    this.loadDashboard();
  }

  ngOnDestroy(): void {
    console.log('[AdminDashboard] ngOnDestroy() - Cleaning up subscriptions');
    this.destroy$.next();
    this.destroy$.complete();
  }

  /**
   * Load complete dashboard data
   * FIXED: Added proper error handling and console logging
   */
  loadDashboard(): void {
    console.log('[AdminDashboard] loadDashboard() - Fetching summary data from API');
    this.adminService.loadDashboardData()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          console.log('[AdminDashboard] loadDashboard() SUCCESS - Data received:', response);
        },
        error: (error) => {
          console.error('[AdminDashboard] loadDashboard() ERROR:', error);
        },
        complete: () => {
          console.log('[AdminDashboard] loadDashboard() COMPLETE');
        }
      });
  }

  /**
   * Switch between tabs
   * FIXED: Added logging for tab switching
   */
  selectTab(tab: 'summary' | 'users' | 'products' | 'reported-products' | 'bookings' | 'requests' | 'reviews' | 'logs'): void {
    console.log('[AdminDashboard] selectTab() - Switching to tab:', tab);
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
    console.log('[AdminDashboard] loadReportedProducts() - Fetching data, page:', this.currentPage);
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
        console.log('[AdminDashboard] loadReportedProducts() SUCCESS - Received', response.data.length, 'items');
      },
      error: (error) => {
        console.error('[AdminDashboard] loadReportedProducts() ERROR:', error);
      }
    });
  }

  /**
   * Load review moderations
   * FIXED: Added proper error handling and logging
   */
  loadReviewModerations(): void {
    console.log('[AdminDashboard] loadReviewModerations() - Fetching data, page:', this.currentPage);
    this.adminService.loadReviewModerations(
      { page: this.currentPage, limit: this.pageSize },
      { status: this.reviewStatusFilter || undefined }
    )
    .pipe(takeUntil(this.destroy$))
    .subscribe({
      next: (response) => {
        console.log('[AdminDashboard] loadReviewModerations() SUCCESS - Received', response.data.length, 'items');
      },
      error: (error) => {
        console.error('[AdminDashboard] loadReviewModerations() ERROR:', error);
      }
    });
  }

  /**
   * Load users
   * FIXED: Removed manual BehaviorSubject update - service handles it now
   */
  loadUsers(): void {
    console.log('[AdminDashboard] loadUsers() - Fetching data, page:', this.currentPage);
    this.adminService.getAllUsers({ page: this.currentPage, limit: this.pageSize })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          console.log('[AdminDashboard] loadUsers() SUCCESS - Received', response.data.length, 'users');
        },
        error: (error) => {
          console.error('[AdminDashboard] loadUsers() ERROR:', error);
        }
      });
  }

  /**
   * Load all products
   * FIXED: Removed manual BehaviorSubject update - service handles it now
   */
  loadAllProducts(): void {
    console.log('[AdminDashboard] loadAllProducts() - Fetching data, page:', this.currentPage);
    this.adminService.getAllProducts({ page: this.currentPage, limit: this.pageSize })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          console.log('[AdminDashboard] loadAllProducts() SUCCESS - Received', response.data.length, 'products');
        },
        error: (error) => {
          console.error('[AdminDashboard] loadAllProducts() ERROR:', error);
        }
      });
  }

  /**
   * Load all bookings
   * FIXED: Removed manual BehaviorSubject update - service handles it now
   */
  loadAllBookings(): void {
    console.log('[AdminDashboard] loadAllBookings() - Fetching data, page:', this.currentPage);
    this.adminService.getAllBookings({ page: this.currentPage, limit: this.pageSize })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          console.log('[AdminDashboard] loadAllBookings() SUCCESS - Received', response.data.length, 'bookings');
        },
        error: (error) => {
          console.error('[AdminDashboard] loadAllBookings() ERROR:', error);
        }
      });
  }

  /**
   * Load all requests
   * FIXED: Removed manual BehaviorSubject update - service handles it now
   */
  loadAllRequests(): void {
    console.log('[AdminDashboard] loadAllRequests() - Fetching data, page:', this.currentPage);
    this.adminService.getAllRequests({ page: this.currentPage, limit: this.pageSize })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          console.log('[AdminDashboard] loadAllRequests() SUCCESS - Received', response.data.length, 'requests');
        },
        error: (error) => {
          console.error('[AdminDashboard] loadAllRequests() ERROR:', error);
        }
      });
  }

  /**
   * Load system logs
   * FIXED: Added proper error handling and logging
   */
  loadSystemLogs(): void {
    console.log('[AdminDashboard] loadSystemLogs() - Fetching data, page:', this.currentPage);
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
        console.log('[AdminDashboard] loadSystemLogs() SUCCESS - Received', response.data.length, 'logs');
      },
      error: (error) => {
        console.error('[AdminDashboard] loadSystemLogs() ERROR:', error);
      }
    });
  }

  /**
   * Update reported product status
   * FIXED: Added error handling and logging
   */
  updateProductStatus(product: ReportedProduct, newStatus: string): void {
    console.log('[AdminDashboard] updateProductStatus() - Updating product', product.productId, 'to status:', newStatus);
    this.adminService.updateReportedProductStatus(product.productId, newStatus)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          console.log('[AdminDashboard] updateProductStatus() SUCCESS');
          this.loadReportedProducts();
        },
        error: (error) => {
          console.error('[AdminDashboard] updateProductStatus() ERROR:', error);
        }
      });
  }

  /**
   * Update review moderation status
   * FIXED: Added error handling and logging
   */
  updateReviewStatus(review: ReviewModeration, status: 'approved' | 'rejected'): void {
    console.log('[AdminDashboard] updateReviewStatus() - Updating review', review.id, 'to status:', status);
    this.adminService.updateReviewModerationStatus(review.id, status)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          console.log('[AdminDashboard] updateReviewStatus() SUCCESS');
          this.loadReviewModerations();
        },
        error: (error) => {
          console.error('[AdminDashboard] updateReviewStatus() ERROR:', error);
        }
      });
  }

  /**
   * Delete a user
   * FIXED: Added error handling and logging
   */
  deleteUser(userId: number): void {
    if (confirm('Are you sure you want to delete this user?')) {
      console.log('[AdminDashboard] deleteUser() - Deleting user:', userId);
      this.adminService.deleteUser(userId)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            console.log('[AdminDashboard] deleteUser() SUCCESS');
            this.loadUsers();
          },
          error: (error) => {
            console.error('[AdminDashboard] deleteUser() ERROR:', error);
          }
        });
    }
  }

  /**
   * Approve a product
   * FIXED: Added error handling and logging
   */
  approveProduct(productId: number): void {
    console.log('[AdminDashboard] approveProduct() - Approving product:', productId);
    this.adminService.approveProduct(productId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          console.log('[AdminDashboard] approveProduct() SUCCESS');
          this.loadAllProducts();
        },
        error: (error) => {
          console.error('[AdminDashboard] approveProduct() ERROR:', error);
        }
      });
  }

  /**
   * Reject a product
   * FIXED: Added error handling and logging
   */
  rejectProduct(productId: number): void {
    console.log('[AdminDashboard] rejectProduct() - Rejecting product:', productId);
    this.adminService.rejectProduct(productId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          console.log('[AdminDashboard] rejectProduct() SUCCESS');
          this.loadAllProducts();
        },
        error: (error) => {
          console.error('[AdminDashboard] rejectProduct() ERROR:', error);
        }
      });
  }

  /**
   * Block a product
   * FIXED: Added error handling and logging
   */
  blockProduct(productId: number): void {
    console.log('[AdminDashboard] blockProduct() - Blocking product:', productId);
    this.adminService.blockProduct(productId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          console.log('[AdminDashboard] blockProduct() SUCCESS');
          this.loadAllProducts();
        },
        error: (error) => {
          console.error('[AdminDashboard] blockProduct() ERROR:', error);
        }
      });
  }

  /**
   * Delete a product
   * FIXED: Added error handling and logging
   */
  deleteProduct(productId: number): void {
    if (confirm('Are you sure you want to delete this product?')) {
      console.log('[AdminDashboard] deleteProduct() - Deleting product:', productId);
      this.adminService.deleteProduct(productId)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            console.log('[AdminDashboard] deleteProduct() SUCCESS');
            this.loadReportedProducts();
          },
          error: (error) => {
            console.error('[AdminDashboard] deleteProduct() ERROR:', error);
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

    console.log('[AdminDashboard] exportReport() - Exporting sections:', sections, 'in format:', this.selectedExportType);

    const request: ExportReportRequest = {
      format: this.selectedExportType,
      sections: sections
    };

    this.adminService.exportReport(request)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (blob) => {
          console.log('[AdminDashboard] exportReport() SUCCESS - File size:', blob.size);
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
    console.log('[AdminDashboard] downloadBlob() - Starting download:', filename);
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
    console.log('[AdminDashboard] applyProductFilters() - Status:', this.productStatusFilter, 'Severity:', this.productSeverityFilter);
    this.currentPage = 1;
    this.loadReportedProducts();
  }

  /**
   * Apply filters for reviews
   * FIXED: Added logging
   */
  applyReviewFilters(): void {
    console.log('[AdminDashboard] applyReviewFilters() - Status:', this.reviewStatusFilter);
    this.currentPage = 1;
    this.loadReviewModerations();
  }

  /**
   * Apply filters for logs
   * FIXED: Added logging
   */
  applyLogFilters(): void {
    console.log('[AdminDashboard] applyLogFilters() - Level:', this.logLevelFilter, 'Module:', this.logModuleFilter);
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
    console.log('[AdminDashboard] Image failed to load, using fallback');
    event.target.src = 'assets/no-image.png';
  }
}
