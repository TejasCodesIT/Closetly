import { Product } from './product.model';

export interface Order {
  id: number;
  product: Product;
  status: string;
  price: number;
}

