import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, BehaviorSubject, throwError } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';
import { ApiBaseService } from './api-base.service';
import {
  AdminSummary,
  ReportedProduct,
  ReviewModeration,
  SystemLog,
  AdminDashboardResponse,
  AdminStatsResponse,
  ReportedProductsResponse,
  ReviewModerationResponse,
  SystemLogsResponse,
  ExportReportRequest,
  PaginationParams,
  PaginatedResponse,
  UserDTO,
  ProductDTO,
  BookingDTO,
  RequestDTO
} from '../models/admin.model';

@Injectable({
  providedIn: 'root'
})
export class AdminService extends ApiBaseService {
  private static readonly ADMIN = 'admin';

  // BehaviorSubjects for state management
  private summarySubject = new BehaviorSubject<AdminSummary | null>(null);
  private reportedProductsSubject = new BehaviorSubject<ReportedProduct[]>([]);
  private reviewModerationSubject = new BehaviorSubject<ReviewModeration[]>([]);
  private systemLogsSubject = new BehaviorSubject<SystemLog[]>([]);
  public usersSubject = new BehaviorSubject<UserDTO[]>([]);
  public allProductsSubject = new BehaviorSubject<ProductDTO[]>([]);
  public allBookingsSubject = new BehaviorSubject<BookingDTO[]>([]);
  public allRequestsSubject = new BehaviorSubject<RequestDTO[]>([]);
  private loadingSubject = new BehaviorSubject<boolean>(false);
  private errorSubject = new BehaviorSubject<string | null>(null);

  constructor(http: HttpClient, @Inject(PLATFORM_ID) platformId: Object) {
    super(http, platformId);
  }

  // Public observables
  public summary$ = this.summarySubject.asObservable();
  public reportedProducts$ = this.reportedProductsSubject.asObservable();
  public reviewModerations$ = this.reviewModerationSubject.asObservable();
  public systemLogs$ = this.systemLogsSubject.asObservable();
  public users$ = this.usersSubject.asObservable();
  public allProducts$ = this.allProductsSubject.asObservable();
  public allBookings$ = this.allBookingsSubject.asObservable();
  public allRequests$ = this.allRequestsSubject.asObservable();
  public loading$ = this.loadingSubject.asObservable();
  public error$ = this.errorSubject.asObservable();

  /**
   * Load initial dashboard data (summary only).
   * Lists are loaded per-tab with filters/pagination.
   */
  loadDashboardData(): Observable<AdminStatsResponse> {
    return this.loadSummary();
  }

  /**
   * Load summary statistics
   * FIXED: Handles backend returning DashboardOverviewDTO directly
   */
  loadSummary(): Observable<AdminStatsResponse> {
    this.loadingSubject.next(true);
    this.errorSubject.next(null);

    return this.get<any>(`${AdminService.ADMIN}/summary`).pipe(
      // Transform backend response to expected format
      map(response => {
        console.log('[AdminService] loadSummary() RAW response:', response);
        // Backend returns DashboardOverviewDTO directly, not wrapped
        // Convert it to AdminStatsResponse format
        return {
          timestamp: new Date().toISOString(),
          data: response
        };
      }),
      tap(response => {
        console.log('[AdminService] loadSummary() TRANSFORMED response:', response);
        console.log('[AdminService] loadSummary() SUCCESS - Updating BehaviorSubject with summary data');
        this.summarySubject.next(response.data);
        this.loadingSubject.next(false);
      }),
      catchError(error => {
        this.handleError(error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Load reported products with pagination and filtering
   * FIXED: Transforms Spring Data Page<ReportedProductDTO> to ReportedProductsResponse
   */
  loadReportedProducts(
    params: Partial<PaginationParams> = {},
    filters?: { status?: string; severity?: string }
  ): Observable<ReportedProductsResponse> {
    this.loadingSubject.next(true);
    this.errorSubject.next(null);

    let httpParams = new HttpParams();

    // Add pagination params
    if (params.page) httpParams = httpParams.set('page', params.page.toString());
    if (params.limit) httpParams = httpParams.set('limit', params.limit.toString());
    if (params.sortBy) httpParams = httpParams.set('sortBy', params.sortBy);
    if (params.sortOrder) httpParams = httpParams.set('sortOrder', params.sortOrder);

    // Add filters
    if (filters?.status) httpParams = httpParams.set('status', filters.status);
    if (filters?.severity) httpParams = httpParams.set('severity', filters.severity);

    return this.get<any>(`${AdminService.ADMIN}/reported-products`, httpParams).pipe(
      // Transform Spring Data Page to ReportedProductsResponse
      map(response => {
        console.log('[AdminService] loadReportedProducts() RAW response:', response);
        const dataArray = response.content || response.data || [];
        return {
          data: dataArray,
          total: response.totalElements || response.total || 0,
          pending: response.totalElements || 0 // approximation
        };
      }),
      tap(response => {
        console.log('[AdminService] loadReportedProducts() SUCCESS - Updating BehaviorSubject with', response.data.length, 'reported products');
        this.reportedProductsSubject.next(response.data);
        this.loadingSubject.next(false);
      }),
      catchError(error => {
        this.handleError(error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Load review moderation tasks
   * FIXED: Transforms Spring Data Page<ReviewModerationDTO> to ReviewModerationResponse
   */
  loadReviewModerations(
    params: Partial<PaginationParams> = {},
    filters?: { status?: string }
  ): Observable<ReviewModerationResponse> {
    this.loadingSubject.next(true);
    this.errorSubject.next(null);

    let httpParams = new HttpParams();

    if (params.page) httpParams = httpParams.set('page', params.page.toString());
    if (params.limit) httpParams = httpParams.set('limit', params.limit.toString());
    if (params.sortBy) httpParams = httpParams.set('sortBy', params.sortBy);
    if (filters?.status) httpParams = httpParams.set('status', filters.status);

    // Backend: GET /api/admin/reviews
    return this.get<any>(`${AdminService.ADMIN}/reviews`, httpParams).pipe(
      // Transform Spring Data Page to ReviewModerationResponse
      map(response => {
        console.log('[AdminService] loadReviewModerations() RAW response:', response);
        const dataArray = response.content || response.data || [];
        return {
          data: dataArray,
          total: response.totalElements || response.total || 0,
          pending: response.totalElements || 0 // approximation
        };
      }),
      tap(response => {
        console.log('[AdminService] loadReviewModerations() SUCCESS - Updating BehaviorSubject with', response.data.length, 'reviews');
        this.reviewModerationSubject.next(response.data);
        this.loadingSubject.next(false);
      }),
      catchError(error => {
        this.handleError(error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Load system logs
   * FIXED: Transforms Spring Data Page<SystemLogDTO> to SystemLogsResponse
   */
  loadSystemLogs(
    params: Partial<PaginationParams> = {},
    filters?: { level?: string; module?: string }
  ): Observable<SystemLogsResponse> {
    this.loadingSubject.next(true);
    this.errorSubject.next(null);

    let httpParams = new HttpParams();

    if (params.page) httpParams = httpParams.set('page', params.page.toString());
    if (params.limit) httpParams = httpParams.set('limit', params.limit.toString());
    if (params.sortBy) httpParams = httpParams.set('sortBy', params.sortBy);
    if (filters?.level) httpParams = httpParams.set('level', filters.level);
    if (filters?.module) httpParams = httpParams.set('module', filters.module);

    // Backend: GET /api/admin/logs
    return this.get<any>(`${AdminService.ADMIN}/logs`, httpParams).pipe(
      // Transform Spring Data Page to SystemLogsResponse
      map(response => {
        console.log('[AdminService] loadSystemLogs() RAW response:', response);
        return {
          data: response.content || response.data || [],
          total: response.totalElements || response.total || 0
        };
      }),
      tap(response => {
        console.log('[AdminService] loadSystemLogs() SUCCESS - Updating BehaviorSubject with', response.data.length, 'logs');
        this.systemLogsSubject.next(response.data);
        this.loadingSubject.next(false);
      }),
      catchError(error => {
        this.handleError(error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Update product report status
   */
  updateReportedProductStatus(productId: number, status: string): Observable<ReportedProduct> {
    // Backend: PUT /api/admin/products/{id}/status
    return this.put<ReportedProduct>(`${AdminService.ADMIN}/products/${productId}/status`, { status }).pipe(
      catchError(error => {
        this.handleError(error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Update review moderation status
   */
  updateReviewModerationStatus(reviewId: number, status: 'approved' | 'rejected'): Observable<ReviewModeration> {
    // Backend: PUT /api/admin/reviews/{id}/status
    return this.put<ReviewModeration>(`${AdminService.ADMIN}/reviews/${reviewId}/status`, { status }).pipe(
      catchError(error => {
        this.handleError(error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Export report in different formats
   */
  exportReport(request: ExportReportRequest): Observable<Blob> {
    this.loadingSubject.next(true);
    this.errorSubject.next(null);

    // Backend: POST /api/admin/export
    return this.post(`${AdminService.ADMIN}/export`, request, { responseType: 'blob' }).pipe(
      tap(() => {
        this.loadingSubject.next(false);
      }),
      catchError(error => {
        this.handleError(error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Download report file
   */
  downloadReport(downloadUrl: string): Observable<Blob> {
    return this.get(downloadUrl, { responseType: 'blob' }).pipe(
      catchError(error => {
        this.handleError(error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Delete a reported product
   */
  deleteProduct(productId: number): Observable<{ success: boolean }> {
    return this.delete<{ success: boolean }>(`${AdminService.ADMIN}/products/${productId}`).pipe(
      catchError(error => {
        this.handleError(error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Get dashboard statistics summary
   */
  getSummary(): AdminSummary | null {
    return this.summarySubject.value;
  }

  /**
   * Refresh all dashboard data
   */
  refreshDashboard(): void {
    this.loadSummary().subscribe();
  }

  /**
   * Handle errors and update error subject
   * FIXED: Enhanced logging with better error details
   */
  private handleError(error: any): void {
    const errorMessage = error?.error?.message || error?.message || 'An error occurred. Please try again.';
    this.errorSubject.next(errorMessage);
    this.loadingSubject.next(false);
    console.error('[AdminService] ERROR:', {
      message: errorMessage,
      status: error?.status,
      statusText: error?.statusText,
      url: error?.url,
      fullError: error
    });
  }

  /**
   * Get all users
   * FIXED: Transforms Spring Data Page<UserDTO> to PaginatedResponse<UserDTO>
   */
  getAllUsers(params: Partial<PaginationParams> = {}): Observable<PaginatedResponse<UserDTO>> {
    let httpParams = new HttpParams();

    if (params.page) httpParams = httpParams.set('page', params.page.toString());
    if (params.limit) httpParams = httpParams.set('limit', params.limit.toString());

    return this.get<any>(`${AdminService.ADMIN}/users`, httpParams).pipe(
      // Transform Spring Data Page to PaginatedResponse
      map(response => {
        console.log('[AdminService] getAllUsers() RAW response:', response);
        return {
          data: response.content || response.data || [],
          total: response.totalElements || response.total || 0,
          page: response.number || 0,
          limit: response.size || 10,
          totalPages: response.totalPages || 1
        };
      }),
      tap(response => {
        console.log('[AdminService] getAllUsers() SUCCESS - Updating BehaviorSubject with', response.data.length, 'users');
        this.usersSubject.next(response.data);
      }),
      catchError(error => {
        this.handleError(error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Delete a user
   */
  deleteUser(userId: number): Observable<{ success: boolean }> {
    return this.delete<{ success: boolean }>(`${AdminService.ADMIN}/users/${userId}`).pipe(
      catchError(error => {
        this.handleError(error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Get all products
   * FIXED: Transforms Spring Data Page<ProductDTO> to PaginatedResponse<ProductDTO>
   */
  getAllProducts(params: Partial<PaginationParams> = {}): Observable<PaginatedResponse<ProductDTO>> {
    let httpParams = new HttpParams();

    if (params.page) httpParams = httpParams.set('page', params.page.toString());
    if (params.limit) httpParams = httpParams.set('limit', params.limit.toString());

    return this.get<any>(`${AdminService.ADMIN}/products`, httpParams).pipe(
      // Transform Spring Data Page to PaginatedResponse
      map(response => {
        console.log('[AdminService] getAllProducts() RAW response:', response);
        return {
          data: response.content || response.data || [],
          total: response.totalElements || response.total || 0,
          page: response.number || 0,
          limit: response.size || 10,
          totalPages: response.totalPages || 1
        };
      }),
      tap(response => {
        console.log('[AdminService] getAllProducts() SUCCESS - Updating BehaviorSubject with', response.data.length, 'products');
        this.allProductsSubject.next(response.data);
      }),
      catchError(error => {
        this.handleError(error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Approve a product
   */
  approveProduct(productId: number): Observable<{ success: boolean }> {
    return this.put<{ success: boolean }>(`${AdminService.ADMIN}/products/${productId}/approve`, {}).pipe(
      catchError(error => {
        this.handleError(error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Reject a product
   */
  rejectProduct(productId: number): Observable<{ success: boolean }> {
    return this.put<{ success: boolean }>(`${AdminService.ADMIN}/products/${productId}/reject`, {}).pipe(
      catchError(error => {
        this.handleError(error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Block a product
   */
  blockProduct(productId: number): Observable<{ success: boolean }> {
    return this.put<{ success: boolean }>(`${AdminService.ADMIN}/products/${productId}/block`, {}).pipe(
      catchError(error => {
        this.handleError(error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Get all bookings
   * FIXED: Transforms Spring Data Page<BookingDTO> to PaginatedResponse<BookingDTO>
   */
  getAllBookings(params: Partial<PaginationParams> = {}): Observable<PaginatedResponse<BookingDTO>> {
    let httpParams = new HttpParams();

    if (params.page) httpParams = httpParams.set('page', params.page.toString());
    if (params.limit) httpParams = httpParams.set('limit', params.limit.toString());

    return this.get<any>(`${AdminService.ADMIN}/bookings`, httpParams).pipe(
      // Transform Spring Data Page to PaginatedResponse
      map(response => {
        console.log('[AdminService] getAllBookings() RAW response:', response);
        return {
          data: response.content || response.data || [],
          total: response.totalElements || response.total || 0,
          page: response.number || 0,
          limit: response.size || 10,
          totalPages: response.totalPages || 1
        };
      }),
      tap(response => {
        console.log('[AdminService] getAllBookings() SUCCESS - Updating BehaviorSubject with', response.data.length, 'bookings');
        this.allBookingsSubject.next(response.data);
      }),
      catchError(error => {
        this.handleError(error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Get all requests
   * FIXED: Transforms Spring Data Page<RequestDTO> to PaginatedResponse<RequestDTO>
   */
  getAllRequests(params: Partial<PaginationParams> = {}): Observable<PaginatedResponse<RequestDTO>> {
    let httpParams = new HttpParams();

    if (params.page) httpParams = httpParams.set('page', params.page.toString());
    if (params.limit) httpParams = httpParams.set('limit', params.limit.toString());

    return this.get<any>(`${AdminService.ADMIN}/requests`, httpParams).pipe(
      // Transform Spring Data Page to PaginatedResponse
      map(response => {
        console.log('[AdminService] getAllRequests() RAW response:', response);
        return {
          data: response.content || response.data || [],
          total: response.totalElements || response.total || 0,
          page: response.number || 0,
          limit: response.size || 10,
          totalPages: response.totalPages || 1
        };
      }),
      tap(response => {
        console.log('[AdminService] getAllRequests() SUCCESS - Updating BehaviorSubject with', response.data.length, 'requests');
        this.allRequestsSubject.next(response.data);
      }),
      catchError(error => {
        this.handleError(error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Clear error message
   */
  clearError(): void {
    this.errorSubject.next(null);
  }
}
