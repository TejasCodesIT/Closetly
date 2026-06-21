import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Product, ProductRequest, ProductPage } from '../models/product.model';
import { isPlatformServer } from '@angular/common';
import { ApiBaseService } from './api-base.service';

@Injectable({
  providedIn: 'root'
})
export class ProductService {
  private static readonly PRODUCTS = 'products';
  private static readonly IMAGES = 'images';
  private isServer = false;

  constructor(private api: ApiBaseService, @Inject(PLATFORM_ID) private platformId: Object) {
    this.isServer = isPlatformServer(this.platformId);
  }

  private logRequest(method: string, url: string, extra?: any) {
    try {
} catch (e) {
      // swallow logging errors
    }
  }


  mapProduct(apiProduct: any): Product {
    return {
      ...apiProduct,
      buyPrice: apiProduct.productSalePrice || apiProduct.buyPrice,
      rentPrice: apiProduct.productRentPricePerDay || apiProduct.rentPrice,
      isForSale: apiProduct.forSale ?? apiProduct.isForSale ?? false,
      isForRent: apiProduct.forRent ?? apiProduct.isForRent ?? false,
      images: apiProduct.productImages || apiProduct.images,
      title: apiProduct.productTitle || apiProduct.title,
      description: apiProduct.productDescription || apiProduct.description,
      brand: apiProduct.productBrand || apiProduct.brand,
      productType: apiProduct.productType || apiProduct.productType
    };
  }



listProducts(page: number = 0, size: number = 20): Observable<ProductPage> {
  const params = new HttpParams()
    .set('page', page.toString())
    .set('size', size.toString());

  this.logRequest('GET', ProductService.PRODUCTS, { params });
  return this.api.get<ProductPage>(ProductService.PRODUCTS, params).pipe(
    map((response: ProductPage) => ({
      ...response,
      products: response.products.map(p => this.mapProduct(p))
    }))
  );
}

  getProduct(id: number): Observable<Product> {
    
    const getUrl = `${ProductService.PRODUCTS}/${id}`;
    this.logRequest('GET', getUrl);
    return this.api.get<Product>(getUrl).pipe(
      map(p => this.mapProduct(p))
    );
  }

  getMyProducts(): Observable<Product[]> {
    const myUrl = `${ProductService.PRODUCTS}/mine`;
    this.logRequest('GET', myUrl);
    return this.api.get<Product[]>(myUrl).pipe(
      map((products: Product[]) => (products ?? []).map(p => this.mapProduct(p)))
    );
  }

  uploadImage(file: File): Observable<{url: string; publicId: string}> {
    const formData = new FormData();
    formData.append('file', file);
    const uploadUrl = `${ProductService.IMAGES}/upload`;
    this.logRequest('POST', uploadUrl);
    return this.api.post<{url: string; publicId: string; message: string; success: boolean}>(uploadUrl, formData)
      .pipe(
        map(response => {
          if (!response.success) {
            throw new Error(response.message || 'Image upload failed');
          }
          if (!response.url || !response.publicId) {
            throw new Error('No image URL or publicId returned from server');
          }
          return { url: response.url, publicId: response.publicId };
        })
      );
  }

  createProduct(request: ProductRequest): Observable<Product> {
    if (!Array.isArray(request.images)) {
      throw new Error('Images must be an array');
    }

    request.images.forEach((img, index) => {
      if (typeof img !== 'string') {
        throw new Error(`Invalid image URL at index ${index}`);
      }
    });

    this.logRequest('POST', ProductService.PRODUCTS, { body: request });
    return this.api.post<Product>(ProductService.PRODUCTS, request);
  }

  updateProduct(id: number, request: ProductRequest): Observable<Product> {
    const putUrl = `${ProductService.PRODUCTS}/${id}`;
    this.logRequest('PUT', putUrl, { body: request });
    return this.api.put<Product>(putUrl, request);
  }

  deleteProduct(id: number): Observable<void> {
    const delUrl = `${ProductService.PRODUCTS}/${id}`;
    this.logRequest('DELETE', delUrl);
    return this.api.delete<void>(delUrl);
  }

  getNearbyProducts(lat: number, lng: number, radiusKm: number = 20, page: number = 0, size: number = 20, sort: string = 'distance'): Observable<ProductPage> {
    const params = new HttpParams()
      .set('lat', lat.toString())
      .set('lng', lng.toString())
      .set('radius', radiusKm.toString())
      .set('page', page.toString())
      .set('size', size.toString())
      .set('sort', sort);

    const nearbyUrl = `${ProductService.PRODUCTS}/nearby`;
    this.logRequest('GET', nearbyUrl, { params });
    return this.api.get<ProductPage>(nearbyUrl, params).pipe(
      map((response: ProductPage) => ({
        ...response,
        products: response.products.map(p => this.mapProduct(p))
      }))
    );
  }

  searchProducts(page: number = 0, pageSize: number = 20, filters?: any): Observable<ProductPage> {
    const normalizedPage = Math.max(0, page);
    let params = new HttpParams()
      .set('page', normalizedPage.toString())
      .set('size', pageSize.toString());

    if (filters) {
      if (filters.sort) {
        params = params.set('sort', filters.sort);
      } else {
        params = params.set('sort', 'newest');
      }

      if (filters.search) {
        params = params.set('query', filters.search);
      }

      if (filters.brand?.trim()) {
        params = params.set('brand', filters.brand.toLowerCase());
      }

      if (filters.category?.trim()) {
        params = params.set('category', filters.category.toLowerCase());
      }

      if (typeof filters.size === 'string' && filters.size.trim()) {
        const validSizes = ['xs', 's', 'm', 'l', 'xl'];
        const sizeValue = filters.size.toLowerCase().trim();
        if (validSizes.includes(sizeValue)) {
          params = params.set('itemSize', sizeValue);
        }
      }

      if (filters.condition?.trim()) {
        params = params.set('condition', filters.condition.toLowerCase());
      }

      if (filters.type?.trim()) {
        params = params.set('type', filters.type);
      }

      if (filters.priceMin) {
        params = params.set('minPrice', filters.priceMin);
      }

      if (filters.priceMax) {
        params = params.set('maxPrice', filters.priceMax);
      }

      if (filters.latitude != null && filters.longitude != null) {
        params = params.set('latitude', filters.latitude.toString());
        params = params.set('longitude', filters.longitude.toString());
        params = params.set('radius', (filters.radius ?? 20).toString());
      }
    }

    const searchUrl = `${ProductService.PRODUCTS}/search`;
    this.logRequest('GET', searchUrl, { params });
    return this.api.get<ProductPage>(searchUrl, params).pipe(
      map((response: ProductPage) => ({
        ...response,
        products: response.products.map(p => this.mapProduct(p))
      }))
    );
  }
}
