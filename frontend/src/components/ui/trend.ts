export type Trend = 'up' | 'down' | 'flat';

export function getTrend(change: number): Trend {
  if (change > 0) return 'up';
  if (change < 0) return 'down';
  return 'flat';
}
