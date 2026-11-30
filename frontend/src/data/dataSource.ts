export type DataSource = 'mock' | 'real';
const DATA_SOURCES = ['mock', 'real'] as const;

const globalDataSource: DataSource = isDataSource(import.meta.env.VITE_DATA_SOURCE)
  ? import.meta.env.VITE_DATA_SOURCE
  : 'mock';
const dataSourceEndpointOverrides = {
  marketStatus: import.meta.env.VITE_MOCK_MARKET_STATUS,
  stocks: import.meta.env.VITE_MOCK_STOCKS,
  sparklines: import.meta.env.VITE_MOCK_SPARKLINES,
  stockStats: import.meta.env.VITE_MOCK_STOCK_STATS,
  stockStat: import.meta.env.VITE_MOCK_STOCK_STAT,
  stockCandles: import.meta.env.VITE_MOCK_STOCK_CANDLES,
};

export type MockScenario = 'success' | 'empty' | 'error' | 'loading';
const MOCK_SCENARIOS = ['success', 'empty', 'error', 'loading'] as const;

const globalScenario: MockScenario = isMockScenario(import.meta.env.VITE_DATA_SCENARIO)
  ? import.meta.env.VITE_DATA_SCENARIO
  : 'success';
const scenarioEndpointOverrides: Record<DataEndpoint, unknown> = {
  marketStatus: import.meta.env.VITE_MARKET_STATUS_SCENARIO,
  stocks: import.meta.env.VITE_STOCKS_SCENARIO,
  sparklines: import.meta.env.VITE_SPARKLINES_SCENARIO,
  stockStats: import.meta.env.VITE_STOCK_STATS_SCENARIO,
  stockStat: import.meta.env.VITE_STOCK_STAT_SCENARIO,
  stockCandles: import.meta.env.VITE_STOCK_CANDLES_SCENARIO,
};

export type DataEndpoint =
  'marketStatus' | 'stocks' | 'sparklines' | 'stockStats' | 'stockStat' | 'stockCandles';

export type DataOptions = {
  source?: DataSource;
  scenario?: MockScenario;
  signal?: AbortSignal;
};

export function getConfiguredDataSource(endpoint: DataEndpoint): DataSource {
  const endpointOverride = dataSourceEndpointOverrides[endpoint];
  if (isDataSource(endpointOverride)) {
    return endpointOverride;
  }

  return globalDataSource;
}

export function getConfiguredScenario(endpoint: DataEndpoint): MockScenario {
  const endpointOverride = scenarioEndpointOverrides[endpoint];
  if (isMockScenario(endpointOverride)) {
    return endpointOverride;
  }

  return globalScenario;
}

export function waitForever(signal?: AbortSignal): Promise<never> {
  return new Promise((_, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Mock request aborted', 'AbortError'));
      return;
    }

    signal?.addEventListener(
      'abort',
      () => reject(new DOMException('Mock request aborted', 'AbortError')),
      { once: true },
    );
  });
}

function isMockScenario(value: unknown): value is MockScenario {
  return typeof value === 'string' && (MOCK_SCENARIOS as readonly string[]).includes(value);
}

function isDataSource(value: unknown): value is DataSource {
  return typeof value === 'string' && (DATA_SOURCES as readonly string[]).includes(value);
}
