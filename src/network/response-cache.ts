export interface CachePolicy {
  /** How long an answer is used without asking the server. */
  ttlMillis: number;
  /** How long after that the old answer is still given at once, while a new one is fetched in the background. */
  staleMillis?: number;
  /** Labels to invalidate by, e.g. ["groups"]. */
  tags?: readonly string[];
}
export interface CacheLimits {
  /** Defaults to 100 answers. The ones unused for longest go first. */
  maxEntries?: number;
  /** Defaults to 5 million characters of JSON in total. */
  maxChars?: number;
}
/** With a `prefix` ("/api/groups"), everything whose path starts with it; with a `tag`, everything labelled so. */
export type CacheTarget = { prefix: string } | { tag: string };

export interface HttpCache {
  invalidate(target: CacheTarget): void;
  /** Call this when someone signs in or out. */
  clear(): void;
}

interface Entry {
  text: string;
  path: string;
  tags: Set<string>;
  storedAt: number;
}

export const normalizePath = (path: string): string => `/${path.replace(/^\/+/, "")}`;

/** Answers as text, so every reader gets its own copy and cannot change what others see. */
export class ResponseCache implements HttpCache {
  /** Changes with every invalidation. An answer requested before that is already old and must not be stored. */
  version = 0;
  private readonly entries = new Map<string, Entry>();
  private chars = 0;
  private readonly maxEntries: number;
  private readonly maxChars: number;

  constructor({ maxEntries = 100, maxChars = 5_000_000 }: CacheLimits, private readonly onInvalidate: () => void) {
    this.maxEntries = maxEntries;
    this.maxChars = maxChars;
  }

  read(key: string, { ttlMillis, staleMillis = 0, tags = [] }: CachePolicy): { text: string; isFresh: boolean } | null {
    const entry = this.entries.get(key);
    if (!entry) return null;
    const age = Date.now() - entry.storedAt;
    if (age >= ttlMillis + staleMillis) return null;
    for (const tag of tags) entry.tags.add(tag);
    // A Map keeps insertion order, so moving the entry to the end marks it as recently used.
    this.entries.delete(key);
    this.entries.set(key, entry);
    return { text: entry.text, isFresh: age < ttlMillis };
  }

  write(key: string, path: string, text: string, tags: readonly string[] = []): void {
    this.remove(key);
    if (text.length > this.maxChars) return;
    this.entries.set(key, { text, path: normalizePath(path), tags: new Set(tags), storedAt: Date.now() });
    this.chars += text.length;
    for (const oldest of this.entries.keys()) {
      if (this.entries.size <= this.maxEntries && this.chars <= this.maxChars) break;
      this.remove(oldest);
    }
  }

  invalidate(target: CacheTarget): void {
    const matches = "tag" in target
      ? (entry: Entry) => entry.tags.has(target.tag)
      : (entry: Entry) => entry.path.startsWith(normalizePath(target.prefix));
    for (const [key, entry] of [...this.entries]) if (matches(entry)) this.remove(key);
    this.expireRequests();
  }

  clear(): void {
    this.entries.clear();
    this.chars = 0;
    this.expireRequests();
  }

  private remove(key: string): void {
    this.chars -= this.entries.get(key)?.text.length ?? 0;
    this.entries.delete(key);
  }
  private expireRequests(): void {
    this.version++;
    this.onInvalidate();
  }
}
