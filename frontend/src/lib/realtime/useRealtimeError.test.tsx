import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useRealtimeError } from './useRealtimeError';

describe('useRealtimeError', () => {
  it('prefers the query error over the realtime error', () => {
    const refetch = vi.fn().mockResolvedValue({});
    const realtimeError = new Error('realtime error');
    const queryError = new Error('query error');
    const initialProps: { error: Error | null } = { error: null };
    const { result, rerender } = renderHook(
      ({ error }: { error: Error | null }) => useRealtimeError({ error, refetch }),
      { initialProps },
    );

    act(() => {
      result.current.reportError(realtimeError);
    });
    expect(result.current.error).toBe(realtimeError);

    rerender({ error: queryError });
    expect(result.current.error).toBe(queryError);

    rerender({ error: null });
    expect(result.current.error).toBe(realtimeError);
  });

  it('clears the realtime error and refetches on retry', async () => {
    const refetch = vi.fn().mockResolvedValue({});
    const { result } = renderHook(() => useRealtimeError({ error: null, refetch }));

    act(() => {
      result.current.reportError(new Error('realtime error'));
    });

    await act(async () => {
      await result.current.retry();
    });

    expect(result.current.error).toBeNull();
    expect(refetch).toHaveBeenCalledOnce();
  });
});
