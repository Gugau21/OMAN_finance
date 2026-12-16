import { useCallback, useState } from 'react';

type QueryErrorSource = {
  error: Error | null;
  refetch: () => Promise<unknown>;
};

export function useRealtimeError(query: QueryErrorSource) {
  const [realtimeError, setRealtimeError] = useState<Error | null>(null);
  const queryError = query.error;
  const refetch = query.refetch;

  const clearError = useCallback(() => {
    setRealtimeError(null);
  }, []);

  const reportError = useCallback((error: Error) => {
    setRealtimeError(error);
  }, []);

  const retry = useCallback(() => {
    clearError();
    return refetch();
  }, [clearError, refetch]);

  return {
    error: queryError ?? realtimeError,
    retry,
    reportError,
    clearError,
  };
}
