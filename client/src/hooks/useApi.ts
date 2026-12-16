import { useEffect, useEffectEvent, useState } from "react";

type Result<T> = { key: string; data?: T; error?: string };

/**
 * Loads data from the API.
 * - key: when this text changes, we load again (for example when the search text changes)
 * - load: the function that does the request
 * While a new request is running we keep showing the old data, so the screen does not flash.
 */
export function useApi<T>(key: string, load: (signal: AbortSignal) => Promise<T>) {
  const [result, setResult] = useState<Result<T> | null>(null);
  const [attempt, setAttempt] = useState(0);

  const run = useEffectEvent(load); // always uses the newest `load`, without restarting the effect
  const requestKey = `${key}#${attempt}`;

  useEffect(() => {
    const controller = new AbortController();
    run(controller.signal)
      .then((data) => setResult({ key: requestKey, data }))
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setResult({ key: requestKey, error: err instanceof Error ? err.message : "Something went wrong" });
      });
    // Cleanup: if the key changes or the page closes, cancel the old request.
    return () => controller.abort();
  }, [requestKey]);

  const finished = result?.key === requestKey;
  return {
    data: result?.data,
    error: finished ? result?.error : undefined,
    loading: !finished,
    reload: () => setAttempt((a) => a + 1),
  };
}
