import { isMarketStatusDto, type MarketStatusDto } from '../../../lib/validation/MarketStatusDto';

export type MarketStatusMessage = MarketStatusDto;

export function parseMarketStatusMessage(value: unknown): MarketStatusMessage {
  if (!isMarketStatusDto(value)) {
    throw new Error('MarketStatus message has an invalid shape');
  }

  return value;
}
