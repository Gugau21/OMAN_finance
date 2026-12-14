import { Skeleton } from '../../../components/ui/Skeleton';
import { stockColumnClasses } from './stockTableColumns';

const SKELETON_ROWS = 4;

export function StockTableSkeleton() {
  return (
    <tbody aria-busy="true" className="bg-white text-sm">
      {Array.from({ length: SKELETON_ROWS }, (_, index) => (
        <tr key={index} className="border-b border-gray-100">
          <td className={stockColumnClasses.company}>
            <div className="flex flex-col gap-1.5">
              <Skeleton className="h-4 w-12" />
              <Skeleton className="h-3 w-24 bg-gray-100" />
            </div>
          </td>
          <td className={stockColumnClasses.price}>
            <Skeleton className="ml-auto h-4 w-16" />
          </td>
          <td className={stockColumnClasses.change}>
            <Skeleton className="ml-auto h-4 w-12" />
          </td>
          <td className={stockColumnClasses.changePercent}>
            <Skeleton className="ml-auto h-4 w-14" />
          </td>
          <td className={stockColumnClasses.volume}>
            <Skeleton className="ml-auto h-4 w-12" />
          </td>
          <td className={stockColumnClasses.trend}>
            <Skeleton className="ml-auto h-8 w-20 bg-gray-100" />
          </td>
        </tr>
      ))}
    </tbody>
  );
}
