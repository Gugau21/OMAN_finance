import { useQuery } from '@tanstack/react-query';
import { getConfiguredDataSource } from '../../../data/dataSource';
import type { RealtimeQueryResult } from '../../../lib/query/types';
import { useInvalidateOnReconnect } from '../../../lib/realtime/useInvalidateOnReconnect';
import { useMessageBuffer } from '../../../lib/realtime/useMessageBuffer';
import { useRealtimeError } from '../../../lib/realtime/useRealtimeError';
import { useRealtimeTopic } from '../../../lib/realtime/useRealtimeTopic';
import { getSparklines, getStockStats, getStocks } from '../api/stocksApi';
import {
  parseSparklinePointMessage,
  parseStockStatMessage,
  type StockStatMessage,
  type SparklinePointMessage,
} from '../realtime/stockMessageParser';
import {
  mergeSparklinePointMessage,
  mergeStockStatMessage,
  toStockList,
} from '../mappers/stockListMapper';
import type { StockListItem } from '../model/stock';
import { stompTopics } from '../../../lib/realtime/subscriptions';

export const stockListQueryKey = ['stocks', 'list'] as const;

export type UseStockListResult = RealtimeQueryResult<StockListItem[]>;

export function useStockList(): UseStockListResult {
  const statBuffer = useMessageBuffer<StockStatMessage>((message) => message.symbol);
  const sparklineBuffer = useMessageBuffer<SparklinePointMessage>((message) => message.symbol);
  const statsRealtime = getConfiguredDataSource('stockStats') === 'real';
  const sparklinesRealtime = getConfiguredDataSource('sparklines') === 'real';

  const query = useQuery<StockListItem[] | null>({
    queryKey: stockListQueryKey,
    staleTime: Infinity,
    refetchOnMount: 'always',
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    queryFn: async ({ signal }) => {
      const [stocks, stats, sparklines] = await Promise.all([
        getStocks({ signal }),
        getStockStats({ signal }),
        getSparklines({ signal }),
      ]);

      if (!stocks || !stats || !sparklines) {
        return null;
      }

      let snapshot = toStockList(stocks, stats, sparklines);
      for (const message of statBuffer.values()) {
        snapshot = mergeStockStatMessage(snapshot, message);
      }
      for (const message of sparklineBuffer.values()) {
        snapshot = mergeSparklinePointMessage(snapshot, message);
      }

      return snapshot;
    },
  });

  const { error, retry, reportError, clearError } = useRealtimeError(query);

  useRealtimeTopic({
    enabled: statsRealtime,
    destination: stompTopics.stockStats,
    queryKey: stockListQueryKey,
    parseMessage: parseStockStatMessage,
    buffer: statBuffer,
    mergeMessage: mergeStockStatMessage,
    onError: reportError,
    onMessage: clearError,
  });
  useRealtimeTopic({
    enabled: sparklinesRealtime,
    destination: stompTopics.stockSparklines,
    queryKey: stockListQueryKey,
    parseMessage: parseSparklinePointMessage,
    buffer: sparklineBuffer,
    mergeMessage: mergeSparklinePointMessage,
    onError: reportError,
    onMessage: clearError,
  });

  useInvalidateOnReconnect(stockListQueryKey, statsRealtime || sparklinesRealtime);

  return {
    data: query.data,
    isPending: query.isPending,
    isFetching: query.isFetching,
    error,
    retry,
  };
}
