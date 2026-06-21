import { Injectable, Inject, PLATFORM_ID, signal, computed } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, EMPTY, of, tap, firstValueFrom, switchMap, map } from 'rxjs';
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

  // Signals for reactive auth state
  private currentUserSignal = signal<User | null>(null);
  public currentUser = this.currentUserSignal.asReadonly();
  public isAuthenticatedSignal = computed(() => !!this.currentUserSignal());
  public isLoading = signal(false);

  // Keep BehaviorSubject for backward compatibility
  private currentUserSubject = new BehaviorSubject<User | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();

  constructor(
    private api: ApiBaseService,
    private userService: UserService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    // Start with loading state true to prevent UI flash
    this.isLoading.set(true);

    // Initialize from storage only on browser
    // This gives us immediate state for the UI, but we still validate via APP_INITIALIZER
    if (this.isBrowser()) {
      const storedUser = this.getUserFromStorage();
      if (storedUser) {
        this.currentUserSignal.set(storedUser);
        this.currentUserSubject.next(storedUser);
      }
    }
  }

  public isBrowser(): boolean {
    return isPlatformBrowser(this.platformId);
  }

  register(request: RegisterRequest): Observable<AuthResponse> {
    return this.api.post<AuthResponse>(`${AuthService.AUTH}/register`, request);
  }

  login(request: LoginRequest): Observable<AuthResponse> {
    return this.api.post<AuthResponse>(`${AuthService.AUTH}/login`, request)
      .pipe(
        tap(response => {
// Store token for WebSocket connections and HTTP requests
          this.storeToken(response.accessToken);
        }),
        // After login, load the current user and wait for it to complete
        switchMap(response => {
          return this.getCurrentUserApi().pipe(
            map(() => response) // Return the original login response
          );
        })
      );
  }

  // Helper method to get current user from API
  private getCurrentUserApi(): Observable<void> {
    this.isLoading.set(true);
    return this.api.get<User>(`${AuthService.AUTH}/me`).pipe(
      tap((user) => {
        localStorage.setItem(AUTH_STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
        this.currentUserSignal.set(user);
        this.currentUserSubject.next(user);
        this.userService.setUser(user);
        this.isLoading.set(false);
      }),
      tap({
        error: () => this.isLoading.set(false)
      }),
      map(() => void 0) // Return void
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

    this.getCurrentUserApi().subscribe({
      next: () => {
},
      error: (error) => {
}
    });
  }

  // Validate current token on app load and refresh user state
  validateToken(): Observable<void> {
    if (!this.isBrowser()) {
      return EMPTY as Observable<void>;
    }

    const token = this.getToken();
    if (!token) {
      this.isLoading.set(false);
      return of(void 0);
    }

    return this.getCurrentUserApi();
  }

  logout(): void {
this.api.post<any>(`${AuthService.AUTH}/logout`, {}).subscribe({
      next: () => {
        if (this.isBrowser()) {
localStorage.removeItem(AUTH_STORAGE_KEYS.CURRENT_USER);
          localStorage.removeItem(AUTH_STORAGE_KEYS.ACCESS_TOKEN);
        }
        this.currentUserSignal.set(null);
        this.currentUserSubject.next(null);
        this.userService.setUser(null);
      },
      error: (error) => {
// Clear local state even if backend call fails
        if (this.isBrowser()) {
localStorage.removeItem(AUTH_STORAGE_KEYS.CURRENT_USER);
          localStorage.removeItem(AUTH_STORAGE_KEYS.ACCESS_TOKEN);
        }
        this.currentUserSignal.set(null);
        this.currentUserSubject.next(null);
        this.userService.setUser(null);
      }
    });
  }

  // Clear invalid session state without calling logout endpoint
  // Used when token validation fails during startup/refresh
  clearInvalidSession(): void {
if (this.isBrowser()) {
      localStorage.removeItem(AUTH_STORAGE_KEYS.CURRENT_USER);
      localStorage.removeItem(AUTH_STORAGE_KEYS.ACCESS_TOKEN);
    }
    this.currentUserSignal.set(null);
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
    // Use the signal-based computed property for reactive auth state
    return !!this.currentUserSignal();
  }

  // New method to get user signal value directly
  getCurrentUserValue(): User | null {
    return this.currentUserSignal();
  }

  getCurrentUser(): Observable<User | null> {
    return this.currentUser$;
  }

  getUserId(): number {
    return this.currentUserSignal()?.id || 0;
  }

  // Token management for both WebSocket and HTTP requests
  private storeToken(token: string): void {
    if (!this.isBrowser()) return;
    localStorage.setItem(AUTH_STORAGE_KEYS.ACCESS_TOKEN, token);
}

  getToken(): string | null {
    if (!this.isBrowser()) {
      return null;
    }
    const token = localStorage.getItem(AUTH_STORAGE_KEYS.ACCESS_TOKEN);
return token;
  }

  // Kept for backward compatibility with WebSocket services
  getWebSocketToken(): string | null {
    return this.getToken();
  }
}
