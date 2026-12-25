import type { ImageBackend, Surface } from "../canvas/backend";
import { ImageError } from "../image-error";
import { mimeOf } from "../mime-types";
import type { EncodableType } from "../types";
import { formatCandidates } from "./output-format";

/** Types a backend turned out not to write, so later pictures do not try again. */
const unwritable = new WeakMap<ImageBackend, Set<EncodableType>>();

const tryEncode = async (backend: ImageBackend, surface: Surface, type: EncodableType, quality: number): Promise<Blob | null> => {
  const known = unwritable.get(backend) ?? new Set();
  unwritable.set(backend, known);
  if (known.has(type)) return null;
  const blob = await surface.encode(type, quality);
  if (blob?.type === mimeOf(type)) return blob;
  if (blob) known.add(type);
  return null;
};

export interface Encoded {
  blob: Blob;
  type: EncodableType;
}

/** Writes the wanted type, or the best type this browser can write instead. */
export const encodeSurface = async (
  backend: ImageBackend, surface: Surface, wanted: EncodableType, quality: number, mayBeTransparent: boolean,
): Promise<Encoded> => {
  const first = await tryEncode(backend, surface, wanted, quality);
  if (first) return { blob: first, type: wanted };
  // Reading every pixel is slow, so only when the answer matters.
  const transparent = mayBeTransparent && surface.hasTransparentPixels();
  for (const type of formatCandidates(wanted, transparent).slice(1)) {
    const blob = await tryEncode(backend, surface, type, quality);
    if (blob) return { blob, type };
  }
  throw new ImageError("encode");
};
