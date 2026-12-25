/**
 * Browsers write WebM recordings without their length, because they do not know it yet when they start. Players then
 * show no duration and cannot seek. This puts the length in, without reading or copying the rest of the file.
 */
const [EBML, SEGMENT, SEEK_HEAD, INFO, TIMECODE_SCALE, DURATION] = [0x1a45dfa3, 0x18538067, 0x114d9b74, 0x1549a966, 0x2ad7b1, 0x4489];
/** The part with the length is at the very start. */
const HEAD_BYTES = 64 * 1024;
const DEFAULT_SCALE = 1_000_000;

interface Entry {
  id: number;
  start: number;
  /** Where its content begins and ends. `end` is Infinity when the size was not known while recording. */
  content: number;
  end: number;
  sizeBytes: number;
}

/** Numbers here start with zeros that tell how long they are. */
const lengthOf = (first: number) => Math.clz32(first) - 23;

const readEntry = (bytes: Uint8Array, start: number): Entry | null => {
  const idBytes = lengthOf(bytes[start]);
  const sizeAt = start + idBytes;
  const sizeBytes = lengthOf(bytes[sizeAt]);
  if (!(idBytes >= 1 && idBytes <= 4 && sizeBytes >= 1 && sizeBytes <= 8) || sizeAt + sizeBytes > bytes.length) return null;
  let id = 0;
  for (let i = start; i < sizeAt; i++) id = id * 256 + bytes[i];
  let size = bytes[sizeAt] & (0xff >> sizeBytes);
  let isUnknown = size === 0xff >> sizeBytes;
  for (let i = 1; i < sizeBytes; i++) {
    size = size * 256 + bytes[sizeAt + i];
    isUnknown &&= bytes[sizeAt + i] === 0xff;
  }
  const content = sizeAt + sizeBytes;
  return { id, start, content, end: isUnknown ? Infinity : content + size, sizeBytes };
};
const childrenOf = (bytes: Uint8Array, parent: { content: number; end: number }): Entry[] => {
  const out: Entry[] = [];
  let at = parent.content;
  while (at < Math.min(parent.end, bytes.length)) {
    const entry = readEntry(bytes, at);
    if (!entry) break;
    out.push(entry);
    at = entry.end;
  }
  return out;
};

const sizeField = (size: number, length: number): Uint8Array<ArrayBuffer> => {
  const out = new Uint8Array(length);
  let rest = size;
  for (let i = length - 1; i >= 0; i--) {
    out[i] = rest % 256;
    rest = Math.floor(rest / 256);
  }
  out[0] |= 0x80 >> (length - 1);
  return out;
};
const durationField = (value: number): Uint8Array<ArrayBuffer> => {
  const out = new Uint8Array(11);
  out.set([DURATION >> 8, DURATION & 0xff, 0x88]);
  new DataView(out.buffer).setFloat64(3, value);
  return out;
};

/** The same file when it already has a length, or is not built as expected. */
export const withWebmDuration = async (file: Blob, durationMs: number): Promise<Blob> => {
  const bytes = new Uint8Array(await file.slice(0, HEAD_BYTES).arrayBuffer());
  const head = readEntry(bytes, 0);
  const segment = head?.id === EBML ? readEntry(bytes, head.end) : null;
  if (segment?.id !== SEGMENT) return file;
  const parts = childrenOf(bytes, segment);
  const info = parts.find((e) => e.id === INFO);
  if (!info || info.end > bytes.length) return file;

  const fields = childrenOf(bytes, info);
  const scaleField = fields.find((e) => e.id === TIMECODE_SCALE);
  const scale = scaleField ? bytes.slice(scaleField.content, scaleField.end).reduce((a, b) => a * 256 + b, 0) : DEFAULT_SCALE;
  const duration = durationField((durationMs * 1_000_000) / scale);
  const existing = fields.find((e) => e.id === DURATION);
  if (existing) {
    const view = new DataView(bytes.buffer, existing.content, existing.end - existing.content);
    const value = view.byteLength === 8 ? view.getFloat64(0) : view.byteLength === 4 ? view.getFloat32(0) : 0;
    if (value > 0) return file;
  }
  // A table of contents holds positions, which would all be wrong after inserting something.
  if (parts.some((e) => e.id === SEEK_HEAD && e.start < info.start)) return file;

  const kept = fields.filter((e) => e !== existing).map((e) => bytes.slice(e.start, e.end));
  const contentBytes = kept.reduce((sum, part) => sum + part.length, 0) + duration.length;
  const newInfo = [bytes.slice(info.start, info.start + 4), sizeField(contentBytes, 4), ...kept, duration];
  const grownBy = 8 + contentBytes - (info.end - info.start);
  const beforeInfo = bytes.slice(0, info.start);
  if (segment.end !== Infinity) {
    beforeInfo.set(sizeField(segment.end - segment.content + grownBy, segment.sizeBytes), segment.content - segment.sizeBytes);
  }
  return new Blob([beforeInfo, ...newInfo, file.slice(info.end)], { type: file.type });
};
