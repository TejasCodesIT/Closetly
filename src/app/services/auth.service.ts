import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, EMPTY, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthResponse, LoginRequest, RegisterRequest, ResetPasswordRequest, ForgotPasswordRequest, User } from '../models/auth.model';
import { UserService } from './user.service';
import { ApiBaseService } from './api-base.service';
import { AUTH_STORAGE_KEYS } from '../constants/auth.constants';


@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private static readonly AUTH = 'auth';
  private currentUserSubject = new BehaviorSubject<User | null>(this.getUserFromStorage());
  public currentUser$ = this.currentUserSubject.asObservable();

  constructor(
    private api: ApiBaseService,
    private userService: UserService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}

  private isBrowser(): boolean {
    return isPlatformBrowser(this.platformId);
  }

  register(request: RegisterRequest): Observable<AuthResponse> {
    return this.api.post<AuthResponse>(`${AuthService.AUTH}/register`, request);
  }

 login(request: LoginRequest): Observable<AuthResponse> {
  return this.api.post<AuthResponse>(`${AuthService.AUTH}/login`, request)
    .pipe(
      tap(response => {
        console.log('[Auth] Login successful, storing token with key:', AUTH_STORAGE_KEYS.ACCESS_TOKEN);
        // Store token for WebSocket connections and HTTP requests
        this.storeToken(response.accessToken);
        this.loadCurrentUser(); // ✅ IMPORTANT
      })
    );
}
  forgotPassword(request: ForgotPasswordRequest): Observable<any> {
    return this.api.post<any>(`${AuthService.AUTH}/forgot-password`, request);
  }

  resetPassword(request: ResetPasswordRequest): Observable<any> {
    return this.api.post<any>(`${AuthService.AUTH}/reset-password`, request);
  }

  verifyEmail(token: string): Observable<any> {
    return this.api.post<any>(`${AuthService.AUTH}/verify-email`, { token });
  }

  loadCurrentUser(): void {
    if (!this.isBrowser()) {
      return;
    }

    this.api.get<User>(`${AuthService.AUTH}/me`).subscribe({
      next: (user) => {
        localStorage.setItem(AUTH_STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
        this.currentUserSubject.next(user);
        this.userService.setUser(user);
      },
      error: (error) => {
        console.error('Failed to load current user:', error);
      }
    });
  }

  // Validate current token on app load and refresh user state
  validateToken(): Observable<User> {
    if (!this.isBrowser()) {
      return EMPTY as Observable<User>;
    }

    return this.api.get<User>(`${AuthService.AUTH}/me`).pipe(
      tap((user) => {
        localStorage.setItem(AUTH_STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
        this.currentUserSubject.next(user);
        this.userService.setUser(user);
      })
    );
  }

  logout(): void {
    console.log('[Auth] Logging out user...');
    this.api.post<any>(`${AuthService.AUTH}/logout`, {}).subscribe({
      next: () => {
        if (this.isBrowser()) {
          console.log('[Auth] Removing token with key:', AUTH_STORAGE_KEYS.ACCESS_TOKEN);
          localStorage.removeItem(AUTH_STORAGE_KEYS.CURRENT_USER);
          localStorage.removeItem(AUTH_STORAGE_KEYS.ACCESS_TOKEN);
        }
        this.currentUserSubject.next(null);
        this.userService.setUser(null);
      },
      error: (error) => {
        console.error('Logout error:', error);
        // Clear local state even if backend call fails
        if (this.isBrowser()) {
          console.log('[Auth] Removing token with key:', AUTH_STORAGE_KEYS.ACCESS_TOKEN);
          localStorage.removeItem(AUTH_STORAGE_KEYS.CURRENT_USER);
          localStorage.removeItem(AUTH_STORAGE_KEYS.ACCESS_TOKEN);
        }
        this.currentUserSubject.next(null);
        this.userService.setUser(null);
      }
    });
  }

  // Clear invalid session state without calling logout endpoint
  // Used when token validation fails during startup/refresh
  clearInvalidSession(): void {
    console.log('[Auth] Clearing invalid session state...');
    if (this.isBrowser()) {
      localStorage.removeItem(AUTH_STORAGE_KEYS.CURRENT_USER);
      localStorage.removeItem(AUTH_STORAGE_KEYS.ACCESS_TOKEN);
    }
    this.currentUserSubject.next(null);
    this.userService.setUser(null);
  }

 private getUserFromStorage(): User | null {

  if (!isPlatformBrowser(this.platformId)) {
    return null;
  }

  const user = localStorage.getItem(AUTH_STORAGE_KEYS.CURRENT_USER);
  return user ? JSON.parse(user) : null;
}

  isAuthenticated(): boolean {
    // With HttpOnly cookies, we check by trying to load the current user
    // This method is kept for backward compatibility but may not be accurate
    return !!this.currentUserSubject.value;
  }

 getCurrentUser(): Observable<User | null> {
  return this.currentUser$;
}

  getUserId(): number {
    return this.currentUserSubject.value?.id || 0;
  }

  // Token management for both WebSocket and HTTP requests
  private storeToken(token: string): void {
    if (!this.isBrowser()) return;
    localStorage.setItem(AUTH_STORAGE_KEYS.ACCESS_TOKEN, token);
    console.log('[Auth] Token stored successfully');
  }

  getToken(): string | null {
    if (!this.isBrowser()) {
      return null;
    }
    const token = localStorage.getItem(AUTH_STORAGE_KEYS.ACCESS_TOKEN);
    console.log('[Auth] Token retrieved:', !!token);
    return token;
  }

  // Kept for backward compatibility with WebSocket services
  getWebSocketToken(): string | null {
    return this.getToken();
  }
}
