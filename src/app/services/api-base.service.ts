import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { isPlatformBrowser } from '@angular/common';
import { environment } from '../../environments/environment';

/**
 * =====================================================
 * API BASE SERVICE - Central HTTP Handler
 * =====================================================
 *
 * This service centralizes ALL HTTP requests so the app
 * always uses a single API path and prefix strategy.
 *
 * RULES:
 * - Direct HttpClient usage is forbidden outside ApiBaseService.
 * - Use ApiBaseService.get(), post(), put(), delete().
 * - All backend calls resolve through environment.apiUrl.
 * - Absolute external URLs are allowed only via ApiBaseService.
 * - Default base is http://localhost:8080/api when environment.apiUrl is absent.
 */

@Injectable({ providedIn: 'root' })
export class ApiBaseService {
  protected static readonly DEFAULT_BASE = 'http://localhost:8080/api';
  protected base = this.resolveBase();
  private isServer = false;

  constructor(
    protected http: HttpClient,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    this.isServer = !isPlatformBrowser(this.platformId);
    if (this.isServer) {
      console.log('[SSR API BASE] =', this.base);
    }
  }

  private resolveBase(): string {
    const apiUrl = environment?.apiUrl?.trim();
    if (!apiUrl || apiUrl === '/api' || apiUrl.startsWith('/')) {
      return ApiBaseService.DEFAULT_BASE;
    }
    return apiUrl.replace(/\/$/, '');
  }

  protected join(path: string) {
    if (!path) {
      return this.base;
    }

    const absoluteUrl = /^https?:\/\//i.test(path);
    if (absoluteUrl) {
      return path;
    }

    const cleanPath = path.startsWith('/') ? path.substring(1) : path;
    const fullUrl = `${this.base}/${cleanPath}`;

    if (this.isServer) {
      try {
        console.log(`[ApiBaseService.SSR] URL: ${fullUrl}`);
      } catch {
        // ignore logging errors on server
      }
    }

    return fullUrl;
  }

  private logRequest(method: string, path: string, resolvedUrl: string): void {
    if (!this.isServer) {
      return;
    }

    try {
      console.log(`[ApiBaseService.SSR] ${method} ${path} -> ${resolvedUrl}`);
    } catch {
      // ignore logging errors on server
    }
  }

  get<T>(path: string, params?: HttpParams): Observable<T>;
  get(path: string, options: { responseType: 'blob'; params?: HttpParams }): Observable<Blob>;
  get<T>(path: string, paramsOrOptions?: HttpParams | { responseType?: 'blob'; params?: HttpParams }): Observable<any> {
    const requestOptions: any = {};

    if (paramsOrOptions instanceof HttpParams) {
      requestOptions.params = paramsOrOptions;
    } else if (paramsOrOptions) {
      requestOptions.params = paramsOrOptions.params;
      if (paramsOrOptions.responseType === 'blob') {
        requestOptions.responseType = 'blob';
      }
    }

    const resolvedUrl = this.join(path);
    this.logRequest('GET', path, resolvedUrl);
    return this.http.get(resolvedUrl, requestOptions);
  }

  post<T>(path: string, body: any, options?: { responseType?: 'json'; params?: HttpParams }): Observable<T>;
  post(path: string, body: any, options: { responseType: 'blob'; params?: HttpParams }): Observable<Blob>;
  post<T>(path: string, body: any, options?: any): Observable<any> {
    const resolvedUrl = this.join(path);
    this.logRequest('POST', path, resolvedUrl);
    return this.http.post(resolvedUrl, body, options);
  }

  put<T>(path: string, body: any, options?: { responseType?: 'json'; params?: HttpParams }): Observable<T>;
  put(path: string, body: any, options: { responseType: 'blob'; params?: HttpParams }): Observable<Blob>;
  put<T>(path: string, body: any, options?: any): Observable<any> {
    const resolvedUrl = this.join(path);
    this.logRequest('PUT', path, resolvedUrl);
    return this.http.put(resolvedUrl, body, options);
  }

  delete<T>(path: string, options?: { responseType?: 'json'; params?: HttpParams }): Observable<T>;
  delete(path: string, options: { responseType: 'blob'; params?: HttpParams }): Observable<Blob>;
  delete<T>(path: string, options?: any): Observable<any> {
    const resolvedUrl = this.join(path);
    this.logRequest('DELETE', path, resolvedUrl);
    return this.http.delete(resolvedUrl, options);
  }
}
