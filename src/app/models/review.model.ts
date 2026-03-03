export interface ReviewRequest {
  productId: number;
  reviewerId: number;
  rating: number;
  comment?: string;
}

export interface Review {
  id: number;
  productId: number;
  reviewerId: number;
  rating: number;
  comment?: string;
  deleted?: boolean;
  createdAt?: string;
  updatedAt?: string;
}
