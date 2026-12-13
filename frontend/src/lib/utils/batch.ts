/** UI-derived expiry, clearly separate from the realm's own `Expired` flag. */
export function isBatchExpired(expiryDate: string | null, now: number = Date.now()): boolean {
  if (!expiryDate) return false;
  const expiry = new Date(expiryDate).getTime();
  return !Number.isNaN(expiry) && expiry < now;
}

/** Whole days until expiry, or null when there is no usable date. */
export function daysUntilExpiry(expiryDate: string | null, now: number = Date.now()): number | null {
  if (!expiryDate) return null;
  const expiry = new Date(expiryDate).getTime();
  if (Number.isNaN(expiry)) return null;
  return Math.ceil((expiry - now) / (24 * 60 * 60 * 1000));
}
