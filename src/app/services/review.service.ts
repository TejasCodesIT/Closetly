import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ReviewRequest, Review } from '../models/review.model';
import { ApiBaseService } from './api-base.service';

@Injectable({
  providedIn: 'root'
})
export class ReviewService {
  protected resource = 'reviews';

  constructor(private api: ApiBaseService) {}

  createReview(request: ReviewRequest): Observable<Review> {
    return this.api.post<Review>(`${this.resource}`, request);
  }

  getReviewsForProduct(productId: number): Observable<Review[]> {
    return this.api.get<Review[]>(`${this.resource}/product/${productId}`);
  }
}
