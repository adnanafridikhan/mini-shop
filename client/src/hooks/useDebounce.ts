import { useEffect, useState } from "react";

// Returns `value` only after it has stopped changing for `delay` ms.
// We use it so we do not call the API on every single key press.
export function useDebounce<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
