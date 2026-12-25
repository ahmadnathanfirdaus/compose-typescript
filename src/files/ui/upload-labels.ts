/** Everything about a group of uploads together. What was cancelled does not count. */
export interface UploadTotals {
  files: number;
  done: number;
  failed: number;
  /** 0 to 1, by size. */
  progress: number;
  sentBytes: number;
  totalBytes: number;
  /** null when nothing moves or it is too early to tell. */
  bytesPerSecond: number | null;
  secondsLeft: number | null;
  isOffline: boolean;
}

/** Words for uploads. Sizes and speeds are written by the framework, in the language of the page. */
export interface UploadLabels {
  waiting: string;
  /** Instead of `waiting` while there is no connection. */
  offline?: string;
  paused: string;
  done: string;
  cancelled: string;
  /** Turns an error into something a person can act on. */
  failed: (error: Error | null, file: File) => string;
  /** e.g. "2 minutes left". Left out without it. */
  remaining?: (seconds: number) => string;
  // Names of the buttons. They have only an icon, so say which file they are about: "Pause photo.jpg".
  pause: (fileName: string) => string;
  resume: (fileName: string) => string;
  retry: (fileName: string) => string;
  cancel: (fileName: string) => string;
  remove: (fileName: string) => string;
}
