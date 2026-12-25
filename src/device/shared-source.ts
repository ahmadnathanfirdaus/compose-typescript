export type Join<T> = (listener: (value: T) => void) => () => void;

/** One browser listener for everyone who wants to know: starts with the first, ends with the last. */
export const sharedSource = <T>(start: (emit: (value: T) => void) => () => void): Join<T> => {
  const listeners = new Set<(value: T) => void>();
  let stop: (() => void) | null = null;
  let last: { value: T } | null = null;

  const emit = (value: T) => {
    last = { value };
    for (const listener of [...listeners]) listener(value);
  };
  return (listener) => {
    // A wrapper, so the same function can join twice.
    const own = (value: T) => listener(value);
    listeners.add(own);
    if (!stop) stop = start(emit);
    else if (last) own(last.value);
    return () => {
      if (!listeners.delete(own) || listeners.size) return;
      stop?.();
      stop = last = null;
    };
  };
};
