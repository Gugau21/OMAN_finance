type EmptyStateProps = {
  title: string;
  message?: string;
};

export function EmptyState({ title, message }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-1 py-16 text-center">
      <span className="text-sm font-medium text-gray-900">{title}</span>
      {message && <span className="text-sm text-gray-500">{message}</span>}
    </div>
  );
}
