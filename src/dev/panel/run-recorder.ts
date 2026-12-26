import { inspectRuns, type Group } from "../../runtime/composer.ts";
import { observeChanges, type Observer } from "../../runtime/state.ts";
import { nameOf } from "./composables.ts";
import { reasonId, reasonsOf, type Reason, type StateChange } from "./run-reasons.ts";
import { createStateNames } from "./state-names.ts";

export interface CountedReason {
  reason: Reason;
  count: number;
}
/** All runs of one call in the code, however many times it is on the page. */
export interface RunRecord {
  id: string;
  name: string;
  /** Key of the call. */
  call: string;
  /** Runs of what was on the page before. */
  reruns: number;
  /** How often it came onto the page. */
  entered: number;
  /** Milliseconds, with everything inside, and without other composables. */
  total: number;
  own: number;
  reasons: Map<string, CountedReason>;
  /** Times of the last runs, to tell what runs all the time. */
  recent: number[];
  /** A state was the reason at least once. */
  readsState: boolean;
  /** The one that ran last. */
  latest: WeakRef<Group>;
}
export interface RunRecorder {
  readonly records: ReadonlyMap<string, RunRecord>;
  start(): void;
  stop(): void;
  clear(): void;
  /** While new code is put in, runs are because of that. */
  isUpdatingCode: boolean;
}
interface Frame {
  g: Group;
  record: RunRecord;
  startedAt: number;
  inChildren: number;
  /** Time that the recorder itself had taken when it started. */
  recorderTime: number;
}

const RECENT = 60;
const MAX_CHANGES = 5;

export interface RecorderEvents {
  /** A composable that was on the page ran again. */
  onRerun(g: Group, record: RunRecord): void;
  /** Something ran or changed, so what is shown may be old. */
  onActivity(): void;
}

/** Listens to the runtime while the panel is open. Closed, the runtime only looks whether somebody listens. */
export const createRunRecorder = ({ onRerun, onActivity }: RecorderEvents, now: () => number = () => performance.now()): RunRecorder => {
  const records = new Map<string, RunRecord>();
  const nameState = createStateNames();
  /** Weak, because some readers leave the page before they run. */
  let changes = new WeakMap<Observer, StateChange[]>();
  let frames: Frame[] = [];
  let recorderTime = 0;

  const recordOf = (g: Group, name: string): RunRecord => {
    const id = `${String(g.key)}|${name}`;
    let record = records.get(id);
    if (!record) records.set(id, (record = { id, name, call: String(g.key), reruns: 0, entered: 0, total: 0, own: 0, reasons: new Map(), recent: [], readsState: false, latest: new WeakRef(g) }));
    return record;
  };

  const started = (g: Group, fn: (...args: any[]) => unknown, args: readonly unknown[]): void => {
    const from = now();
    const reasons = reasonsOf(g, fn, args, changes.get(g) ?? [], nameState, recorder.isUpdatingCode);
    changes.delete(g);
    const record = recordOf(g, fn.name || nameOf(g));
    if (reasons[0].kind === "new") record.entered++;
    else {
      record.reruns++;
      record.recent.push(from);
      if (record.recent.length > RECENT) record.recent.shift();
      for (const reason of reasons) {
        record.readsState ||= reason.kind === "state";
        const id = reasonId(reason);
        record.reasons.set(id, { reason, count: (record.reasons.get(id)?.count ?? 0) + 1 });
      }
      onRerun(g, record);
    }
    if (record.latest.deref() !== g) record.latest = new WeakRef(g);
    const startedAt = now();
    recorderTime += startedAt - from;
    frames.push({ g, record, startedAt, inChildren: 0, recorderTime });
  };

  const ended = (g: Group): void => {
    const frame = frames.at(-1);
    if (!frame) return; // it was running when the panel opened
    if (frame.g !== g) {
      frames = [];
      return;
    }
    frames.pop();
    const time = Math.max(0, now() - frame.startedAt - (recorderTime - frame.recorderTime));
    frame.record.total += time;
    frame.record.own += Math.max(0, time - frame.inChildren);
    const parent = frames.at(-1);
    if (parent) parent.inChildren += time;
    else onActivity();
  };

  /** A mistake in here must not stop the page. */
  const safely = <Args extends unknown[]>(work: (...args: Args) => void) => (...args: Args): void => {
    try {
      work(...args);
    } catch (error) {
      recorder.stop();
      console.error("The developer panel stopped recording.", error);
    }
  };

  const recorder: RunRecorder = {
    records,
    isUpdatingCode: false,
    start() {
      inspectRuns({ started: safely(started), ended: safely(ended) });
      observeChanges(safely((source, readers) => {
        const change: StateChange = { source, error: new Error() };
        for (const reader of readers) {
          // Whoever reads a derived state hears from that one.
          if (!("restartable" in reader)) continue;
          const known = changes.get(reader);
          if (!known) changes.set(reader, [change]);
          else if (known.length < MAX_CHANGES) known.push(change);
        }
        onActivity();
      }));
    },
    stop() {
      inspectRuns(null);
      observeChanges(null);
      changes = new WeakMap();
      frames = [];
    },
    clear() {
      records.clear();
    },
  };
  return recorder;
};

/** Runs per second lately. */
export const rateOf = ({ recent }: RunRecord, at: number): number => recent.filter((time) => at - time < 1000).length;
