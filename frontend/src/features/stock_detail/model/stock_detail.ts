import type { ChartCandle } from '../../../components/charts/model/chartTypes';
import type { Sparkline, StockStat } from '../../stocks/model/stock';

export type { Sparkline, StockStat };

export type StockDetail = {
  symbol: string;
  stat: StockStat;
  sparkline: Sparkline;
  candles: ChartCandle[];
};
