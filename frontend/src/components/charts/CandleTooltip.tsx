import type { TooltipContentProps } from 'recharts';
import { formatPrice } from '../../lib/format/number';
import { formatTime } from '../../lib/format/date';
import type { CandleChartDatum } from './model/rechartsData';

// recharts injects these props when the element is passed as `<Tooltip content={...} />`.
type CandleTooltipProps = Partial<Pick<TooltipContentProps<number, string>, 'active' | 'payload'>>;

const rows = [
  ['O', 'open'],
  ['H', 'high'],
  ['L', 'low'],
  ['C', 'close'],
] as const;

export function CandleTooltip({ active, payload }: CandleTooltipProps) {
  // recharts types each row's payload as `any`; the rows are the CandleChart data.
  const candle = payload?.[0]?.payload as CandleChartDatum | undefined;
  if (!active || !candle) return null;

  return (
    <div className="rounded border border-gray-100 bg-white p-2 text-xs shadow-sm">
      <p className="mb-1 text-gray-500">{formatTime(candle.time)}</p>
      <dl className="grid grid-cols-[auto_auto] gap-x-3">
        {rows.map(([label, key]) => (
          <div key={key} className="contents">
            <dt className="text-gray-500">{label}</dt>
            <dd className="text-right font-semibold text-gray-900">{formatPrice(candle[key])}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
