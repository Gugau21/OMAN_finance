import { isRecord, isSymbol } from '../../../lib/validation/guards';
import type { components } from '../../../types/api.generated';
import { isStockStatDto } from '../../../lib/validation/StockStatDto';
import { isPricePointDto } from '../../../lib/validation/SparklineDto';

export type SparklinePointMessage = components['schemas']['PricePoint'] &
  Pick<components['schemas']['Stock'], 'symbol'>;
export type StockStatMessage = components['schemas']['StockStat'];

export function parseSparklinePointMessage(value: unknown): SparklinePointMessage {
  if (!isSparklinePointMessage(value)) {
    throw new Error('Sparkline point message has an invalid shape');
  }

  return value;
}

export function parseStockStatMessage(value: unknown): StockStatMessage {
  if (!isStockStatDto(value)) {
    throw new Error('Stock stat message has an invalid shape');
  }

  return value;
}

function isSparklinePointMessage(value: unknown): value is SparklinePointMessage {
  return isRecord(value) && isSymbol(value.symbol) && isPricePointDto(value);
}
