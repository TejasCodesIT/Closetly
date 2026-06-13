import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { isPlatformBrowser } from '@angular/common';
import { BehaviorSubject, Observable } from 'rxjs';
import { User } from '../models/auth.model';
import { ApiBaseService } from './api-base.service';
import { AUTH_STORAGE_KEYS } from '../constants/auth.constants';

@Injectable({
  providedIn: 'root'
})
export class UserService extends ApiBaseService {
  protected resource = 'users';
  private userSubject = new BehaviorSubject<User | null>(null);
  user$ = this.userSubject.asObservable();
  private isBrowser: boolean;

  constructor(
    http: HttpClient,
    @Inject(PLATFORM_ID) platformId: Object
  ) {
    super(http, platformId);
    this.isBrowser = isPlatformBrowser(platformId);
    this.loadUserFromStorage();
  }

  private loadUserFromStorage(): void {
    if (!this.isBrowser) return;
    try {
      const storedUser = localStorage.getItem(AUTH_STORAGE_KEYS.CURRENT_USER);
      if (storedUser) {
        const user = JSON.parse(storedUser);
        this.userSubject.next(user);
      }
    } catch (error) {
      console.error('Error loading stored user:', error);
      localStorage.removeItem(AUTH_STORAGE_KEYS.CURRENT_USER);
    }
  }

  setUser(user: User | null): void {
    if (user && this.isBrowser) {
      localStorage.setItem(AUTH_STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
    } else if (!user && this.isBrowser) {
      localStorage.removeItem(AUTH_STORAGE_KEYS.CURRENT_USER);
    }
    this.userSubject.next(user);
  }

  getUser(): User | null {
    return this.userSubject.value;
  }

  getUserByEmail(email: string): Observable<User> {
    return this.get<User>(`${this.resource}/by-email/${email}`);
  }

  getCurrentUser(): Observable<User> {
    return this.get<User>(`${this.resource}/me`);
  }

  changePassword(data: { currentPassword: string; newPassword: string }): Observable<any> {
    return this.post<any>(`${this.resource}/change-password`, data);
  }

  getUserStats(): Observable<{activeRentals: number, totalEarnings: number, closetValue: number}> {
    return this.get<{activeRentals: number, totalEarnings: number, closetValue: number}>(`${this.resource}/stats`);
  }

  updateProfile(profileData: any): Observable<User> {
    return this.put<User>(`${this.resource}/profile`, profileData);
  }

  uploadProfileImage(formData: FormData): Observable<User> {
    return this.post<User>(`${this.resource}/upload-profile-image`, formData);
  }
}

