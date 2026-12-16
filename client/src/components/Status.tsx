export function LoadingBox({ text = "Loading..." }: { text?: string }) {
  return (
    <p className="rounded-lg bg-slate-50 p-6 text-center text-sm text-slate-500" role="status">
      {text}
    </p>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="rounded-lg bg-red-50 p-4 text-red-700" role="alert">
      <p className="text-sm">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-2 text-sm font-semibold underline hover:no-underline"
        >
          Try again
        </button>
      )}
    </div>
  );
}
