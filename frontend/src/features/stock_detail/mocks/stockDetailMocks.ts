import { type MockScenario, getConfiguredScenario, waitForever } from '../../../data/dataSource';
import type { GetStockCandlesResponse, GetStockStatResponse } from '../api/StockDetailApiDto';

const mockStockStats: Record<string, GetStockStatResponse> = {
  AAPL: {
    symbol: 'AAPL',
    timestamp: '2026-10-29T17:07:00Z',
    price: 231.42,
    change: 1.87,
    changePercent: 0.81,
    volume: 1843200,
  },
  MSFT: {
    symbol: 'MSFT',
    timestamp: '2026-10-29T17:07:00Z',
    price: 420.1,
    change: -2.35,
    changePercent: -0.56,
    volume: 1264800,
  },
  NVDA: {
    symbol: 'NVDA',
    timestamp: '2026-10-29T17:07:00Z',
    price: 145.75,
    change: 3.12,
    changePercent: 2.19,
    volume: 2389100,
  },
};

function findMockStockStat(symbol: string): GetStockStatResponse | undefined {
  return mockStockStats[symbol.trim().toUpperCase()];
}

export function getMockStockCandles(
  symbol: string,
  scenario: MockScenario = getConfiguredScenario('stockCandles'),
  signal?: AbortSignal,
): Promise<GetStockCandlesResponse | null> {
  if (scenario === 'empty') return Promise.resolve(null);
  if (scenario === 'error') {
    return Promise.reject(new Error('Stock candles mock request failed'));
  }
  if (scenario === 'loading') return waitForever(signal);

  const normalizedSymbol = symbol.trim().toUpperCase();
  const stat = findMockStockStat(normalizedSymbol);
  const basePrice = stat ? stat.price - 1.42 : 100;

  const candles = Array.from({ length: 60 }, (_, index) => {
    const close = Number((basePrice + index * 0.024).toFixed(2));
    return {
      timestamp: new Date(Date.UTC(2026, 9, 29, 16, index)).toISOString(),
      open: Number((close - 0.1).toFixed(2)),
      high: Number((close + 0.15).toFixed(2)),
      low: Number((close - 0.2).toFixed(2)),
      close,
      volume: 30000 + index * 100,
    };
  });

  return Promise.resolve({ symbol: normalizedSymbol, candles });
}

export function getMockStockStat(
  symbol: string,
  scenario: MockScenario = getConfiguredScenario('stockStat'),
  signal?: AbortSignal,
): Promise<GetStockStatResponse | null> {
  if (scenario === 'empty') return Promise.resolve(null);
  if (scenario === 'error') {
    return Promise.reject(new Error('Stock stat mock request failed'));
  }
  if (scenario === 'loading') return waitForever(signal);

  const normalizedSymbol = symbol.trim().toUpperCase();
  const stat = findMockStockStat(normalizedSymbol);

  if (!stat) {
    return Promise.resolve({
      symbol: normalizedSymbol,
      timestamp: '2026-10-29T17:07:00Z',
      price: 101.42,
      change: 1.42,
      changePercent: 1.42,
      volume: 1000000,
    });
  }

  return Promise.resolve({ ...stat });
}
