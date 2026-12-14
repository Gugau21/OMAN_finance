import { formatMarketDate } from './date';
import {
  formatPrice,
  formatSignedNumber,
  formatSignedPercent,
  formatVolume,
  getTrend,
} from './number';

describe('number formatting', () => {
  it('formats prices with currency and thousands separators', () => {
    expect(formatPrice(231.42)).toBe('$231.42');
    expect(formatPrice(1234.5)).toBe('$1,234.50');
  });

  it('adds a sign to non-zero changes only', () => {
    expect(formatSignedNumber(1.87)).toBe('+1.87');
    expect(formatSignedNumber(-2.35)).toBe('-2.35');
    expect(formatSignedNumber(0)).toBe('0.00');
    expect(formatSignedPercent(0.81)).toBe('+0.81%');
    expect(formatSignedPercent(-0.56)).toBe('-0.56%');
  });

  it('formats volume compactly', () => {
    expect(formatVolume(1843200)).toBe('1.8M');
    expect(formatVolume(12500)).toBe('12.5K');
    expect(formatVolume(950)).toBe('950');
  });

  it('derives the trend from the change sign', () => {
    expect(getTrend(1)).toBe('up');
    expect(getTrend(-1)).toBe('down');
    expect(getTrend(0)).toBe('flat');
  });
});

describe('date formatting', () => {
  it('uses the New York trading day, not the viewer time zone', () => {
    // 02:00 UTC on Oct 30 is still Oct 29 in New York.
    expect(formatMarketDate(new Date('2026-10-30T02:00:00Z'))).toBe('Thursday, October 29, 2026');
  });
});
