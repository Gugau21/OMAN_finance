import type { ReactNode } from 'react';
import { EmptyState } from '../../../components/feedback/EmptyState';
import { ErrorState } from '../../../components/feedback/ErrorState';
import type { StockListItem } from '../model/stock';
import { StockTableRow } from './StockTableRow';
import { StockTableSkeleton } from './StockTableSkeleton';
import { STOCK_TABLE_COLUMN_COUNT, stockColumnClasses } from './stockTableColumns';

type StockTableProps = {
  stocks: StockListItem[] | null | undefined;
  isPending: boolean;
  error: Error | null;
  onRetry: () => void;
};

export function StockTable({ stocks, isPending, error, onRetry }: StockTableProps) {
  let body: ReactNode;

  if (isPending) {
    body = <StockTableSkeleton />;
  } else if (error) {
    body = (
      <MessageRow>
        <ErrorState
          title="Data fetch failed"
          message="We encountered an issue loading the market data. Please try again later."
          onRetry={onRetry}
        />
      </MessageRow>
    );
  } else if (!stocks || stocks.length === 0) {
    body = (
      <MessageRow>
        <EmptyState title="No stocks available" message="The market data is currently empty." />
      </MessageRow>
    );
  } else {
    body = (
      <tbody className="bg-white text-sm">
        {stocks.map((stock) => (
          <StockTableRow key={stock.symbol} stock={stock} />
        ))}
      </tbody>
    );
  }

  return (
    <div className="overflow-clip rounded-lg shadow-sm ring-1 ring-gray-900/5">
      <table className="w-full border-collapse text-left">
        <caption className="sr-only">
          Tracked stocks with price, change, volume and 1-hour trend
        </caption>
        <thead>
          <tr className="border-b border-gray-200 bg-gray-50 text-xs text-gray-500 sticky top-0">
            <HeaderCell className={stockColumnClasses.company}>Company</HeaderCell>
            <HeaderCell className={stockColumnClasses.price}>Price</HeaderCell>
            <HeaderCell className={stockColumnClasses.change}>Change</HeaderCell>
            <HeaderCell className={stockColumnClasses.changePercent}>Change %</HeaderCell>
            <HeaderCell className={stockColumnClasses.volume}>Volume</HeaderCell>
            <HeaderCell className={stockColumnClasses.trend}>
              <span className="block text-right">1-hour trend</span>
            </HeaderCell>
          </tr>
        </thead>
        {body}
      </table>
    </div>
  );
}

function HeaderCell({ className, children }: { className: string; children: ReactNode }) {
  return (
    <th scope="col" className={`${className} py-3 font-medium whitespace-nowrap`}>
      {children}
    </th>
  );
}

function MessageRow({ children }: { children: ReactNode }) {
  return (
    <tbody className="bg-white">
      <tr>
        <td colSpan={STOCK_TABLE_COLUMN_COUNT} className="px-4 py-12">
          {children}
        </td>
      </tr>
    </tbody>
  );
}
