import { Product } from '../models/product.model';

export interface ProductAvailability {
  canRent: boolean;
  canBuy: boolean;
}

/**
 * Get product availability based on productType enum.
 * This is the single source of truth for product availability logic.
 *
 * @param product - The product to check availability for
 * @returns Object with canRent and canBuy boolean flags
 */
export function getProductAvailability(product: Product | null | undefined): ProductAvailability {
  if (!product) {
    return { canRent: false, canBuy: false };
  }

  // Check actual prices to determine availability
  const hasRentPrice = product.rentPrice != null && product.rentPrice > 0;
  const hasBuyPrice = (product.buyPrice ?? product.salePrice) != null && (product.buyPrice ?? product.salePrice)! > 0;

  if (product.productType) {
    const canRent = product.productType === 'RENT' || product.productType === 'BOTH';
    const canBuy = product.productType === 'BUY' || product.productType === 'BOTH';
    return { canRent, canBuy };
  }

  // Fallback to legacy boolean fields or price-based logic
  const canRent = product.isForRent ?? hasRentPrice;
  const canBuy = product.isForSale ?? hasBuyPrice;

  return { canRent, canBuy };
}