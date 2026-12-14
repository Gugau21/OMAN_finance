import { Line, LineChart, YAxis } from 'recharts';
import type { Trend } from '../format/number';
import { trendColor } from './chartTheme';
import type { ChartPricePoint } from './model/chartTypes';

type SparklineProps = {
  points: ChartPricePoint[];
  trend: Trend;
  label: string;
};

export function Sparkline({ points, trend, label }: SparklineProps) {
  return (
    <div role="img" aria-label={label} className="ml-auto h-10 w-24">
      <LineChart responsive data={points} style={{ width: '100%', height: '100%' }}>
        <YAxis domain={['dataMin', 'dataMax']} hide />
        <Line
          type="monotone"
          dataKey="price"
          stroke={trendColor(trend)}
          strokeWidth={2}
          dot={false}
          activeDot={false}
          isAnimationActive={false}
        />
      </LineChart>
    </div>
  );
}
