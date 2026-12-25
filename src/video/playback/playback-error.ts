/** Browsers also report "unsupported" for an address that does not exist. */
export type PlaybackErrorKind = "network" | "decode" | "unsupported" | "unknown";

export interface PlaybackError {
  readonly kind: PlaybackErrorKind;
  /** For the log. Players show the text from their labels. */
  readonly message: string;
  readonly cause?: unknown;
}

const MESSAGES: Record<PlaybackErrorKind, string> = {
  network: "The connection was lost while loading the media.",
  decode: "The media file is damaged, or this browser cannot read it.",
  unsupported: "The media was not found, or this browser does not support its type.",
  unknown: "The media could not be played.",
};
export const playbackError = (kind: PlaybackErrorKind, cause?: unknown): PlaybackError =>
  ({ kind, message: MESSAGES[kind], ...(cause !== undefined && { cause }) });

/** Index is MediaError.code. */
const KIND_BY_CODE: PlaybackErrorKind[] = ["unknown", "unknown", "network", "decode", "unsupported"];

export const errorOf = (el: HTMLMediaElement): PlaybackError => {
  // Without a connection every browser gives a different code.
  const kind = navigator.onLine === false ? "network" : el.error ? KIND_BY_CODE[el.error.code] ?? "unknown" : "unsupported";
  return playbackError(kind, el.error ?? undefined);
};
