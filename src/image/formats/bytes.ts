export type Bytes = Uint8Array<ArrayBuffer>;

export const viewOf = (bytes: Uint8Array): DataView => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

/** Shorter than asked when the bytes end early. */
export const asciiAt = (bytes: Uint8Array, offset: number, length: number): string =>
  String.fromCharCode(...bytes.subarray(offset, offset + length));

export const asciiBytes = (text: string): Bytes => Uint8Array.from(text, (char) => char.charCodeAt(0));

export const joinBytes = (parts: Uint8Array[]): Bytes => {
  const result = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }
  return result;
};
