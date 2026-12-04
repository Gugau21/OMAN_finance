import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import type { IMessage } from '@stomp/stompjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { StompMessageHandler } from '../../../lib/realtime/stompClient';
import { useStockDetail } from '../hooks/useStockDetail';

const { apiMocks, onStompConnectedMock, subscribeToTopicMock } = vi.hoisted(() => ({
  apiMocks: {
    getStockCandles: vi.fn(),
    getStockStatResponse: vi.fn(),
  },
  onStompConnectedMock: vi.fn(),
  subscribeToTopicMock: vi.fn(),
}));

vi.mock('../../../data/dataSource', () => ({
  getConfiguredDataSource: () => 'real',
}));

vi.mock('../api/StockDetailApi', () => apiMocks);

vi.mock('../../../lib/realtime/subscriptions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../lib/realtime/subscriptions')>();
  return {
    ...actual,
    onStompConnected: onStompConnectedMock,
    subscribeToTopic: subscribeToTopicMock,
  };
});

type StockDetailResponses = {
  stat: {
    symbol: string;
    timestamp: string;
    price: number;
    change: number;
    changePercent: number;
    volume: number;
  };
  candles: {
    symbol: string;
    candles: Array<{
      timestamp: string;
      open: number;
      high: number;
      low: number;
      close: number;
      volume: number;
    }>;
  };
};

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((resolvePromise) => {
    resolve = resolvePromise;
  });
  return { promise, resolve };
}

describe('useStockDetail', () => {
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

  it('is not pending when no symbol is provided', () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const wrapper = ({ children }: PropsWithChildren) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(() => useStockDetail(''), { wrapper });

    expect(result.current.isPending).toBe(false);
  });

  it('replays stat and candle messages received during the initial fetch', async () => {
    const stat = deferred<StockDetailResponses['stat'] | null>();
    const candles = deferred<StockDetailResponses['candles'] | null>();
    apiMocks.getStockStatResponse.mockReturnValue(stat.promise);
    apiMocks.getStockCandles.mockReturnValue(candles.promise);

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const wrapper = ({ children }: PropsWithChildren) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useStockDetail('AAPL'), { wrapper });
    await waitFor(() => {
      expect(apiMocks.getStockStatResponse).toHaveBeenCalledOnce();
      expect(apiMocks.getStockCandles).toHaveBeenCalledOnce();
    });

    const statHandler = topicHandlers.get('/topic/stocks/AAPL/stat');
    const candleHandler = topicHandlers.get('/topic/stocks/AAPL/candles');
    if (!statHandler || !candleHandler) {
      throw new Error('Expected the stock detail topics to be subscribed');
    }

    act(() => {
      statHandler({
        body: JSON.stringify({
          symbol: 'AAPL',
          timestamp: '2026-10-29T17:09:00Z',
          price: 232,
          change: 2,
          changePercent: 0.9,
          volume: 1900000,
        }),
      } as IMessage);
      candleHandler({
        body: JSON.stringify({
          symbol: 'AAPL',
          timestamp: '2026-10-29T17:09:00Z',
          open: 232,
          high: 235,
          low: 231,
          close: 234,
          volume: 200,
        }),
      } as IMessage);
    });

    const restResponses: StockDetailResponses = {
      stat: {
        symbol: 'AAPL',
        timestamp: '2026-10-29T17:08:00Z',
        price: 231,
        change: 1,
        changePercent: 0.4,
        volume: 1800000,
      },
      candles: {
        symbol: 'AAPL',
        candles: [
          {
            timestamp: '2026-10-29T17:08:00Z',
            open: 230,
            high: 232,
            low: 229,
            close: 231,
            volume: 100,
          },
        ],
      },
    };
    await act(async () => {
      stat.resolve(restResponses.stat);
      candles.resolve(restResponses.candles);
      await Promise.all([stat.promise, candles.promise]);
    });

    await waitFor(() => {
      expect(result.current.data?.stat.price).toBe(232);
      expect(result.current.data?.candles.candles).toHaveLength(2);
      expect(result.current.data?.candles.candles[1].close).toBe(234);
    });
  });
});
