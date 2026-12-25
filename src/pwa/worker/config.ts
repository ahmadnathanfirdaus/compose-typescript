/** "never" leaves the request to the browser. It wins over everything else, so put it first. */
export type CacheStrategy = "network-first" | "cache-first" | "stale-while-revalidate" | "never";

export interface RuntimeRule {
  /** Regular expression for the path, or for the full address of another site. */
  addresses: string;
  strategy: CacheStrategy;
  /** Name of its cache. */
  name: string;
  maxEntries: number;
  maxAgeSeconds: number;
  /** network-first: how long to wait before the stored answer is used. */
  timeoutSeconds: number;
  /** Also keeps answers that are marked private or were asked for with an Authorization header. */
  personal: boolean;
}

/** Written into the worker by the build. */
export interface WorkerConfig {
  version: string;
  /** Name of the app, for push messages without a title. */
  name: string;
  /** Folder of the site, with a slash at both ends. */
  base: string;
  /** What is needed to start without a connection. The revision is null for files with a hash in their name. */
  precache: [url: string, revision: string | null][];
  /** Every file with a hash in its name. Others are left over from older versions. */
  assets: string[];
  /** Page for addresses that render in the browser; null when there is none. */
  shell: string | null;
  /** Regular expressions for the addresses of pages. */
  pages: { browser: string[]; exported: string[] };
  /** Files at the root that a page address such as /[name] would also match. */
  files: string[];
  /** Offline page per language prefix; "" is the first language. */
  offline: Record<string, string>;
  rules: RuntimeRule[];
  /** Requests that are sent again later when there was no connection. */
  queue: { addresses: string[]; methods: string[]; maxAgeSeconds: number } | null;
  /** Small one-color picture for the status bar on Android. */
  badge?: string;
}

export const EMPTY_CONFIG: WorkerConfig = {
  version: "dev", name: "", base: "/", precache: [], assets: [], shell: null, pages: { browser: [], exported: [] }, files: [], offline: {}, rules: [], queue: null,
};
