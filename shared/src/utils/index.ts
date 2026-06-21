/**
 * Format an amount with currency label
 */
export function formatAmount(amount: number, currency: string): string {
  return `${amount.toFixed(7)} ${currency}`;
}

/**
 * Calculate percentage of total for a given part
 */
export function calculatePercentage(part: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((part / total) * 100 * 100) / 100;
}

/**
 * Truncate a Stellar public key for display
 */
export function truncateStellarKey(key: string, chars = 6): string {
  if (key.length <= chars * 2) return key;
  return `${key.slice(0, chars)}...${key.slice(-chars)}`;
}

/**
 * Check if a string is a valid Stellar public key (G... address)
 */
export function isValidStellarPublicKey(key: string): boolean {
  return /^G[A-Z0-9]{55}$/.test(key);
}
