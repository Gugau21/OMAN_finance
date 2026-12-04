import { describe, expect, it } from 'vitest';

import {
  mergeSparklinePointMessage,
  mergeStockStatMessage,
  toStockList,
} from '../mappers/stockListMapper';

const timestamp = '2026-10-29T17:07:00Z';

function createStockList() {
  return toStockList(
    [{ symbol: 'AAPL', name: 'Apple Inc.' }],
    [
      {
        symbol: 'AAPL',
        timestamp,
        price: 231.42,
        change: 1.87,
        changePercent: 0.81,
        volume: 1843200,
      },
    ],
    [
      {
        symbol: 'AAPL',
        points: [{ timestamp, price: 231.42 }],
      },
    ],
  );
}

describe('toStockList', () => {
  it('combines stock, stat, and sparkline DTOs by symbol', () => {
    expect(createStockList()).toEqual([
      {
        symbol: 'AAPL',
        name: 'Apple Inc.',
        stat: {
          timestamp: new Date(timestamp),
          price: 231.42,
          change: 1.87,
          changePercent: 0.81,
          volume: 1843200,
        },
        sparkline: {
          points: [{ timestamp: new Date(timestamp), price: 231.42 }],
        },
      },
    ]);
  });

  it('excludes stocks without matching stats or sparklines', () => {
    expect(
      toStockList(
        [
          { symbol: 'AAPL', name: 'Apple Inc.' },
          { symbol: 'MSFT', name: 'Microsoft Corporation' },
        ],
        [],
        [],
      ),
    ).toEqual([]);
  });

  it('returns an empty array when there are no stocks', () => {
    expect(toStockList([], [], [])).toEqual([]);
  });
});

describe('stock realtime mappers', () => {
  it.each([null, undefined])('passes through %s for stock stat updates', (current) => {
    expect(
      mergeStockStatMessage(current, {
        symbol: 'AAPL',
        timestamp: '2026-10-29T17:08:00Z',
        price: 232,
        change: 2,
        changePercent: 0.9,
        volume: 1900000,
      }),
    ).toBe(current);
  });

  it.each([null, undefined])('passes through %s for sparkline updates', (current) => {
    expect(
      mergeSparklinePointMessage(current, {
        symbol: 'AAPL',
        timestamp: '2026-10-29T17:08:00Z',
        price: 232,
      }),
    ).toBe(current);
  });

  it('keeps the stock list reference for an older stat', () => {
    const stocks = createStockList();

    expect(
      mergeStockStatMessage(stocks, {
        symbol: 'AAPL',
        timestamp: '2026-10-29T17:06:00Z',
        price: 230,
        change: 1,
        changePercent: 0.4,
        volume: 1800000,
      }),
    ).toBe(stocks);
  });

  it('keeps the stock list reference when neither update symbol is present', () => {
    const stocks = createStockList();
    const statUpdate = mergeStockStatMessage(stocks, {
      symbol: 'MSFT',
      timestamp: '2026-10-29T17:08:00Z',
      price: 500,
      change: 2,
      changePercent: 0.5,
      volume: 200,
    });
    const sparklineUpdate = mergeSparklinePointMessage(stocks, {
      symbol: 'MSFT',
      timestamp: '2026-10-29T17:08:00Z',
      price: 500,
    });

    expect(statUpdate).toBe(stocks);
    expect(sparklineUpdate).toBe(stocks);
  });

  it('replaces a stock stat with a newer message', () => {
    const stocks = createStockList();
    const updated = mergeStockStatMessage(stocks, {
      symbol: 'AAPL',
      timestamp: '2026-10-29T17:08:00Z',
      price: 232,
      change: 2,
      changePercent: 0.9,
      volume: 1900000,
    });

    expect(updated?.[0].stat).toEqual({
      timestamp: new Date('2026-10-29T17:08:00Z'),
      price: 232,
      change: 2,
      changePercent: 0.9,
      volume: 1900000,
    });
  });

  it('applies a stock stat with an equal timestamp', () => {
    const stocks = createStockList();

    const updated = mergeStockStatMessage(stocks, {
      symbol: 'AAPL',
      timestamp,
      price: 232,
      change: 2,
      changePercent: 0.9,
      volume: 1900000,
    });

    expect(updated?.[0].stat.price).toBe(232);
  });

  it('replaces a sparkline point with an equal timestamp', () => {
    const stocks = createStockList();

    const updated = mergeSparklinePointMessage(stocks, {
      symbol: 'AAPL',
      timestamp,
      price: 232,
    });

    expect(updated?.[0].sparkline.points).toEqual([{ timestamp: new Date(timestamp), price: 232 }]);
  });

  it('preserves the references of stocks that are not updated', () => {
    const stocks = createStockList();
    const unchangedStock = { ...stocks[0], symbol: 'MSFT' };
    const stocksWithTwo = [stocks[0], unchangedStock];

    const updated = mergeStockStatMessage(stocksWithTwo, {
      symbol: 'AAPL',
      timestamp: '2026-10-29T17:08:00Z',
      price: 232,
      change: 2,
      changePercent: 0.9,
      volume: 1900000,
    });

    expect(updated).not.toBe(stocksWithTwo);
    expect(updated?.[1]).toBe(unchangedStock);
  });

  it('appends a newer sparkline point and drops the oldest beyond 60 points', () => {
    const points = Array.from({ length: 60 }, (_, index) => {
      const pointTimestamp = new Date(Date.parse(timestamp) + index * 60_000).toISOString();
      return { timestamp: pointTimestamp, price: index };
    });
    const stocks = toStockList(
      [{ symbol: 'AAPL', name: 'Apple Inc.' }],
      [
        {
          symbol: 'AAPL',
          timestamp,
          price: 231.42,
          change: 1.87,
          changePercent: 0.81,
          volume: 1843200,
        },
      ],
      [{ symbol: 'AAPL', points }],
    );
    const updated = mergeSparklinePointMessage(stocks, {
      symbol: 'AAPL',
      timestamp: new Date(Date.parse(timestamp) + 60 * 60_000).toISOString(),
      price: 232,
    });

    expect(updated?.[0].sparkline.points).toHaveLength(60);
    expect(updated?.[0].sparkline.points[0]).toEqual({
      timestamp: new Date(Date.parse(timestamp) + 60_000),
      price: 1,
    });
    expect(updated?.[0].sparkline.points[59]).toEqual({
      timestamp: new Date(Date.parse(timestamp) + 60 * 60_000),
      price: 232,
    });
  });

  it('ignores a sparkline point older than the current snapshot', () => {
    const stocks = createStockList();
    const updated = mergeSparklinePointMessage(stocks, {
      symbol: 'AAPL',
      timestamp: '2026-10-29T17:06:00Z',
      price: 230,
    });

    expect(updated).toBe(stocks);
  });
});
