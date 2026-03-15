import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Product, ProductRequest, ProductPage } from '../models/product.model';

@Injectable({
  providedIn: 'root'
})
export class ProductService {
  private apiUrl = `${environment.apiUrl}/api/products`;

  constructor(private http: HttpClient) {}

  listProducts(page: number = 0, size: number = 20): Observable<ProductPage> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    return this.http.get<ProductPage>(this.apiUrl, { params });
  }

  getProduct(id: number): Observable<Product> {
    return this.http.get<Product>(`${this.apiUrl}/${id}`);
  }

  createProduct(request: ProductRequest): Observable<Product> {
    return this.http.post<Product>(this.apiUrl, request);
  }

  updateProduct(id: number, request: ProductRequest): Observable<Product> {
    return this.http.put<Product>(`${this.apiUrl}/${id}`, request);
  }

  deleteProduct(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  searchProducts(page: number = 0, size: number = 20, filters?: any): Observable<ProductPage> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    if (filters) {
      if (filters.search) {
        params = params.set('search', filters.search);
      }
      if (filters.sort) {
        params = params.set('sort', filters.sort);
      }
      if (filters.type) {
        params = params.set('type', filters.type);
      }
      if (filters.brand) {
        params = params.set('brand', filters.brand);
      }
      if (filters.size) {
        params = params.set('size', filters.size);
      }
      if (filters.condition) {
        params = params.set('condition', filters.condition);
      }
      if (filters.priceMin) {
        params = params.set('priceMin', filters.priceMin);
      }
      if (filters.priceMax) {
        params = params.set('priceMax', filters.priceMax);
      }
    }

    return this.http.get<ProductPage>(this.apiUrl, { params });
  }
}
