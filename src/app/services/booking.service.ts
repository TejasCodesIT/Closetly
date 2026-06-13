import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { BookingRequest, Booking } from '../models/booking.model';
import { ApiBaseService } from './api-base.service';

@Injectable({
  providedIn: 'root'
})
export class BookingService extends ApiBaseService {
  protected resource = 'bookings';

  constructor(
    http: HttpClient,
    @Inject(PLATFORM_ID) platformId: Object
  ) {
    super(http, platformId);
  }

  createBooking(request: BookingRequest): Observable<Booking> {
    return this.post<Booking>(`${this.resource}`, request);
  }

  getBookingsForProduct(productId: number): Observable<Booking[]> {
    return this.get<Booking[]>(`${this.resource}/product/${productId}`);
  }

  getUserBookings(): Observable<Booking[]> {
    return this.get<Booking[]>(`${this.resource}/user`);
  }

  getMyRequests(): Observable<Booking[]> {
    return this.get<Booking[]>(`${this.resource}/my-requests`);
  }

  // Seller view: bookings on my products
  getMyProductBookings(): Observable<Booking[]> {
    return this.get<Booking[]>(`${this.resource}/my-products`);
  }

  approveBooking(bookingId: number): Observable<Booking> {
    return this.post<Booking>(`${this.resource}/${bookingId}/approve`, {});
  }

  rejectBooking(bookingId: number): Observable<Booking> {
    return this.post<Booking>(`${this.resource}/${bookingId}/reject`, {});
  }

  cancelBooking(bookingId: number, reason: string): Observable<Booking> {
    return this.put<Booking>(`${this.resource}/${bookingId}/cancel?reason=${encodeURIComponent(reason)}`, {});
  }
}
