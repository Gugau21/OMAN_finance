import { describe, expect, it } from 'vitest';
import { toCandleChartData, toPriceChartData } from './rechartsData';

const timestamp = new Date('2026-10-29T17:07:00Z');

describe('toPriceChartData', () => {
  it('maps points to epoch-millisecond rows', () => {
    expect(toPriceChartData([{ timestamp, price: 231.42, volume: 100 }])).toEqual([
      { time: timestamp.getTime(), price: 231.42 },
    ]);
  });

  it('returns an empty array for no points', () => {
    expect(toPriceChartData([])).toEqual([]);
  });
});

describe('toCandleChartData', () => {
  it('maps candles to rows with a [low, high] range and OHLC fields', () => {
    expect(
      toCandleChartData([{ timestamp, open: 230, high: 233, low: 229, close: 232, volume: 100 }]),
    ).toEqual([
      { time: timestamp.getTime(), range: [229, 233], open: 230, high: 233, low: 229, close: 232 },
    ]);
  });

  it('drops volume, which the candle chart does not draw', () => {
    const [row] = toCandleChartData([
      { timestamp, open: 230, high: 233, low: 229, close: 232, volume: 100 },
    ]);

    expect(row).not.toHaveProperty('volume');
  });
});
