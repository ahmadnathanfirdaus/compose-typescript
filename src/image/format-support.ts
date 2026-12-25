import type { EncodableType, ImageType } from "./types";

const answers = new Map<string, Promise<boolean>>();

const once = (key: string, ask: () => Promise<boolean>): Promise<boolean> => {
  const known = answers.get(key);
  if (known) return known;
  // Offline the probe itself may fail to load. That says nothing about the browser, so it is asked again next time.
  const answer = ask().catch(() => (answers.delete(key), false));
  answers.set(key, answer);
  return answer;
};

/** Whether this browser can write a type. `processImage` checks this by itself and falls back to another type. */
export const canEncode = (type: EncodableType): Promise<boolean> =>
  once(`encode ${type}`, async () => (await import("./canvas/format-probes")).probeEncode(type));

/** Whether this browser can open a type. HEIC, the default of iPhones, mostly only opens in Safari. */
export const canDecode = (type: ImageType): Promise<boolean> =>
  once(`decode ${type}`, async () => (await import("./canvas/format-probes")).probeDecode(type));
