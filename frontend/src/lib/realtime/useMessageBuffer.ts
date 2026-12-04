import { useLayoutEffect, useMemo, useRef } from 'react';

export type RealtimeMessageBuffer<T> = {
  get: (message: T) => T | undefined;
  set: (message: T) => void;
  values: () => IterableIterator<T>;
  clear: () => void;
};

function defaultMessageKey(): string {
  return '';
}

export function useMessageBuffer<T>(
  getKey: (message: T) => string = defaultMessageKey,
): RealtimeMessageBuffer<T> {
  const messagesRef = useRef<Map<string, T> | null>(null);
  if (messagesRef.current === null) {
    messagesRef.current = new Map<string, T>();
  }
  const getKeyRef = useRef(getKey);

  useLayoutEffect(() => {
    getKeyRef.current = getKey;
  });

  return useMemo(
    () => ({
      get: (message: T) => messagesRef.current!.get(getKeyRef.current(message)),
      set: (message: T) => {
        messagesRef.current!.set(getKeyRef.current(message), message);
      },
      values: () => messagesRef.current!.values(),
      clear: () => messagesRef.current!.clear(),
    }),
    [],
  );
}
