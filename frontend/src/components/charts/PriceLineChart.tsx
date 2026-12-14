import { useMemo } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatPrice } from '../format/number';
import type { Trend } from '../format/number';
import { formatTime } from '../format/date';
import { axisTick, chartTheme, trendColor } from './chartTheme';
import type { ChartPricePoint } from './model/chartTypes';

type PriceLineChartProps = {
  points: ChartPricePoint[];
  trend: Trend;
};

export function PriceLineChart({ points, trend }: PriceLineChartProps) {
  const data = useMemo(
    () => points.map((point) => ({ time: point.timestamp.getTime(), price: point.price })),
    [points],
  );
  const stroke = trendColor(trend);

  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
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
        <Tooltip
          labelFormatter={(time) => formatTime(Number(time))}
          formatter={(value) => [formatPrice(Number(value)), 'Price']}
          contentStyle={{
            borderRadius: '0.375rem',
            border: 'none',
            padding: '0.5rem',
            boxShadow: '0 2px 4px -1px rgb(0 0 0 / 0.1)',
          }}
          labelStyle={{ color: chartTheme.axisText, fontSize: '0.75rem' }}
          itemStyle={{ color: 'var(--color-gray-900)', fontSize: '0.875rem', fontWeight: 600 }}
        />
        <Line
          type="monotone"
          dataKey="price"
          stroke={stroke}
          strokeWidth={1.5}
          dot={false}
          activeDot={{ r: 3, fill: stroke, stroke: chartTheme.surface, strokeWidth: 1.5 }}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
