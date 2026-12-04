import { useEffect, useLayoutEffect, useRef } from 'react';
import { hashKey, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { parseStompJson, subscribeToTopic } from './subscriptions';
import type { RealtimeMessageBuffer } from './useMessageBuffer';

type TimestampedMessage = { timestamp: string };

type UseRealtimeTopicOptions<TData, TMessage extends TimestampedMessage> = {
  enabled: boolean;
  destination: string;
  queryKey: QueryKey;
  parseMessage: (value: unknown) => TMessage;
  buffer: RealtimeMessageBuffer<TMessage>;
  mergeMessage: (current: TData | null | undefined, message: TMessage) => TData | null | undefined;
  onError: (error: Error) => void;
  onMessage: () => void;
};

export function useRealtimeTopic<TData, TMessage extends TimestampedMessage>({
  enabled,
  destination,
  queryKey,
  parseMessage,
  buffer,
  mergeMessage,
  onError,
  onMessage,
}: UseRealtimeTopicOptions<TData, TMessage>): void {
  const queryClient = useQueryClient();
  const optionsRef = useRef({
    queryKey,
    parseMessage,
    buffer,
    mergeMessage,
    onError,
    onMessage,
  });
  const queryKeyHash = hashKey(queryKey);

  useLayoutEffect(() => {
    optionsRef.current = {
      queryKey,
      parseMessage,
      buffer,
      mergeMessage,
      onError,
      onMessage,
    };
  });

  useEffect(() => {
    if (!enabled) {
      return;
    }

    return subscribeToTopic(destination, (message) => {
      const options = optionsRef.current;
      try {
        const update = options.parseMessage(parseStompJson(message));
        const buffered = options.buffer.get(update);
        if (!buffered || Date.parse(update.timestamp) >= Date.parse(buffered.timestamp)) {
          options.buffer.set(update);
        }
        options.onMessage();
        queryClient.setQueryData<TData | null>(options.queryKey, (current) =>
          options.mergeMessage(current, update),
        );
      } catch (error) {
        options.onError(error instanceof Error ? error : new Error('Invalid realtime update'));
      }
    });
  }, [destination, enabled, queryClient, queryKeyHash]);
}
