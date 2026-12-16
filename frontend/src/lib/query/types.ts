export type RealtimeQueryResult<T> = {
  data: T | null | undefined;
  isPending: boolean;
  isFetching: boolean;
  error: Error | null;
  retry: () => Promise<unknown>;
};
