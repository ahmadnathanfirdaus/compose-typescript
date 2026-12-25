/** Remembers which session belongs to which file, so an upload can continue after the page was reloaded. */
export interface UploadRecordStore {
  /** The session id, or null. */
  find(key: string): string | null;
  save(key: string, sessionId: string): void;
  remove(key: string): void;
  /** The records contain file names, so call this when someone signs out. */
  clear(): void;
}

/**
 * A browser gives no path or id for a picked file, so name, size, and date have to do.
 * `scope` keeps apart what may not continue each other, such as two accounts or purposes.
 */
export const uploadRecordKey = (file: File, scope = ""): string =>
  JSON.stringify([scope, file.name, file.size, file.lastModified]);

type Records = Record<string, { sessionId: string; savedAt: number }>;

export interface LocalUploadRecordsOptions {
  storageKey?: string;
  /** Records older than this are dropped. Defaults to 7 days. */
  maxAgeMillis?: number;
  /** Defaults to 50; the oldest go first. */
  maxRecords?: number;
}

const isRecords = (value: unknown): value is Records =>
  typeof value === "object" && value !== null && !Array.isArray(value) &&
  Object.values(value).every((r) => typeof r?.sessionId === "string" && typeof r?.savedAt === "number");

/** Keeps the records in localStorage, or only in memory when the browser blocks it or it is full. */
export const localUploadRecords = (options: LocalUploadRecordsOptions = {}): UploadRecordStore => {
  const { storageKey = "compose-typescript:uploads", maxAgeMillis = 7 * 24 * 60 * 60 * 1000, maxRecords = 50 } = options;
  let memory: Records | null = null;

  const stored = (): Records => {
    if (memory) return memory;
    try {
      const value: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "{}");
      return isRecords(value) ? value : {};
    } catch {
      return {};
    }
  };
  /** Read again every time, because other tabs write here too. */
  const read = (): Records => {
    const oldest = Date.now() - maxAgeMillis;
    const kept = Object.entries(stored()).filter(([, r]) => r.savedAt > oldest).sort((a, b) => b[1].savedAt - a[1].savedAt);
    return Object.fromEntries(kept.slice(0, maxRecords));
  };
  const write = (records: Records): void => {
    try {
      if (Object.keys(records).length) localStorage.setItem(storageKey, JSON.stringify(records));
      else localStorage.removeItem(storageKey);
      memory = null;
    } catch {
      memory = records;
    }
  };

  return {
    find: (key) => read()[key]?.sessionId ?? null,
    save: (key, sessionId) => {
      const { [key]: _, ...others } = read();
      // First, so that it stays when records of the same moment go over the limit.
      const entries = Object.entries({ [key]: { sessionId, savedAt: Date.now() }, ...others });
      write(Object.fromEntries(entries.slice(0, maxRecords)));
    },
    remove: (key) => {
      const { [key]: _, ...others } = read();
      write(others);
    },
    clear: () => write({}),
  };
};
