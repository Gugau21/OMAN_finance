import { describe, expect, it } from 'vitest';
import { toMarketStatus, mergeMarketStatusMessage } from '../mappers/marketMapper';

describe('toMarketStatus', () => {
  it('converts DTO timestamp strings into Dates in the UI model', () => {
    const result = toMarketStatus({
      timestamp: '2026-10-29T13:08:00-04:00',
      isOpen: true,
      nextOpen: '2026-10-30T09:30:00-04:00',
      nextClose: '2026-10-29T16:00:00-04:00',
    });

    expect(result).toEqual({
      timestamp: new Date('2026-10-29T13:08:00-04:00'),
      isOpen: true,
      nextOpen: new Date('2026-10-30T09:30:00-04:00'),
      nextClose: new Date('2026-10-29T16:00:00-04:00'),
    });
  });
});

describe('mergeMarketStatusMessage', () => {
  const message = {
    timestamp: '2026-10-29T13:09:00-04:00',
    isOpen: false,
    nextOpen: '2026-10-30T09:30:00-04:00',
    nextClose: '2026-10-30T16:00:00-04:00',
  };
  const current = toMarketStatus({
    ...message,
    timestamp: '2026-10-29T13:08:00-04:00',
    isOpen: true,
  });

  it('keeps undefined and null', () => {
    expect(mergeMarketStatusMessage(undefined, message)).toBeUndefined();
    expect(mergeMarketStatusMessage(null, message)).toBeNull();
  });
  it('ignores an older message (same reference)', () => {
    const older = { ...message, timestamp: '2026-10-29T13:07:00-04:00' };
    expect(mergeMarketStatusMessage(current, older)).toBe(current);
  });
  it('applies a message with an equal timestamp', () => {
    const equal = { ...message, timestamp: '2026-10-29T13:08:00-04:00' };
    expect(mergeMarketStatusMessage(current, equal).isOpen).toBe(false);
  });
  it('applies a newer message without mutating current', () => {
    const result = mergeMarketStatusMessage(current, message);
    expect(result).toEqual(toMarketStatus(message));
    expect(current.isOpen).toBe(true);
  });
});
