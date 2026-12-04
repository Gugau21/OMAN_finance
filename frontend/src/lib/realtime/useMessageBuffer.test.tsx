import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useMessageBuffer } from './useMessageBuffer';

type TestMessage = { symbol: string; value: number };

describe('useMessageBuffer', () => {
  it('stores messages separately by key and clear empties the buffer', () => {
    const { result } = renderHook(() => useMessageBuffer<TestMessage>((message) => message.symbol));

    result.current.set({ symbol: 'AAPL', value: 1 });
    result.current.set({ symbol: 'MSFT', value: 2 });

    expect(result.current.get({ symbol: 'AAPL', value: 0 })).toEqual({
      symbol: 'AAPL',
      value: 1,
    });
    expect(result.current.get({ symbol: 'MSFT', value: 0 })).toEqual({
      symbol: 'MSFT',
      value: 2,
    });
    expect([...result.current.values()]).toHaveLength(2);

    result.current.clear();

    expect([...result.current.values()]).toEqual([]);
    expect(result.current.get({ symbol: 'AAPL', value: 0 })).toBeUndefined();
    expect(result.current.get({ symbol: 'MSFT', value: 0 })).toBeUndefined();
  });

  it('keeps the same buffer when the key callback changes identity', () => {
    const { result, rerender } = renderHook(() =>
      useMessageBuffer<TestMessage>((message) => message.symbol),
    );
    const buffer = result.current;
    buffer.set({ symbol: 'AAPL', value: 1 });

    rerender();

    expect(result.current).toBe(buffer);
    expect(result.current.get({ symbol: 'AAPL', value: 0 })).toEqual({
      symbol: 'AAPL',
      value: 1,
    });

    result.current.set({ symbol: 'MSFT', value: 2 });
    expect([...result.current.values()]).toHaveLength(2);
    result.current.clear();
    expect([...result.current.values()]).toEqual([]);
    expect(result.current.get({ symbol: 'AAPL', value: 0 })).toBeUndefined();
  });
});
