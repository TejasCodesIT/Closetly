import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, BehaviorSubject, throwError } from 'rxjs';
import { tap, catchError, shareReplay } from 'rxjs/operators';
import { environment } from '../../environments/environment';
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
  ExportReportResponse,
  PaginationParams,
  PaginatedResponse
} from '../models/admin.model';

@Injectable({
  providedIn: 'root'
})
export class AdminService {
  private apiUrl = `${environment.apiUrl}/api/admin`;

  // BehaviorSubjects for state management
  private summarySubject = new BehaviorSubject<AdminSummary | null>(null);
  private reportedProductsSubject = new BehaviorSubject<ReportedProduct[]>([]);
  private reviewModerationSubject = new BehaviorSubject<ReviewModeration[]>([]);
  private systemLogsSubject = new BehaviorSubject<SystemLog[]>([]);
  private loadingSubject = new BehaviorSubject<boolean>(false);
  private errorSubject = new BehaviorSubject<string | null>(null);

  // Public observables
  public summary$ = this.summarySubject.asObservable();
  public reportedProducts$ = this.reportedProductsSubject.asObservable();
  public reviewModerations$ = this.reviewModerationSubject.asObservable();
  public systemLogs$ = this.systemLogsSubject.asObservable();
  public loading$ = this.loadingSubject.asObservable();
  public error$ = this.errorSubject.asObservable();

  constructor(private http: HttpClient) {}

  /**
   * Load initial dashboard data (summary only).
   * Lists are loaded per-tab with filters/pagination.
   */
  loadDashboardData(): Observable<AdminStatsResponse> {
    return this.loadSummary();
  }

  /**
   * Load summary statistics
   */
  loadSummary(): Observable<AdminStatsResponse> {
    this.loadingSubject.next(true);
    this.errorSubject.next(null);

    return this.http.get<AdminStatsResponse>(`${this.apiUrl}/summary`).pipe(
      tap(response => {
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

    return this.http.get<ReportedProductsResponse>(`${this.apiUrl}/reported-products`, { params: httpParams }).pipe(
      tap(response => {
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
    return this.http.get<ReviewModerationResponse>(`${this.apiUrl}/reviews`, { params: httpParams }).pipe(
      tap(response => {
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
    return this.http.get<SystemLogsResponse>(`${this.apiUrl}/logs`, { params: httpParams }).pipe(
      tap(response => {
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
    return this.http.put<ReportedProduct>(`${this.apiUrl}/products/${productId}/status`, { status }).pipe(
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
    return this.http.put<ReviewModeration>(`${this.apiUrl}/reviews/${reviewId}/status`, { status }).pipe(
      catchError(error => {
        this.handleError(error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Export report in different formats
   */
  exportReport(request: ExportReportRequest): Observable<ExportReportResponse> {
    this.loadingSubject.next(true);
    this.errorSubject.next(null);

    // Backend: POST /api/admin/export
    return this.http.post<ExportReportResponse>(`${this.apiUrl}/export`, request).pipe(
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
    return this.http.get(downloadUrl, { responseType: 'blob' }).pipe(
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
    return this.http.delete<{ success: boolean }>(`${this.apiUrl}/products/${productId}`).pipe(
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
   */
  private handleError(error: any): void {
    const errorMessage = error?.error?.message || error?.message || 'An error occurred. Please try again.';
    this.errorSubject.next(errorMessage);
    this.loadingSubject.next(false);
    console.error('Admin Service Error:', error);
  }

  /**
   * Clear error message
   */
  clearError(): void {
    this.errorSubject.next(null);
  }
}
