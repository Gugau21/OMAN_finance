import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { useState, type PropsWithChildren } from 'react';
import type { IMessage } from '@stomp/stompjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { StompMessageHandler } from './stompClient';
import { useMessageBuffer } from './useMessageBuffer';
import { useRealtimeTopic } from './useRealtimeTopic';

const { subscribeToTopicMock } = vi.hoisted(() => ({
  subscribeToTopicMock: vi.fn(),
}));

vi.mock('./subscriptions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./subscriptions')>();
  return { ...actual, subscribeToTopic: subscribeToTopicMock };
});

type TestMessage = { timestamp: string; value: number };
type TestData = { timestamp: string; value: number };

const queryKey = ['realtime-test'] as const;
let messageHandler: StompMessageHandler | undefined;
const unsubscribeMocks: Array<() => void> = [];

function createWrapper(queryClient: QueryClient) {
  return ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}

function parseTestMessage(value: unknown): TestMessage {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('timestamp' in value) ||
    typeof value.timestamp !== 'string' ||
    !('value' in value) ||
    typeof value.value !== 'number'
  ) {
    throw new Error('Invalid test message');
  }

  return { timestamp: value.timestamp, value: value.value };
}

function mergeTestMessage(
  current: TestData | null | undefined,
  update: TestMessage,
): TestData | null | undefined {
  if (current && Date.parse(update.timestamp) < Date.parse(current.timestamp)) {
    return current;
  }
  return update;
}

describe('useRealtimeTopic', () => {
  beforeEach(() => {
    messageHandler = undefined;
    unsubscribeMocks.length = 0;
    subscribeToTopicMock.mockReset();
    subscribeToTopicMock.mockImplementation(
      (_destination: string, handler: StompMessageHandler) => {
        messageHandler = handler;
        const unsubscribe = vi.fn();
        unsubscribeMocks.push(unsubscribe);
        return unsubscribe;
      },
    );
  });

  it('buffers only the newest message and merges updates into the cache', () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData<TestData>(queryKey, {
      timestamp: '2026-10-29T17:08:00Z',
      value: 1,
    });

    const { result, rerender } = renderHook(
      () => {
        const buffer = useMessageBuffer<TestMessage>();
        const [realtimeError, setRealtimeError] = useState<Error | null>(
          new Error('previous error'),
        );
        const onMessage = vi.fn(() => setRealtimeError(null));

        useRealtimeTopic<TestData, TestMessage>({
          enabled: true,
          destination: '/topic/test',
          queryKey,
          parseMessage: (value) => parseTestMessage(value),
          buffer,
          mergeMessage: (current, update) => mergeTestMessage(current, update),
          onError: (error) => setRealtimeError(error),
          onMessage,
        });

        return { realtimeError, buffer, onMessage };
      },
      { wrapper: createWrapper(queryClient) },
    );

    const firstRenderOnMessage = result.current.onMessage;
    rerender();
    expect(subscribeToTopicMock).toHaveBeenCalledTimes(1);
    const latestOnMessage = result.current.onMessage;
    expect(messageHandler).toBeDefined();
    const handler = messageHandler;
    if (!handler) {
      throw new Error('Expected the topic handler to be registered');
    }

    act(() => {
      handler({
        body: JSON.stringify({ timestamp: '2026-10-29T17:09:00Z', value: 2 }),
      } as IMessage);
      handler({
        body: JSON.stringify({ timestamp: '2026-10-29T17:08:30Z', value: 3 }),
      } as IMessage);
    });

    expect(result.current.realtimeError).toBeNull();
    expect(firstRenderOnMessage).not.toHaveBeenCalled();
    expect(latestOnMessage).toHaveBeenCalledTimes(2);
    expect([...result.current.buffer.values()]).toEqual([
      {
        timestamp: '2026-10-29T17:09:00Z',
        value: 2,
      },
    ]);
    expect(queryClient.getQueryData(queryKey)).toEqual({
      timestamp: '2026-10-29T17:09:00Z',
      value: 2,
    });
  });

  it('uses the latest inline callback without resubscribing', () => {
    const queryClient = new QueryClient();
    const firstCallback = vi.fn();
    const latestCallback = vi.fn();
    const { rerender } = renderHook(
      ({ callback }: { callback: () => void }) => {
        useRealtimeTopic<TestData, TestMessage>({
          enabled: true,
          destination: '/topic/test',
          queryKey,
          parseMessage: (value) => parseTestMessage(value),
          buffer: useMessageBuffer<TestMessage>(),
          mergeMessage: (current, update) => mergeTestMessage(current, update),
          onError: (error) => {
            throw error;
          },
          onMessage: () => callback(),
        });
      },
      {
        initialProps: { callback: firstCallback },
        wrapper: createWrapper(queryClient),
      },
    );

    rerender({ callback: latestCallback });

    expect(subscribeToTopicMock).toHaveBeenCalledOnce();
    const handler = messageHandler;
    if (!handler) {
      throw new Error('Expected the topic handler to be registered');
    }

    act(() => {
      handler({
        body: JSON.stringify({ timestamp: '2026-10-29T17:09:00Z', value: 2 }),
      } as IMessage);
    });

    expect(firstCallback).not.toHaveBeenCalled();
    expect(latestCallback).toHaveBeenCalledOnce();
  });

  it('reports an invalid message without updating the cache', () => {
    const queryClient = new QueryClient();
    const cachedData = { timestamp: '2026-10-29T17:08:00Z', value: 1 };
    queryClient.setQueryData<TestData>(queryKey, cachedData);
    const onError = vi.fn();

    renderHook(
      () => {
        const buffer = useMessageBuffer<TestMessage>();
        useRealtimeTopic<TestData, TestMessage>({
          enabled: true,
          destination: '/topic/test',
          queryKey,
          parseMessage: parseTestMessage,
          buffer,
          mergeMessage: mergeTestMessage,
          onError,
          onMessage: vi.fn(),
        });
      },
      { wrapper: createWrapper(queryClient) },
    );

    const handler = messageHandler;
    if (!handler) {
      throw new Error('Expected the topic handler to be registered');
    }

    act(() => {
      handler({ body: JSON.stringify({ timestamp: 'invalid' }) } as IMessage);
    });

    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Invalid test message' }),
    );
    expect(queryClient.getQueryData(queryKey)).toBe(cachedData);
  });

  it('does not subscribe while disabled', () => {
    const queryClient = new QueryClient();

    renderHook(
      () =>
        useRealtimeTopic<TestData, TestMessage>({
          enabled: false,
          destination: '/topic/test',
          queryKey,
          parseMessage: parseTestMessage,
          buffer: useMessageBuffer<TestMessage>(),
          mergeMessage: mergeTestMessage,
          onError: vi.fn(),
          onMessage: vi.fn(),
        }),
      { wrapper: createWrapper(queryClient) },
    );

    expect(subscribeToTopicMock).not.toHaveBeenCalled();
  });

  it('unsubscribes when the destination changes and when unmounted', () => {
    const queryClient = new QueryClient();

    const { rerender, unmount } = renderHook(
      ({ destination }: { destination: string }) =>
        useRealtimeTopic<TestData, TestMessage>({
          enabled: true,
          destination,
          queryKey,
          parseMessage: parseTestMessage,
          buffer: useMessageBuffer<TestMessage>(),
          mergeMessage: mergeTestMessage,
          onError: vi.fn(),
          onMessage: vi.fn(),
        }),
      {
        initialProps: { destination: '/topic/first' },
        wrapper: createWrapper(queryClient),
      },
    );

    rerender({ destination: '/topic/second' });

    expect(subscribeToTopicMock).toHaveBeenCalledTimes(2);
    expect(unsubscribeMocks[0]).toHaveBeenCalledOnce();

    unmount();
    expect(unsubscribeMocks[1]).toHaveBeenCalledOnce();
  });
});
