export function calculateDiscountPercentage(
  originalPrice: number,
  currentPrice: number
): number {
  if (originalPrice <= 0 || currentPrice >= originalPrice) return 0;
  return Math.round(((originalPrice - currentPrice) / originalPrice) * 100);
}

export function calculateCouponDiscount(
  subtotal: number,
  discountPercent?: number
): number {
  if (!discountPercent || subtotal <= 0) return 0;
  return Math.round((subtotal * discountPercent) / 100);
}

