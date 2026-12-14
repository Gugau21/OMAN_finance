import { formatPrice } from '../format/number';
import { formatTime } from '../format/date';

type CandleTooltipDatum = {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
};

type CandleTooltipProps = {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: CandleTooltipDatum }>;
};

const rows = [
  ['O', 'open'],
  ['H', 'high'],
  ['L', 'low'],
  ['C', 'close'],
] as const;

export function CandleTooltip({ active, payload }: CandleTooltipProps) {
  const candle = payload?.[0]?.payload;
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
