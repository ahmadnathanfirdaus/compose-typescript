import { ImageError } from "../image-error";
import type { PlainError } from "./messages";

export const toPlainError = (error: unknown): PlainError => ({
  kind: error instanceof ImageError ? error.kind : error instanceof RangeError ? "range" : "other",
  message: error instanceof Error ? error.message : String(error),
});

export const fromPlainError = ({ kind, message }: PlainError): Error => {
  if (kind === "range") return new RangeError(message);
  return new ImageError(kind === "other" ? "worker" : kind, { message });
};
