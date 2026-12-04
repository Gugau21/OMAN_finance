import type { ChartCandle } from '../../../components/charts/model/chartTypes';
import type { CandleDto } from '../../../lib/validation/StockCandlesDto';
import type { StockStatDto } from '../../../lib/validation/StockStatDto';
import type { Sparkline, StockDetail, StockStat } from '../model/stock_detail';
import type { GetStockCandlesResponse, GetStockStatResponse } from '../api/StockDetailApiDto';
import type { StockCandleMessage, StockStatMessage } from '../realtime/stockDetailMessageParser';

export function toStockDetail(
  stat: GetStockStatResponse,
  candles: GetStockCandlesResponse,
): StockDetail {
  if (stat.symbol !== candles.symbol) {
    throw new Error('toStockDetail stats and candles have different symbol');
  }
  const chartCandles = candles.candles.map(toCandle);
  return {
    symbol: stat.symbol,
    stat: toStockStat(stat),
    sparkline: toSparkline(chartCandles),
    candles: { candles: chartCandles },
  };
}

export function mergeStockStatMessage(current: StockDetail, message: StockStatMessage): StockDetail;
export function mergeStockStatMessage(
  current: StockDetail | null | undefined,
  message: StockStatMessage,
): StockDetail | null | undefined;
export function mergeStockStatMessage(
  current: StockDetail | null | undefined,
  message: StockStatMessage,
): StockDetail | null | undefined {
  if (!current) {
    return current;
  }
  if (current.symbol !== message.symbol) {
    return current;
  }
  const timestamp = new Date(message.timestamp);

  if (timestamp.getTime() < current.stat.timestamp.getTime()) {
    return current;
  }

  return { ...current, stat: toStockStat(message) };
}

export function mergeStockCandleMessage(
  current: StockDetail,
  message: StockCandleMessage,
): StockDetail;
export function mergeStockCandleMessage(
  current: StockDetail | null | undefined,
  message: StockCandleMessage,
): StockDetail | null | undefined;
export function mergeStockCandleMessage(
  current: StockDetail | null | undefined,
  message: StockCandleMessage,
): StockDetail | null | undefined {
  if (!current) {
    return current;
  }
  if (current.symbol !== message.symbol) {
    return current;
  }
  const candle = toCandle(message);

  const candles = current.candles.candles;
  const lastTimestamp = candles[candles.length - 1]?.timestamp.getTime();
  if (lastTimestamp !== undefined && candle.timestamp.getTime() < lastTimestamp) {
    return current;
  }

  const updatedCandles = candles
    .filter((point) => point.timestamp.getTime() !== candle.timestamp.getTime())
    .concat(candle)
    .slice(-60);

  return {
    ...current,
    candles: { candles: updatedCandles },
    sparkline: toSparkline(updatedCandles),
  };
}

function toStockStat(dto: StockStatDto): StockStat {
  return {
    price: dto.price,
    change: dto.change,
    changePercent: dto.changePercent,
    volume: dto.volume,
    timestamp: new Date(dto.timestamp),
  };
}

function toCandle(dto: CandleDto): ChartCandle {
  return {
    timestamp: new Date(dto.timestamp),
    open: dto.open,
    high: dto.high,
    low: dto.low,
    close: dto.close,
    volume: dto.volume,
  };
}

function toSparkline(candles: ChartCandle[]): Sparkline {
  return {
    points: candles.map((candle) => ({
      timestamp: candle.timestamp,
      price: candle.close,
      volume: candle.volume,
    })),
  };
}
