import type { Trend } from '../format/number';

export const chartTheme = {
  gain: 'var(--color-gain)',
  loss: 'var(--color-loss)',
  flat: 'var(--color-neutral-trend)',
  grid: 'var(--color-gray-100)',
  axisText: 'var(--color-gray-500)',
  cursor: 'var(--color-gray-100)',
  surface: 'var(--color-white)',
  tickFontSize: '0.75rem',
} as const;

export function trendColor(trend: Trend): string {
  if (trend === 'up') return chartTheme.gain;
  if (trend === 'down') return chartTheme.loss;
  return chartTheme.flat;
}

export const axisTick = { fontSize: chartTheme.tickFontSize, fill: chartTheme.axisText };
