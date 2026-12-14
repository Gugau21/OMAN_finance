import { Link, useParams } from 'react-router-dom';
import { EmptyState } from '../components/feedback/EmptyState';
import { ErrorState } from '../components/feedback/ErrorState';
import { getTrend } from '../components/ui/trend';
import { StockDetailHeader } from '../features/stock_detail/components/StockDetailHeader';
import { StockDetailSkeleton } from '../features/stock_detail/components/StockDetailSkeleton';
import { StockPriceChart } from '../features/stock_detail/components/StockPriceChart';
import { useStockDetail } from '../features/stock_detail/hooks/useStockDetail';

export function StockDetailsPage() {
  const { symbol = '' } = useParams<{ symbol: string }>();
  const { data: detail, isPending, error, retry } = useStockDetail(symbol);

  let content;
  if (isPending) {
    content = <StockDetailSkeleton />;
  } else if (error) {
    content = (
      <ErrorState
        title="Could not load stock details"
        message={`We couldn't load data for ${symbol}. Please try again.`}
        onRetry={() => void retry()}
      />
    );
  } else if (!detail) {
    content = (
      <EmptyState
        title="Stock not found"
        message={symbol ? `Could not find data for ${symbol}.` : undefined}
      />
    );
  } else {
    content = (
      <>
        <StockDetailHeader symbol={detail.symbol} stat={detail.stat} />
        <StockPriceChart
          key={detail.symbol}
          points={detail.sparkline.points}
          candles={detail.candles}
          trend={getTrend(detail.stat.change)}
          label={`${detail.symbol} price chart`}
        />
      </>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <Link
        to="/"
        className="self-start rounded-sm text-xs font-medium text-gray-500 transition-colors hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
      >
        &larr; Back to Markets
      </Link>
      {content}
    </div>
  );
}
