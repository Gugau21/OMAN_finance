import type { GetMarketStatusResponse } from '../api/marketStatusDto';
import type { MarketStatus } from '../model/market';
import type { MarketStatusMessage } from '../realtime/marketMessageParser';

export function toMarketStatus(dto: GetMarketStatusResponse | MarketStatusMessage): MarketStatus {
  return {
    timestamp: new Date(dto.timestamp),
    isOpen: dto.isOpen,
    nextOpen: new Date(dto.nextOpen),
    nextClose: new Date(dto.nextClose),
  };
}

export function mergeMarketStatusMessage(
  current: MarketStatus,
  message: MarketStatusMessage,
): MarketStatus;
export function mergeMarketStatusMessage(
  current: MarketStatus | null | undefined,
  message: MarketStatusMessage,
): MarketStatus | null | undefined;
export function mergeMarketStatusMessage(
  current: MarketStatus | null | undefined,
  message: MarketStatusMessage,
): MarketStatus | null | undefined {
  if (!current) return current;
  return current.timestamp.getTime() > Date.parse(message.timestamp)
    ? current
    : toMarketStatus(message);
}
