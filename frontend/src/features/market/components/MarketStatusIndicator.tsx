import { Skeleton } from '../../../components/ui/Skeleton';
import { formatMarketDate } from '../../../components/format/date';
import type { MarketStatus } from '../model/market';

type MarketStatusIndicatorProps = {
  status: MarketStatus | null | undefined;
  isPending: boolean;
};

export function MarketStatusIndicator({ status, isPending }: MarketStatusIndicatorProps) {
  let dotClass = 'bg-gray-300';
  let label = 'Market status unavailable';

  if (isPending) {
    dotClass = 'animate-pulse bg-gray-300';
    label = 'Loading status…';
  } else if (status) {
    dotClass = status.isOpen ? 'bg-gain' : 'bg-neutral-trend';
    label = status.isOpen ? 'US markets open' : 'US markets closed';
  }

  return (
    <div className="flex flex-col items-start sm:items-end" aria-live="polite">
      <div className="flex flex-row items-center gap-1.5">
        <span aria-hidden="true" className={`size-1.5 rounded-full ${dotClass}`} />
        <span className="text-xs font-bold text-gray-800">{label}</span>
      </div>
      {isPending ? (
        <Skeleton className="mt-1 h-3 w-24" />
      ) : (
        status && (
          <span className="mt-0.5 text-xs text-gray-500">{formatMarketDate(status.timestamp)}</span>
        )
      )}
    </div>
  );
}
