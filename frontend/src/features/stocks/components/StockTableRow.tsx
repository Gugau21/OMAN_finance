import { Link } from 'react-router-dom';
import { Sparkline } from '../../../components/charts/Sparkline';
import { getTrend } from '../../../components/ui/trend';
import { TrendText } from '../../../components/ui/TrendText';
import {
  formatPrice,
  formatSignedNumber,
  formatSignedPercent,
  formatVolume,
} from '../../../lib/format/number';
import type { StockListItem } from '../model/stock';
import { stockColumnClasses } from './stockTableColumns';

type StockTableRowProps = {
  stock: StockListItem;
};

export function StockTableRow({ stock }: StockTableRowProps) {
  const trend = getTrend(stock.stat.change);

  return (
    <tr className="border-b border-gray-100 transition-colors hover:bg-gray-50">
      <td className={stockColumnClasses.company}>
        <div className="flex flex-col items-start gap-1">
          <Link
            to={`/stocks/${encodeURIComponent(stock.symbol)}`}
            className="rounded-sm text-sm font-bold text-brand-700 transition-colors hover:text-brand-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
          >
            {stock.symbol}
          </Link>
          <span className="text-xs text-gray-500">{stock.name}</span>
        </div>
      </td>
      <td className={`${stockColumnClasses.price} font-medium text-gray-900`}>
        {formatPrice(stock.stat.price)}
      </td>
      <td className={`${stockColumnClasses.change} font-medium`}>
        <TrendText trend={trend}>{formatSignedNumber(stock.stat.change)}</TrendText>
      </td>
      <td className={`${stockColumnClasses.changePercent} font-semibold`}>
        <TrendText trend={trend}>{formatSignedPercent(stock.stat.changePercent)}</TrendText>
      </td>
      <td className={`${stockColumnClasses.volume} text-gray-600`}>
        {formatVolume(stock.stat.volume)}
      </td>
      <td className={stockColumnClasses.trend}>
        <Sparkline
          points={stock.sparkline.points}
          trend={trend}
          label={`${stock.symbol} price over the last hour`}
        />
      </td>
    </tr>
  );
}
