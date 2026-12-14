import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatPrice } from '../format/number';
import { formatTime } from '../format/date';
import { CandlestickShape } from './CandlestickShape';
import { CandleTooltip } from './CandleTooltip';
import { axisTick, chartTheme } from './chartTheme';
import type { ChartCandle } from './model/chartTypes';

type CandleChartProps = {
  candles: ChartCandle[];
};

export function CandleChart({ candles }: CandleChartProps) {
  const data = useMemo(
    () =>
      candles.map((candle) => ({
        time: candle.timestamp.getTime(),
        range: [candle.low, candle.high],
        open: candle.open,
        high: candle.high,
        low: candle.low,
        close: candle.close,
      })),
    [candles],
  );

  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={chartTheme.grid} />
        <XAxis
          dataKey="time"
          axisLine={false}
          tickLine={false}
          tick={axisTick}
          tickFormatter={formatTime}
          minTickGap={32}
        />
        <YAxis
          width="auto"
          domain={['auto', 'auto']}
          axisLine={false}
          tickLine={false}
          tick={axisTick}
          tickFormatter={formatPrice}
        />
        <Tooltip cursor={{ fill: chartTheme.cursor }} content={<CandleTooltip />} />
        <Bar dataKey="range" shape={<CandlestickShape />} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  );
}
