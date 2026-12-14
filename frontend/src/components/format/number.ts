const priceFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const signedNumberFormatter = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: 'exceptZero',
});

const compactFormatter = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

export function formatPrice(value: number): string {
  return priceFormatter.format(value);
}

export function formatSignedNumber(value: number): string {
  return signedNumberFormatter.format(value);
}

export function formatSignedPercent(value: number): string {
  return `${signedNumberFormatter.format(value)}%`;
}

export function formatVolume(value: number): string {
  return compactFormatter.format(value);
}

export type Trend = 'up' | 'down' | 'flat';

export function getTrend(change: number): Trend {
  if (change > 0) return 'up';
  if (change < 0) return 'down';
  return 'flat';
}
