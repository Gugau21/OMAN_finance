import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import type { IMessage } from '@stomp/stompjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { StompMessageHandler } from '../../../lib/realtime/stompClient';
import { useStockList } from '../hooks/useStockList';

const { apiMocks, onStompConnectedMock, subscribeToTopicMock } = vi.hoisted(() => ({
  apiMocks: {
    getStocks: vi.fn(),
    getStockStats: vi.fn(),
    getSparklines: vi.fn(),
  },
  onStompConnectedMock: vi.fn(),
  subscribeToTopicMock: vi.fn(),
}));

vi.mock('../../../data/dataSource', () => ({
  getConfiguredDataSource: () => 'real',
}));

vi.mock('../api/stocksApi', () => apiMocks);

vi.mock('../../../lib/realtime/subscriptions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../lib/realtime/subscriptions')>();
  return {
    ...actual,
    onStompConnected: onStompConnectedMock,
    subscribeToTopic: subscribeToTopicMock,
  };
});

type StockListResponses = {
  stocks: Array<{ symbol: string; name: string }>;
  stats: Array<{
    symbol: string;
    timestamp: string;
    price: number;
    change: number;
    changePercent: number;
    volume: number;
  }>;
  sparklines: Array<{
    symbol: string;
    points: Array<{ timestamp: string; price: number }>;
  }>;
};

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((resolvePromise) => {
    resolve = resolvePromise;
  });
  return { promise, resolve };
}

describe('useStockList realtime integration', () => {
  let topicHandlers: Map<string, StompMessageHandler>;

  beforeEach(() => {
    topicHandlers = new Map();
    Object.values(apiMocks).forEach((mock) => mock.mockReset());
    onStompConnectedMock.mockReset();
    subscribeToTopicMock.mockReset();
    subscribeToTopicMock.mockImplementation((destination: string, handler: StompMessageHandler) => {
      topicHandlers.set(destination, handler);
      return vi.fn(() => topicHandlers.delete(destination));
    });
  });

  it('replays a message received during the initial fetch over the REST snapshot', async () => {
    const stocks = deferred<StockListResponses['stocks'] | null>();
    const stats = deferred<StockListResponses['stats'] | null>();
    const sparklines = deferred<StockListResponses['sparklines'] | null>();
    apiMocks.getStocks.mockReturnValue(stocks.promise);
    apiMocks.getStockStats.mockReturnValue(stats.promise);
    apiMocks.getSparklines.mockReturnValue(sparklines.promise);

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const wrapper = ({ children }: PropsWithChildren) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useStockList(), { wrapper });
    await waitFor(() => {
      expect(apiMocks.getStocks).toHaveBeenCalledOnce();
      expect(apiMocks.getStockStats).toHaveBeenCalledOnce();
      expect(apiMocks.getSparklines).toHaveBeenCalledOnce();
    });

    const handler = topicHandlers.get('/topic/stocks/stat');
    if (!handler) {
      throw new Error('Expected the stock stats topic to be subscribed');
    }

    act(() => {
      handler({
        body: JSON.stringify({
          symbol: 'AAPL',
          timestamp: '2026-10-29T17:09:00Z',
          price: 232,
          change: 2,
          changePercent: 0.9,
          volume: 1900000,
        }),
      } as IMessage);
    });

    const restResponses: StockListResponses = {
      stocks: [{ symbol: 'AAPL', name: 'Apple Inc.' }],
      stats: [
        {
          symbol: 'AAPL',
          timestamp: '2026-10-29T17:08:00Z',
          price: 231,
          change: 1,
          changePercent: 0.4,
          volume: 1800000,
        },
      ],
      sparklines: [
        {
          symbol: 'AAPL',
          points: [{ timestamp: '2026-10-29T17:08:00Z', price: 231 }],
        },
      ],
    };
    await act(async () => {
      stocks.resolve(restResponses.stocks);
      stats.resolve(restResponses.stats);
      sparklines.resolve(restResponses.sparklines);
      await Promise.all([stocks.promise, stats.promise, sparklines.promise]);
    });

    await waitFor(() => {
      expect(result.current.data?.[0].stat.price).toBe(232);
      expect(result.current.data?.[0].stat.timestamp).toEqual(new Date('2026-10-29T17:09:00Z'));
    });
  });
});
