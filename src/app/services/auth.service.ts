import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, EMPTY, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthResponse, LoginRequest, RegisterRequest, ResetPasswordRequest, ForgotPasswordRequest, User } from '../models/auth.model';
import { UserService } from './user.service';
import { ApiBaseService } from './api-base.service';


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
    return this.api.post<AuthResponse>(`${AuthService.AUTH}/register`, request)
      .pipe(
        tap(response => this.storeToken(response.accessToken))
      );
  }

 login(request: LoginRequest): Observable<AuthResponse> {
  return this.api.post<AuthResponse>(`${AuthService.AUTH}/login`, request)
    .pipe(
      tap(response => {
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
        localStorage.setItem('currentUser', JSON.stringify(user));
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
        localStorage.setItem('currentUser', JSON.stringify(user));
        this.currentUserSubject.next(user);
        this.userService.setUser(user);
      })
    );
  }

  logout(): void {
    console.log('[Auth] Logging out user...');
    if (this.isBrowser()) {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('currentUser');
    }
    this.currentUserSubject.next(null);
    this.userService.setUser(null);
  }

  private storeToken(token: string): void {
    if (!this.isBrowser()) return;
    localStorage.setItem('accessToken', token);
    // this.decodeAndStoreUser(token);
  }

  // private decodeAndStoreUser(token: string): void {
  //   try {
  //     const payload = JSON.parse(atob(token.split('.')[1]));
  //     const user: User = {
  //       id: payload.sub || payload.user_id || 1,
  //       email: payload.email || '',
  //       fullName: payload.full_name || payload.name || '',
  //       roles: payload.roles || ['USER'],

  //       enabled: true,
  //       deleted: false
  //     };

  //     localStorage.setItem('currentUser', JSON.stringify(user));
  //     this.currentUserSubject.next(user);
  //   } catch (e) {
  //     console.error('Error decoding token:', e);
  //   }
  // }

 private getUserFromStorage(): User | null {

  if (!isPlatformBrowser(this.platformId)) {
    return null;
  }

  const user = localStorage.getItem('currentUser');
  return user ? JSON.parse(user) : null;
}

  getToken(): string | null {
    if (!this.isBrowser()) {
      return null;
    }

    return localStorage.getItem('accessToken');
  }

  isAuthenticated(): boolean {
    return !!this.getToken();
  }

 getCurrentUser(): Observable<User | null> {
  return this.currentUser$;
}

  getUserId(): number {
    return this.currentUserSubject.value?.id || 0;
  }
}
