import { getTrend } from '../../../components/ui/trend';
import { TrendText } from '../../../components/ui/TrendText';
import { formatPrice, formatSignedNumber, formatSignedPercent } from '../../../lib/format/number';
import type { StockStat } from '../model/stock_detail';

type StockDetailHeaderProps = {
  symbol: string;
  stat: StockStat;
};

export function StockDetailHeader({ symbol, stat }: StockDetailHeaderProps) {
  const trend = getTrend(stat.change);

  return (
    <div className="flex flex-row items-end justify-between gap-4 border-b border-gray-200 pb-3">
      <h1 className="text-2xl font-bold text-gray-900">{symbol}</h1>
      <div className="flex flex-col items-end gap-0.5">
        <span className="text-2xl font-bold text-gray-900">{formatPrice(stat.price)}</span>
        <TrendText trend={trend} className="flex flex-row gap-1 text-sm font-bold">
          <span>{formatSignedNumber(stat.change)}</span>
          <span>({formatSignedPercent(stat.changePercent)})</span>
        </TrendText>
      </div>
    </div>
  );
}
