import type { AnimationSpec, CssTiming } from "./types.ts";

/** One sample per frame at 60 Hz, up to a size that is still cheap to parse. */
const samplesFor = (duration: number): number => Math.min(80, Math.max(2, Math.ceil(duration / 16)));

/** Turns any spec into timing the browser can run without JavaScript per frame. `sampled` ignores spec.timing. */
export const cssTimingOf = (spec: AnimationSpec, sampled = false): CssTiming => {
  if (!sampled && spec.timing) return spec.timing;
  if (spec.absolute) throw new Error("keyframes() for enter and exit transitions have to use fraction, not value.");
  const duration = spec.durationOf(0, 1, 0);
  if (duration === Infinity) throw new Error("Enter and exit transitions cannot use an infinite animation.");
  const count = samplesFor(duration);
  const points = Array.from({ length: count + 1 }, (_, i) =>
    i === count ? 1 : Math.round(spec.valueAt((duration * i) / count, 0, 1, 0).value * 10_000) / 10_000);
  return { duration, delay: 0, easing: `linear(${points.join(", ")})` };
};

/** Browsers without linear() get a plain curve of the same length. */
export const supportedEasing = (easing: string): string =>
  !easing.startsWith("linear(") || globalThis.CSS?.supports?.("animation-timing-function", "linear(0, 1)") ? easing : "ease-out";
