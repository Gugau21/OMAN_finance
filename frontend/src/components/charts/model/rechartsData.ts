// Internal to components/charts: recharts row shapes and the conversions from the
// public chart inputs in ./chartTypes. Features pass ChartPricePoint/ChartCandle and
// never build these rows themselves.
import type { ChartCandle, ChartPricePoint } from './chartTypes';

/** One row of recharts data for the price line chart. `time` is epoch milliseconds. */
export type PriceChartDatum = {
  time: number;
  price: number;
};

/**
 * One row of recharts data for the candle chart. `range` is [low, high] and drives the
 * bar's extent; the shape and tooltip read the OHLC fields from the same row.
 */
export type CandleChartDatum = {
  time: number;
  range: [low: number, high: number];
  open: number;
  high: number;
  low: number;
  close: number;
};

export function toPriceChartData(points: ChartPricePoint[]): PriceChartDatum[] {
  return points.map((point) => ({ time: point.timestamp.getTime(), price: point.price }));
}

export function toCandleChartData(candles: ChartCandle[]): CandleChartDatum[] {
  return candles.map((candle) => ({
    time: candle.timestamp.getTime(),
    range: [candle.low, candle.high],
    open: candle.open,
    high: candle.high,
    low: candle.low,
    close: candle.close,
  }));
}
