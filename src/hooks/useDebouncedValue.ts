import { useEffect, useState } from "react";

/*
  Holds back a rapidly changing value so an expensive recompute runs once
  the input settles rather than on every frame of a slider drag.
*/
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
