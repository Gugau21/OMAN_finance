import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import type { IMessage } from '@stomp/stompjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { StompMessageHandler } from '../../../lib/realtime/stompClient';
import { useMarketStatus } from '../hooks/useMarketStatus';

const { getMarketStatusMock, onStompConnectedMock, subscribeToTopicMock } = vi.hoisted(() => ({
  getMarketStatusMock: vi.fn(),
  onStompConnectedMock: vi.fn(),
  subscribeToTopicMock: vi.fn(),
}));

vi.mock('../../../data/dataSource', () => ({
  getConfiguredDataSource: () => 'real',
}));

vi.mock('../api/marketApi', () => ({
  getMarketStatus: getMarketStatusMock,
}));

vi.mock('../../../lib/realtime/subscriptions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../lib/realtime/subscriptions')>();
  return {
    ...actual,
    onStompConnected: onStompConnectedMock,
    subscribeToTopic: subscribeToTopicMock,
  };
});

type MarketStatusDto = {
  timestamp: string;
  isOpen: boolean;
  nextOpen: string;
  nextClose: string;
};

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((resolvePromise) => {
    resolve = resolvePromise;
  });
  return { promise, resolve };
}

describe('useMarketStatus realtime integration', () => {
  let topicHandlers: Map<string, StompMessageHandler>;

  beforeEach(() => {
    topicHandlers = new Map();
    getMarketStatusMock.mockReset();
    onStompConnectedMock.mockReset();
    subscribeToTopicMock.mockReset();
    subscribeToTopicMock.mockImplementation((destination: string, handler: StompMessageHandler) => {
      topicHandlers.set(destination, handler);
      return vi.fn(() => topicHandlers.delete(destination));
    });
  });

  it('replays a message received during the initial fetch over the REST snapshot', async () => {
    const response = deferred<MarketStatusDto | null>();
    getMarketStatusMock.mockReturnValue(response.promise);
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const wrapper = ({ children }: PropsWithChildren) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(() => useMarketStatus(), { wrapper });
    await waitFor(() => expect(getMarketStatusMock).toHaveBeenCalledOnce());

    const handler = topicHandlers.get('/topic/market/status');
    if (!handler) {
      throw new Error('Expected the market status topic to be subscribed');
    }

    act(() => {
      handler({
        body: JSON.stringify({
          timestamp: '2026-10-29T17:09:00Z',
          isOpen: false,
          nextOpen: '2026-10-30T13:30:00Z',
          nextClose: '2026-10-29T20:00:00Z',
        }),
      } as IMessage);
    });

    const restSnapshot: MarketStatusDto = {
      timestamp: '2026-10-29T17:08:00Z',
      isOpen: true,
      nextOpen: '2026-10-30T13:30:00Z',
      nextClose: '2026-10-29T20:00:00Z',
    };
    await act(async () => {
      response.resolve(restSnapshot);
      await response.promise;
    });

    await waitFor(() => {
      expect(result.current.data?.isOpen).toBe(false);
      expect(result.current.data?.timestamp).toEqual(new Date('2026-10-29T17:09:00Z'));
    });
  });
});
