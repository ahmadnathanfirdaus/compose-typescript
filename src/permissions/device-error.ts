export type DeviceErrorKind = "denied" | "not-found" | "in-use" | "unsupported" | "insecure" | "timeout" | "unknown";

/** A failure as a value: hooks put it in their `error` field instead of throwing. */
export interface DeviceError {
  readonly kind: DeviceErrorKind;
  /** Ready to show to the person. */
  readonly message: string;
  /** What the browser reported. */
  readonly cause?: unknown;
}

const MESSAGES: Record<DeviceErrorKind, (subject: string) => string> = {
  denied: (s) => `Permission for ${s} was not given.`,
  "not-found": (s) => `This device could not find ${s}.`,
  "in-use": (s) => `Could not use ${s}. Another app may be using it.`,
  unsupported: (s) => `This browser does not support ${s}.`,
  insecure: (s) => `${s} only works over HTTPS.`,
  timeout: (s) => `No answer from ${s}. Try again.`,
  unknown: (s) => `Could not use ${s}. Try again.`,
};
export const deviceError = (kind: DeviceErrorKind, subject: string, cause?: unknown): DeviceError =>
  ({ kind, message: MESSAGES[kind](subject), ...(cause !== undefined && { cause }) });

const KIND_BY_NAME: Record<string, DeviceErrorKind> = {
  NotAllowedError: "denied", SecurityError: "denied",
  NotFoundError: "not-found", OverconstrainedError: "not-found",
  NotReadableError: "in-use", AbortError: "in-use",
  NotSupportedError: "unsupported", TimeoutError: "timeout",
};
/** Location errors have a number instead of a name. */
const KIND_BY_LOCATION_CODE: DeviceErrorKind[] = ["unknown", "denied", "not-found", "timeout"];

export const toDeviceError = (cause: unknown, subject: string): DeviceError => {
  const { name, code } = (cause ?? {}) as { name?: string; code?: number };
  const kind = name === undefined ? KIND_BY_LOCATION_CODE[code ?? 0] : KIND_BY_NAME[name];
  return deviceError(kind ?? "unknown", subject, cause);
};

/** Why a feature cannot be used here, or null when it can. Some browsers keep an API on http that then never works. */
export const findObstacle = (subject: string, hasApi: () => boolean, needsHttps = true): DeviceError | null => {
  if (needsHttps && window.isSecureContext === false) return deviceError("insecure", subject);
  return hasApi() ? null : deviceError("unsupported", subject);
};
