import { Skeleton } from '../../../components/ui/Skeleton';

export function StockDetailSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading stock details" className="flex flex-col gap-3">
      <div className="flex flex-row items-end justify-between border-b border-gray-200 pb-3">
        <Skeleton className="h-8 w-24" />
        <div className="flex flex-col items-end gap-1">
          <Skeleton className="h-8 w-28" />
          <Skeleton className="h-4 w-24 bg-gray-100" />
        </div>
      </div>
      <div className="flex flex-row gap-2">
        <Skeleton className="h-7 w-14 rounded-full" />
        <Skeleton className="h-7 w-20 rounded-full" />
      </div>
      <Skeleton className="h-[clamp(16rem,50dvh,40rem)] w-full bg-gray-50" />
    </div>
  );
}
