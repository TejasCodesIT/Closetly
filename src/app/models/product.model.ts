export interface Seller {
  id: number;
  name: string;
  status: string;
  location: string;
  comment?: string;
  avatar?: string;
  badge?: string;
  quote?: string;
}

export interface Product {
  id: number;
  title: string;
  description?: string;
  brand?: string;
  size?: string;
  condition?: string;
  salePrice?: number;
  rentPricePerDay?: number;
  isForSale: boolean;
  isForRent: boolean;
  quantity: number;
  sellerId: number;
  images?: string[];
  rentalStart?: string;
  rentalEnd?: string;
  rentalDuration?: number;
  seller?: Seller;
  shippingInfo?: string;
  authenticityInfo?: string;
  status?: 'ACTIVE' | 'INACTIVE' | 'BLOCKED';
  deleted?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductRequest {
  title: string;
  description?: string;
  brand?: string;
  size?: string;
  condition?: string;
  salePrice?: number;
  rentPricePerDay?: number;
  isForSale: boolean;
  isForRent: boolean;
  quantity: number;
  sellerId?: number;
  images?: string[];
}

export interface ProductPage {
  content: Product[];
  pageable: Pageable;
  totalPages: number;
  totalElements: number;
  last: boolean;
  first: boolean;
  numberOfElements: number;
  empty: boolean;
}

export interface Pageable {
  pageNumber: number;
  pageSize: number;
  offset: number;
  paged: boolean;
  unpaged: boolean;
}
