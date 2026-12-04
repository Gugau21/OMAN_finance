import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getConfiguredDataSource } from '../../../data/dataSource';
import type { RealtimeQueryResult } from '../../../lib/query/types';
import { useInvalidateOnReconnect } from '../../../lib/realtime/useInvalidateOnReconnect';
import { useMessageBuffer } from '../../../lib/realtime/useMessageBuffer';
import { useRealtimeError } from '../../../lib/realtime/useRealtimeError';
import { useRealtimeTopic } from '../../../lib/realtime/useRealtimeTopic';
import { getStockCandles, getStockStatResponse } from '../api/StockDetailApi';
import {
  parseStockCandleMessage,
  parseStockStatMessage,
  type StockCandleMessage,
  type StockStatMessage,
} from '../realtime/stockDetailMessageParser';
import {
  mergeStockCandleMessage,
  mergeStockStatMessage,
  toStockDetail,
} from '../mappers/stockDetailMapper';
import type { StockDetail } from '../model/stock_detail';
import { stompTopics } from '../../../lib/realtime/subscriptions';

export const stockDetailQueryKey = (symbol: string) => ['stocks', 'detail', symbol] as const;

export type UseStockDetailResult = RealtimeQueryResult<StockDetail>;

export function useStockDetail(symbol: string): UseStockDetailResult {
  const queryKey = stockDetailQueryKey(symbol);
  const statBuffer = useMessageBuffer<StockStatMessage>();
  const candleBuffer = useMessageBuffer<StockCandleMessage>();
  const [prevSymbol, setPrevSymbol] = useState(symbol);

  const statRealtime = getConfiguredDataSource('stockStat') === 'real';
  const candlesRealtime = getConfiguredDataSource('stockCandles') === 'real';
  const query = useQuery<StockDetail | null>({
    queryKey,
    enabled: Boolean(symbol),
    staleTime: Infinity,
    refetchOnMount: 'always',
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    queryFn: async ({ signal }) => {
      const [statResponse, candlesResponse] = await Promise.all([
        getStockStatResponse(symbol, { signal }),
        getStockCandles(symbol, { signal }),
      ]);

      if (!statResponse || !candlesResponse) {
        return null;
      }

      let detail = toStockDetail(statResponse, candlesResponse);
      for (const message of statBuffer.values()) {
        detail = mergeStockStatMessage(detail, message);
      }
      for (const message of candleBuffer.values()) {
        detail = mergeStockCandleMessage(detail, message);
      }

      return detail;
    },
  });

  const { error, retry, reportError, clearError } = useRealtimeError(query);
  if (prevSymbol !== symbol) {
    setPrevSymbol(symbol);
    clearError();
  }

  useEffect(() => {
    statBuffer.clear();
    candleBuffer.clear();
  }, [candleBuffer, statBuffer, symbol]);

  useRealtimeTopic({
    enabled: Boolean(symbol) && statRealtime,
    destination: stompTopics.stockStat(symbol),
    queryKey,
    parseMessage: parseStockStatMessage,
    buffer: statBuffer,
    mergeMessage: mergeStockStatMessage,
    onError: reportError,
    onMessage: clearError,
  });
  useRealtimeTopic({
    enabled: Boolean(symbol) && candlesRealtime,
    destination: stompTopics.stockCandles(symbol),
    queryKey,
    parseMessage: parseStockCandleMessage,
    buffer: candleBuffer,
    mergeMessage: mergeStockCandleMessage,
    onError: reportError,
    onMessage: clearError,
  });

  useInvalidateOnReconnect(queryKey, Boolean(symbol) && (statRealtime || candlesRealtime));

  return {
    data: query.data,
    isPending: Boolean(symbol) && query.isPending,
    isFetching: query.isFetching,
    error,
    retry,
  };
}
