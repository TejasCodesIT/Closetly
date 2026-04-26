import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from   '../../environments/environment';
import { BookingRequest, Booking } from '../models/booking.model';

@Injectable({
  providedIn: 'root'
})
export class BookingService {
  private apiUrl = `${environment.apiUrl}/api/bookings`;

  constructor(private http: HttpClient) {}

  createBooking(request: BookingRequest): Observable<Booking> {
    return this.http.post<Booking>(this.apiUrl, request);
  }

  getBookingsForProduct(productId: number): Observable<Booking[]> {
    return this.http.get<Booking[]>(`${this.apiUrl}/product/${productId}`);
  }

  getUserBookings(): Observable<Booking[]> {
    return this.http.get<Booking[]>(`${this.apiUrl}/user`);
  }


  getMyRequests(): Observable<Booking[]> {
    return this.http.get<Booking[]>(`${this.apiUrl}/my-requests`);
  }

  // Seller view: bookings on my products
  getMyProductBookings(): Observable<Booking[]> {
    return this.http.get<Booking[]>(`${this.apiUrl}/my-products`);
  }

  approveBooking(bookingId: number): Observable<Booking> {
    return this.http.post<Booking>(`${this.apiUrl}/${bookingId}/approve`, {});
  }

  rejectBooking(bookingId: number): Observable<Booking> {
    return this.http.post<Booking>(`${this.apiUrl}/${bookingId}/reject`, {});
  }

  cancelBooking(bookingId: number, reason: string): Observable<Booking> {
    return this.http.put<Booking>(`${this.apiUrl}/${bookingId}/cancel?reason=${encodeURIComponent(reason)}`, {});
  }
}
