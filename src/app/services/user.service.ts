import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { User } from '../models/auth.model';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private apiUrl = `${environment.apiUrl}/api/users`;

  private userSubject = new BehaviorSubject<User | null>(null);
  user$ = this.userSubject.asObservable();

  private isBrowser(): boolean {
    return typeof window !== 'undefined';
  }

  constructor(private http: HttpClient) {
    // Load user from localStorage on service initialization
    if (this.isBrowser()) {
      const storedUser = localStorage.getItem('user');
      if (storedUser) {
        try {
          const user = JSON.parse(storedUser);
          this.userSubject.next(user);
        } catch (error) {
          console.error('Error parsing stored user:', error);
          localStorage.removeItem('user');
        }
      }
    }
  }

  setUser(user: User | null) {
    if (!this.isBrowser()) {
      this.userSubject.next(user);
      return;
    }

    if (user) {
      localStorage.setItem('user', JSON.stringify(user));
    } else {
      localStorage.removeItem('user');
    }
    this.userSubject.next(user);
  }

  getUser(): User | null {
    return this.userSubject.value;
  }

  getUserByEmail(email: string): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}/by-email/${email}`);
  }

  getCurrentUser(): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}/me`);
  }

  changePassword(data: { currentPassword: string; newPassword: string }): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/change-password`, data);
  }

  getUserStats(): Observable<{activeRentals: number, totalEarnings: number, closetValue: number}> {
    return this.http.get<{activeRentals: number, totalEarnings: number, closetValue: number}>(`${this.apiUrl}/stats`);
  }

  updateProfile(profileData: any): Observable<User> {
    return this.http.put<User>(`${this.apiUrl}/profile`, profileData);
  }

  uploadProfileImage(formData: FormData): Observable<User> {
    return this.http.post<User>(`${this.apiUrl}/upload-profile-image`, formData);
  }
}

