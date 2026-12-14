import { MarketStatusIndicator } from '../features/market/components/MarketStatusIndicator';
import { useMarketStatus } from '../features/market/hooks/useMarketStatus';
import { StockTable } from '../features/stocks/components/StockTable';
import { useStockList } from '../features/stocks/hooks/useStockList';

export function MainPage() {
  const marketStatus = useMarketStatus();
  const stockList = useStockList();

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-bold text-gray-900">The market, at a glance.</h1>
        <MarketStatusIndicator
          status={marketStatus.data}
          isPending={marketStatus.isPending}
          error={marketStatus.error}
        />
      </div>

      <section className="flex flex-col gap-3" aria-labelledby="explore-stocks-heading">
        <h2 id="explore-stocks-heading" className="text-sm font-bold text-gray-900">
          Explore stocks
        </h2>
        <StockTable
          stocks={stockList.data}
          isPending={stockList.isPending}
          error={stockList.error}
          onRetry={() => void stockList.retry()}
        />
      </section>
    </>
  );
}
