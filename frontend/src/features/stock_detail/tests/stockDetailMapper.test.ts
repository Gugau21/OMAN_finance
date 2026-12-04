import { describe, expect, it } from 'vitest';
import {
  mergeStockCandleMessage,
  mergeStockStatMessage,
  toStockDetail,
} from '../mappers/stockDetailMapper';
import type { StockDetail } from '../model/stock_detail';

function createStockDetail(): StockDetail {
  return {
    symbol: 'AAPL',
    stat: {
      timestamp: new Date('2026-10-29T17:08:00Z'),
      price: 232,
      change: 1,
      changePercent: 0.4,
      volume: 100,
    },
    sparkline: { points: [] },
    candles: { candles: [] },
  };
}

function createCandle(timestamp: Date, close: number) {
  return {
    timestamp,
    open: close - 1,
    high: close + 1,
    low: close - 2,
    close,
    volume: close * 10,
  };
}

function createStatMessage(timestamp: string, price: number) {
  return {
    symbol: 'AAPL',
    timestamp,
    price,
    change: 1,
    changePercent: 0.4,
    volume: 100,
  };
}

function createCandleMessage(timestamp: string, close: number) {
  return {
    symbol: 'AAPL',
    timestamp,
    open: close - 1,
    high: close + 1,
    low: close - 2,
    close,
    volume: close * 10,
  };
}

describe('mergeStockStatMessage', () => {
  it.each([null, undefined])('passes through %s current data', (current) => {
    expect(mergeStockStatMessage(current, createStatMessage('2026-10-29T17:09:00Z', 234))).toBe(
      current,
    );
  });

  it('keeps the current stock unchanged when the message symbol differs', () => {
    const stock = createStockDetail();

    const result = mergeStockStatMessage(stock, {
      ...createStatMessage('2026-10-29T17:09:00Z', 500),
      symbol: 'MSFT',
    });

    expect(result).toBe(stock);
  });

  it('keeps the current stock reference for an older stat', () => {
    const stock = createStockDetail();

    expect(mergeStockStatMessage(stock, createStatMessage('2026-10-29T17:07:00Z', 230))).toBe(
      stock,
    );
  });

  it.each(['2026-10-29T17:08:00Z', '2026-10-29T17:09:00Z'])(
    'applies a stat with an equal or newer timestamp (%s)',
    (timestamp) => {
      const stock = createStockDetail();

      const result = mergeStockStatMessage(stock, createStatMessage(timestamp, 234));

      expect(result).not.toBe(stock);
      expect(result.stat).toEqual({
        timestamp: new Date(timestamp),
        price: 234,
        change: 1,
        changePercent: 0.4,
        volume: 100,
      });
    },
  );
});

describe('mergeStockCandleMessage', () => {
  it.each([null, undefined])('passes through %s current data', (current) => {
    expect(mergeStockCandleMessage(current, createCandleMessage('2026-10-29T17:09:00Z', 234))).toBe(
      current,
    );
  });

  it('maps realtime candles without copying the message symbol', () => {
    const stock = createStockDetail();
    const result = mergeStockCandleMessage(stock, {
      symbol: 'AAPL',
      timestamp: '2026-10-29T17:09:00Z',
      open: 232,
      high: 235,
      low: 231,
      close: 234,
      volume: 200,
    });
    const candle = result.candles.candles[0];

    expect(candle).toEqual({
      timestamp: new Date('2026-10-29T17:09:00Z'),
      open: 232,
      high: 235,
      low: 231,
      close: 234,
      volume: 200,
    });
    expect(candle).not.toHaveProperty('symbol');
    expect(result.sparkline.points).toEqual([
      {
        timestamp: candle.timestamp,
        price: candle.close,
        volume: candle.volume,
      },
    ]);
    expect(result.sparkline.points[0].timestamp).toBe(candle.timestamp);
  });

  it('keeps the current stock unchanged when the message symbol differs', () => {
    const stock = createStockDetail();

    const result = mergeStockCandleMessage(stock, {
      symbol: 'MSFT',
      timestamp: '2026-10-29T17:09:00Z',
      open: 500,
      high: 510,
      low: 490,
      close: 505,
      volume: 200,
    });

    expect(result).toBe(stock);
  });

  it('keeps the current stock unchanged when the candle is older than the snapshot', () => {
    const stock: StockDetail = {
      ...createStockDetail(),
      candles: {
        candles: [
          {
            timestamp: new Date('2026-10-29T17:08:00Z'),
            open: 230,
            high: 233,
            low: 229,
            close: 232,
            volume: 100,
          },
        ],
      },
    };

    const result = mergeStockCandleMessage(stock, {
      symbol: 'AAPL',
      timestamp: '2026-10-29T17:07:00Z',
      open: 229,
      high: 231,
      low: 228,
      close: 230,
      volume: 80,
    });

    expect(result).toBe(stock);
  });

  it('replaces a candle with an equal timestamp', () => {
    const timestamp = new Date('2026-10-29T17:08:00Z');
    const stock: StockDetail = {
      ...createStockDetail(),
      candles: { candles: [createCandle(timestamp, 232)] },
    };

    const result = mergeStockCandleMessage(
      stock,
      createCandleMessage(timestamp.toISOString(), 234),
    );

    expect(result.candles.candles).toHaveLength(1);
    expect(result.candles.candles[0].close).toBe(234);
    expect(result.candles.candles[0].timestamp).toEqual(timestamp);
  });

  it('appends a newer candle to existing candles and rebuilds the sparkline', () => {
    const firstCandle = createCandle(new Date('2026-10-29T17:08:00Z'), 232);
    const stock: StockDetail = {
      ...createStockDetail(),
      candles: { candles: [firstCandle] },
    };

    const result = mergeStockCandleMessage(stock, createCandleMessage('2026-10-29T17:09:00Z', 234));

    expect(result.candles.candles).toHaveLength(2);
    expect(result.candles.candles[0]).toBe(firstCandle);
    expect(result.candles.candles[1].close).toBe(234);
    expect(result.sparkline.points).toEqual(
      result.candles.candles.map((candle) => ({
        timestamp: candle.timestamp,
        price: candle.close,
        volume: candle.volume,
      })),
    );
  });

  it('keeps at most 60 candles when appending', () => {
    const candles = Array.from({ length: 60 }, (_, index) =>
      createCandle(new Date(Date.parse('2026-10-29T16:00:00Z') + index * 60_000), index),
    );
    const stock: StockDetail = {
      ...createStockDetail(),
      candles: { candles },
    };

    const result = mergeStockCandleMessage(stock, createCandleMessage('2026-10-29T17:00:00Z', 234));

    expect(result.candles.candles).toHaveLength(60);
    expect(result.candles.candles[0]).toBe(candles[1]);
    expect(result.candles.candles[59].close).toBe(234);
  });
});

describe('toStockDetail', () => {
  it('uses the same candle mapping for candles and sparkline', () => {
    const timestamp = '2026-10-29T17:09:00Z';
    const detail = toStockDetail(
      {
        symbol: 'AAPL',
        timestamp,
        price: 234,
        change: 2,
        changePercent: 0.9,
        volume: 200,
      },
      {
        symbol: 'AAPL',
        candles: [
          {
            timestamp,
            open: 232,
            high: 235,
            low: 231,
            close: 234,
            volume: 200,
          },
        ],
      },
    );
    const candle = detail.candles.candles[0];

    expect(detail.sparkline.points).toEqual([
      {
        timestamp: candle.timestamp,
        price: candle.close,
        volume: candle.volume,
      },
    ]);
    expect(detail.sparkline.points[0].timestamp).toBe(candle.timestamp);
  });

  it('throws when the stat and candle symbols differ', () => {
    expect(() =>
      toStockDetail(
        {
          symbol: 'AAPL',
          timestamp: '2026-10-29T17:09:00Z',
          price: 234,
          change: 2,
          changePercent: 0.9,
          volume: 200,
        },
        { symbol: 'MSFT', candles: [] },
      ),
    ).toThrow('toStockDetail stats and candles have different symbol');
  });
});
