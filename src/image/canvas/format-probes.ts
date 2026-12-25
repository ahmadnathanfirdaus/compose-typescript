import { mimeOf } from "../mime-types";
import type { EncodableType, ImageType } from "../types";
import { createDocumentBackend, createOffscreenBackend, probeEncoder } from "./canvas-backend";

/** The smallest pictures of 2 by 2 pixels. Whether one opens is the only reliable answer a browser gives. */
const SAMPLES: Partial<Record<ImageType, string>> = {
  webp: "UklGRi4AAABXRUJQVlA4ICIAAABwAQCdASoCAAIADMDOJaACdAFAAAD+144MPUrfroogAAAA",
  avif: "AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADrbWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAAAAAAAOcGl0bQAAAAAAAQAAAB5pbG9jAAAAAEQAAAEAAQAAAAEAAAETAAAAFAAAAChpaW5mAAAAAAABAAAAGmluZmUCAAAAAAEAAGF2MDFDb2xvcgAAAABqaXBycAAAAEtpcGNvAAAAFGlzcGUAAAAAAAAAAgAAAAIAAAAQcGl4aQAAAAADCAgIAAAADGF2MUOBAAwAAAAAE2NvbHJuY2x4AAEADQAGgAAAABdpcG1hAAAAAAAAAAEAAQQBAoMEAAAAHG1kYXQSAAoFGAA+RCAyCR+QAABAAACfBA==",
  heic: "AAAAJGZ0eXBoZWljAAAAAG1pZjFNaVBybWlhZk1pSEJoZWljAAABh21ldGEAAAAAAAAAIWhkbHIAAAAAAAAAAHBpY3QAAAAAAAAAAAAAAAAAAAAAJGRpbmYAAAAcZHJlZgAAAAAAAAABAAAADHVybCAAAAABAAAADnBpdG0AAAAAAAEAAAAjaWluZgAAAAAAAQAAABVpbmZlAgAAAAABAABodmMxAAAAAOdpcHJwAAAAxmlwY28AAAATY29scm5jbHgAAgACAAaAAAAADGNsbGkAywBAAAAAFGlzcGUAAAAAAAAAAgAAAAIAAAAJaXJvdAAAAAAQcGl4aQAAAAADCAgIAAAAcmh2Y0MBA3AAAACwAAAAAAAe8AD8/fj4AAALA6AAAQAXQAEMAf//A3AAAAMAsAAAAwAAAwAecCShAAEAJEIBAQNwAAADALAAAAMAAAMAHqAUIEHAoQQYh7kWVTcCAgYAgKIAAQAJRAHAY4shAUyQAAAAGWlwbWEAAAAAAAAAAQABBoECAwWGhAAAAB5pbG9jAAAAAEQAAAEAAQAAAAEAAAG7AAAAOwAAAAFtZGF0AAAAAAAAAEsAAAA3KAGvo1f9M0j0qKjoBWGeYfHmReAhXZvn//+sUAD07SDhnY7QwDw9KQ7Rfcu51WPHgKah/MAEFA==",
};

const decodes = async (type: ImageType): Promise<boolean> => {
  const sample = SAMPLES[type];
  if (!sample) return true; // Every browser opens JPEG, PNG, and GIF.
  const file = new Blob([Uint8Array.from(atob(sample), (char) => char.charCodeAt(0))], { type: mimeOf(type) });
  const backend = typeof document === "undefined" ? createOffscreenBackend() : createDocumentBackend();
  const picture = await backend.decode(file, null);
  picture.close();
  return picture.width === 2;
};

/** A probe that cannot run at all, for example while exporting HTML, also means no. */
const orFalse = (answer: Promise<boolean>): Promise<boolean> => answer.catch(() => false);

export const probeDecode = (type: ImageType): Promise<boolean> => orFalse(decodes(type));
export const probeEncode = (type: EncodableType): Promise<boolean> => orFalse(probeEncoder(type));
