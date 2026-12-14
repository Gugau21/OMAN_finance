import { Button } from '../ui/Button';

type ErrorStateProps = {
  title?: string;
  message?: string;
  onRetry?: () => void;
};

export function ErrorState({ title = 'Something went wrong', message, onRetry }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="mx-auto flex max-w-lg flex-col items-center justify-center gap-2 rounded-lg border border-red-100 bg-red-50 p-8 text-center"
    >
      <span className="text-sm font-bold text-red-600">{title}</span>
      <span className="text-sm text-red-500">{message}</span>
      {onRetry && (
        <Button className="mt-2" onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  );
}
