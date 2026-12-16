import { useEffect, useLayoutEffect, useRef } from 'react';
import { hashKey, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { onStompConnected } from './subscriptions';

export function useInvalidateOnReconnect(queryKey: QueryKey, enabled: boolean): void {
  const queryClient = useQueryClient();
  const queryKeyRef = useRef(queryKey);
  const queryKeyHash = hashKey(queryKey);

  useLayoutEffect(() => {
    queryKeyRef.current = queryKey;
  });

  useEffect(() => {
    if (!enabled) {
      return;
    }

    return onStompConnected((reconnected) => {
      if (reconnected) {
        void queryClient.invalidateQueries({ queryKey: queryKeyRef.current });
      }
    });
  }, [enabled, queryClient, queryKeyHash]);
}
