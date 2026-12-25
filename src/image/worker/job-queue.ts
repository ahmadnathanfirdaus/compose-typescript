export interface JobQueue {
  /** `weight` says how much of the shared limit the job takes. */
  run<T>(weight: number, job: () => Promise<T>, signal?: AbortSignal): Promise<T>;
}

/** Limits what runs at once by number and by total weight. A job heavier than the limit runs alone. Order is kept. */
export const createJobQueue = ({ maxJobs, maxWeight }: { maxJobs: number; maxWeight: number }): JobQueue => {
  const waiting: { weight: number; start: () => void }[] = [];
  let jobs = 0;
  let used = 0;

  const startNext = () => {
    while (waiting.length && (jobs === 0 || (jobs < maxJobs && used + waiting[0].weight <= maxWeight))) {
      const next = waiting.shift()!;
      jobs++;
      used += next.weight;
      next.start();
    }
  };

  return {
    run: async (weight, job, signal) => {
      signal?.throwIfAborted();
      await new Promise<void>((resolve, reject) => {
        const giveUp = () => {
          waiting.splice(waiting.indexOf(entry), 1);
          reject(signal!.reason);
          startNext();
        };
        const entry = {
          weight,
          start: () => {
            signal?.removeEventListener("abort", giveUp);
            resolve();
          },
        };
        signal?.addEventListener("abort", giveUp, { once: true });
        waiting.push(entry);
        startNext();
      });
      try {
        return await job();
      } finally {
        jobs--;
        used -= weight;
        startNext();
      }
    },
  };
};
