import { useState } from 'react';
import { CandleChart } from '../../../components/charts/CandleChart';
import { PriceLineChart } from '../../../components/charts/PriceLineChart';
import { SegmentedControl, type SegmentedOption } from '../../../components/ui/SegmentedControl';
import { getTrend } from '../../../components/format/number';
import type { StockDetail } from '../model/stock_detail';

type ChartType = 'line' | 'candles';

const chartTypeOptions: ReadonlyArray<SegmentedOption<ChartType>> = [
  { value: 'line', label: 'Line' },
  { value: 'candles', label: 'Candles' },
];

type StockPriceChartProps = {
  detail: StockDetail;
};

export function StockPriceChart({ detail }: StockPriceChartProps) {
  const [chartType, setChartType] = useState<ChartType>('line');

  return (
    <section className="flex flex-col gap-3" aria-label={`${detail.symbol} price chart`}>
      <SegmentedControl
        label="Chart type"
        options={chartTypeOptions}
        value={chartType}
        onChange={setChartType}
      />
      <div className="h-[clamp(16rem,50dvh,40rem)] w-full">
        {chartType === 'line' ? (
          <PriceLineChart points={detail.sparkline.points} trend={getTrend(detail.stat.change)} />
        ) : (
          <CandleChart candles={detail.candles.candles} />
        )}
      </div>
    </section>
  );
}
