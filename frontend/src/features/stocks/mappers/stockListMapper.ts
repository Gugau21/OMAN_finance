import type { StockListItem, StockStat } from '../model/stock';
import type {
  ListSparklinesResponse,
  ListStockStatsResponse,
  ListStocksResponse,
} from '../api/StockApiDto';
import type { StockStatDto } from '../../../lib/validation/StockStatDto';
import type { SparklinePointMessage, StockStatMessage } from '../realtime/stockMessageParser';

export function toStockList(
  stocks: ListStocksResponse,
  stats: ListStockStatsResponse,
  sparklines: ListSparklinesResponse,
): StockListItem[] {
  const statsBySymbol = new Map(stats.map((stat) => [stat.symbol, stat]));
  const sparklinesBySymbol = new Map(sparklines.map((sparkline) => [sparkline.symbol, sparkline]));

  return stocks.flatMap((stock) => {
    const stat = statsBySymbol.get(stock.symbol);
    const sparkline = sparklinesBySymbol.get(stock.symbol);

    if (!stat || !sparkline) {
      return [];
    }

    return [
      {
        symbol: stock.symbol,
        name: stock.name,
        stat: toStockStat(stat),
        sparkline: {
          points: sparkline.points.map((point) => ({
            ...point,
            timestamp: new Date(point.timestamp),
          })),
        },
      },
    ];
  });
}

export function mergeStockStatMessage(
  current: StockListItem[],
  message: StockStatMessage,
): StockListItem[];
export function mergeStockStatMessage(
  current: StockListItem[] | null | undefined,
  message: StockStatMessage,
): StockListItem[] | null | undefined;
export function mergeStockStatMessage(
  current: StockListItem[] | null | undefined,
  message: StockStatMessage,
): StockListItem[] | null | undefined {
  if (!current) {
    return current;
  }

  let changed = false;
  const next = current.map((stock) => {
    if (
      stock.symbol !== message.symbol ||
      stock.stat.timestamp.getTime() > Date.parse(message.timestamp)
    ) {
      return stock;
    }
    changed = true;
    return { ...stock, stat: toStockStat(message) };
  });
  return changed ? next : current;
}

export function mergeSparklinePointMessage(
  current: StockListItem[],
  message: SparklinePointMessage,
): StockListItem[];
export function mergeSparklinePointMessage(
  current: StockListItem[] | null | undefined,
  message: SparklinePointMessage,
): StockListItem[] | null | undefined;
export function mergeSparklinePointMessage(
  current: StockListItem[] | null | undefined,
  message: SparklinePointMessage,
): StockListItem[] | null | undefined {
  if (!current) {
    return current;
  }

  const timestamp = new Date(message.timestamp);

  let changed = false;
  const next = current.map((stock) => {
    if (stock.symbol !== message.symbol) {
      return stock;
    }

    const points = stock.sparkline.points;
    const lastTimestamp = points[points.length - 1]?.timestamp.getTime();
    if (lastTimestamp !== undefined && timestamp.getTime() < lastTimestamp) {
      return stock;
    }

    changed = true;

    const updatedPoints = points
      .filter((point) => point.timestamp.getTime() !== timestamp.getTime())
      .concat({ timestamp, price: message.price })
      .slice(-60);

    return {
      ...stock,
      sparkline: { points: updatedPoints },
    };
  });
  return changed ? next : current;
}

function toStockStat(dto: StockStatDto | StockStatMessage): StockStat {
  return {
    price: dto.price,
    change: dto.change,
    changePercent: dto.changePercent,
    volume: dto.volume,
    timestamp: new Date(dto.timestamp),
  };
}
