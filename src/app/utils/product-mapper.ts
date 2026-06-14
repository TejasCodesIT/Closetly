import { WishlistItem } from '../models/wishlist.model';
import { Product } from '../models/product.model';

function normalizeProductType(value?: string): 'RENT' | 'BUY' | 'BOTH' | undefined {
  if (!value) {
    return undefined;
  }

  const normalized = value.trim().toUpperCase();
  if (normalized === 'RENT' || normalized === 'BUY' || normalized === 'BOTH') {
    return normalized as 'RENT' | 'BUY' | 'BOTH';
  }

  return undefined;
}

export function mapWishlistToProduct(item: WishlistItem): Product {
  const buyPrice = item.productSalePrice;
  const rentPrice = item.productRentPrice || (item as any).productRentPricePerDay;
  const productType = normalizeProductType(item.productType);

  const mappedProduct: Product = {
    id: item.productId,
    title: item.productTitle,
    images: item.productImages || [],
    brand: item.productBrand,
    description: item.productDescription,
    productType,
    buyPrice,
    salePrice: buyPrice,
    rentPrice,
    isForSale: item.isForSale,
    isForRent: item.isForRent,
    quantity: 0,
    sellerId: 0
  } as Product;

  // Only infer productType if not provided by backend
  if (!mappedProduct.productType) {
    if (mappedProduct.isForSale && mappedProduct.isForRent) {
      mappedProduct.productType = 'BOTH';
    } else if (mappedProduct.isForSale) {
      mappedProduct.productType = 'BUY';
    } else if (mappedProduct.isForRent) {
      mappedProduct.productType = 'RENT';
    }
  }

  return mappedProduct;
}