import { useState } from 'react';
import { CandleChart } from '../../../components/charts/CandleChart';
import type { ChartCandle, ChartPricePoint } from '../../../components/charts/model/chartTypes';
import { PriceLineChart } from '../../../components/charts/PriceLineChart';
import { SegmentedControl, type SegmentedOption } from '../../../components/ui/SegmentedControl';
import type { Trend } from '../../../components/ui/trend';

type ChartType = 'line' | 'candles';

const chartTypeOptions: ReadonlyArray<SegmentedOption<ChartType>> = [
  { value: 'line', label: 'Line' },
  { value: 'candles', label: 'Candles' },
];

type StockPriceChartProps = {
  points: ChartPricePoint[];
  candles: ChartCandle[];
  trend: Trend;
  label: string;
};

export function StockPriceChart({ points, candles, trend, label }: StockPriceChartProps) {
  const [chartType, setChartType] = useState<ChartType>('line');

  return (
    <section className="flex flex-col gap-3" aria-label={label}>
      <SegmentedControl
        label="Chart type"
        options={chartTypeOptions}
        value={chartType}
        onChange={setChartType}
      />
      <div className="h-[clamp(16rem,50dvh,40rem)] w-full">
        {chartType === 'line' ? (
          <PriceLineChart points={points} trend={trend} />
        ) : (
          <CandleChart candles={candles} />
        )}
      </div>
    </section>
  );
}
