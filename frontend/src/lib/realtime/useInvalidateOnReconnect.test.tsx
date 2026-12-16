import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { StompConnectionHandler } from './stompClient';
import { useInvalidateOnReconnect } from './useInvalidateOnReconnect';

const { onStompConnectedMock } = vi.hoisted(() => ({
  onStompConnectedMock: vi.fn(),
}));

vi.mock('./subscriptions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./subscriptions')>();
  return { ...actual, onStompConnected: onStompConnectedMock };
});

const connectionHandlers: StompConnectionHandler[] = [];
const unsubscribeMocks: Array<() => void> = [];

describe('useInvalidateOnReconnect', () => {
  beforeEach(() => {
    connectionHandlers.length = 0;
    unsubscribeMocks.length = 0;
    onStompConnectedMock.mockReset();
    onStompConnectedMock.mockImplementation((handler: StompConnectionHandler) => {
      connectionHandlers.push(handler);
      const unsubscribe = vi.fn();
      unsubscribeMocks.push(unsubscribe);
      return unsubscribe;
    });
  });

  it('only invalidates on reconnect and uses the latest query key while enabled', () => {
    const queryClient = new QueryClient();
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries');
    const wrapper = ({ children }: PropsWithChildren) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const firstKey: readonly unknown[] = ['first'];
    const latestKey: readonly unknown[] = ['latest'];
    const { rerender } = renderHook(
      ({ enabled, queryKey }: { enabled: boolean; queryKey: readonly unknown[] }) =>
        useInvalidateOnReconnect(queryKey, enabled),
      {
        initialProps: { enabled: false, queryKey: firstKey },
        wrapper,
      },
    );

    expect(onStompConnectedMock).not.toHaveBeenCalled();

    rerender({ enabled: true, queryKey: firstKey });
    expect(onStompConnectedMock).toHaveBeenCalledOnce();
    act(() => connectionHandlers[0](false));
    expect(invalidateQueries).not.toHaveBeenCalled();

    rerender({ enabled: true, queryKey: latestKey });
    expect(unsubscribeMocks[0]).toHaveBeenCalledOnce();
    expect(onStompConnectedMock).toHaveBeenCalledTimes(2);

    act(() => connectionHandlers[1](true));
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: latestKey });

    rerender({ enabled: false, queryKey: latestKey });
    expect(unsubscribeMocks[1]).toHaveBeenCalledOnce();
  });
});
