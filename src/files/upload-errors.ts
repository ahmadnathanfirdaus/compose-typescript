/** Errors are recognized by shape, so transports do not have to use HttpClient. */
interface ErrorHints {
  status?: unknown;
  isRetryable?: unknown;
}
const hints = (error: unknown): ErrorHints => (typeof error === "object" && error !== null ? (error as ErrorHints) : {});

export const statusOf = (error: unknown): number | null => {
  const { status } = hints(error);
  return typeof status === "number" ? status : null;
};
export const isGone = (error: unknown): boolean => [404, 410].includes(statusOf(error)!);
export const isConflict = (error: unknown): boolean => statusOf(error) === 409;

/** fetch reports a lost connection as a TypeError. */
export const isTemporary = (error: unknown): boolean => {
  const { isRetryable } = hints(error);
  return typeof isRetryable === "boolean" ? isRetryable : error instanceof TypeError;
};

export const toError = (cause: unknown): Error =>
  cause instanceof Error ? cause : new Error("The upload failed.", { cause });

export class SessionGoneError extends Error {
  readonly status = 410;

  constructor() {
    super("The upload session is gone on the server.");
    this.name = "SessionGoneError";
  }
}
