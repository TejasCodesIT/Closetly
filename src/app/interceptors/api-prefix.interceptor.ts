import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { HttpInterceptor, HttpHandler, HttpRequest } from '@angular/common/http';
import { isPlatformBrowser } from '@angular/common';
import { environment } from '../../environments/environment';

/**
 * =====================================================
 * API PREFIX INTERCEPTOR - Ensures /api prefix on all requests
 * =====================================================
 * 
 * RESPONSIBILITIES:
 * 1. Add /api prefix to all relative API URLs
 * 2. Skip non-API requests (assets, websockets, etc.)
 * 3. Prevent double-prefixing
 * 4. Log API requests in SSR mode for debugging
 * 
 * FEATURES:
 * ✓ SSR-aware (logs requests only during SSR)
 * ✓ Handles both '/url' and 'url' formats
 * ✓ Skips absolute URLs and external requests
 * ✓ Prevents double-prefixing
 * ✓ Comprehensive skip list for non-API requests
 */

@Injectable()
export class ApiPrefixInterceptor implements HttpInterceptor {
  private isServer = false;

  constructor(@Inject(PLATFORM_ID) private platformId: Object) {
    this.isServer = !isPlatformBrowser(this.platformId);
  }

  intercept(req: HttpRequest<any>, next: HttpHandler) {
    try {
      const apiBase = this.getApiBase();
      const originalUrl = req.url;

      // STEP 1: Skip absolute URLs and protocol-relative URLs
      if (this.isAbsoluteUrl(originalUrl)) {
        return next.handle(req);
      }

      // STEP 2: Skip non-API requests (assets, static files, websockets)
      if (this.shouldSkipPrefixing(originalUrl)) {
        return next.handle(req);
      }

      // STEP 3: Check if already has API prefix
      if (this.hasApiPrefix(originalUrl, apiBase)) {
        return next.handle(req);
      }

      // STEP 4: Add /api prefix to relative paths
      const newUrl = this.addApiPrefix(originalUrl, apiBase);

      // Log API request during SSR for debugging
      if (this.isServer) {
        this.logSsrRequest(req.method, originalUrl, newUrl);
      }

      // Create new request with prefixed URL
      const cloned = req.clone({ url: newUrl });
      return next.handle(cloned);

    } catch (e: any) {
      console.error('[ApiPrefixInterceptor] Unexpected error:', e?.message || e);
      return next.handle(req);
    }
  }

  /**
   * Get the API base URL from environment or default to http://localhost:8080/api
   */
  private getApiBase(): string {
    const apiUrl = (environment && environment.apiUrl)
      ? environment.apiUrl.replace(/\/$/, '')
      : 'http://localhost:8080/api';

    return apiUrl === '/api' || apiUrl.startsWith('/')
      ? 'http://localhost:8080/api'
      : apiUrl;
  }

  /**
   * Check if URL is absolute (starts with http://, https://, //)
   */
  private isAbsoluteUrl(url: string): boolean {
    return /^https?:\/\//i.test(url) || /^\/\//.test(url);
  }

  /**
   * Check if URL should skip API prefixing (assets, websockets, etc.)
   */
  private shouldSkipPrefixing(url: string): boolean {
    const skipPrefixes = [
      '/assets/',
      '/favicon.ico',
      '/sockjs-node',
      '/ws-chat',
      '.js',
      '.css',
      '.png',
      '.jpg',
      '.jpeg',
      '.svg',
      '.woff',
      '.woff2',
      '.ttf',
      '.eot'
    ];

    return skipPrefixes.some(prefix => url.includes(prefix));
  }

  /**
   * Check if URL already has the API prefix
   */
  private hasApiPrefix(url: string, apiBase: string): boolean {
    return url.startsWith(apiBase) || url.startsWith(`${apiBase}/`);
  }

  /**
   * Add API prefix to URL if needed
   */
  private addApiPrefix(url: string, apiBase: string): string {
    const toPrefix = url.startsWith('/') ? url : `/${url}`;
    return `${apiBase}${toPrefix}`;
  }

  /**
   * Log SSR API requests for debugging
   */
  private logSsrRequest(method: string, original: string, prefixed: string): void {
    try {
      if (original !== prefixed) {
        console.log(`[ApiPrefixInterceptor.SSR] ${method} ${original} → ${prefixed}`);
      } else {
        console.log(`[ApiPrefixInterceptor.SSR] ${method} ${prefixed}`);
      }
    } catch (e) {
      // Ignore logging errors
    }
  }
}

