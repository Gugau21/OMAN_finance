import { useQuery } from '@tanstack/react-query';
import { getConfiguredDataSource } from '../../../data/dataSource';
import type { RealtimeQueryResult } from '../../../lib/query/types';
import { useInvalidateOnReconnect } from '../../../lib/realtime/useInvalidateOnReconnect';
import { useMessageBuffer } from '../../../lib/realtime/useMessageBuffer';
import { useRealtimeError } from '../../../lib/realtime/useRealtimeError';
import { useRealtimeTopic } from '../../../lib/realtime/useRealtimeTopic';
import { getMarketStatus } from '../api/marketApi';
import { toMarketStatus, mergeMarketStatusMessage } from '../mappers/marketMapper';
import type { MarketStatus } from '../model/market';
import {
  parseMarketStatusMessage,
  type MarketStatusMessage,
} from '../realtime/marketMessageParser';
import { stompTopics } from '../../../lib/realtime/subscriptions';

export const marketStatusQueryKey = ['market', 'status'] as const;

export type UseMarketStatusResult = RealtimeQueryResult<MarketStatus>;

export function useMarketStatus(): UseMarketStatusResult {
  const messageBuffer = useMessageBuffer<MarketStatusMessage>();
  const marketStatusRealtime = getConfiguredDataSource('marketStatus') === 'real';

  const query = useQuery<MarketStatus | null>({
    queryKey: marketStatusQueryKey,
    staleTime: Infinity,
    refetchOnMount: 'always',
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    queryFn: async ({ signal }) => {
      const dto = await getMarketStatus({ signal });
      if (!dto) return null;
      let snapshot = toMarketStatus(dto);
      for (const message of messageBuffer.values()) {
        snapshot = mergeMarketStatusMessage(snapshot, message);
      }
      return snapshot;
    },
  });

  const { error, retry, reportError, clearError } = useRealtimeError(query);

  useRealtimeTopic({
    enabled: marketStatusRealtime,
    destination: stompTopics.marketStatus,
    queryKey: marketStatusQueryKey,
    parseMessage: parseMarketStatusMessage,
    buffer: messageBuffer,
    mergeMessage: mergeMarketStatusMessage,
    onError: reportError,
    onMessage: clearError,
  });

  useInvalidateOnReconnect(marketStatusQueryKey, marketStatusRealtime);

  return {
    data: query.data,
    isPending: query.isPending,
    isFetching: query.isFetching,
    error,
    retry,
  };
}
