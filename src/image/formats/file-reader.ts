import type { Bytes } from "./bytes";

const WINDOW = 64 * 1024;

/** Reads parts of a file on demand, so a 20 MB photo does not have to be loaded to learn its size. */
export interface FileReaderWindow {
  readonly size: number;
  /** Exactly `length` bytes. Throws a RangeError past the end of the file. */
  read(offset: number, length: number): Promise<Bytes>;
}

export const createFileWindow = (file: Blob): FileReaderWindow => {
  let start = 0;
  let loaded: Bytes = new Uint8Array(0);
  return {
    size: file.size,
    read: async (offset, length) => {
      if (offset < 0 || length < 0 || offset + length > file.size) throw new RangeError("The picture file is cut off.");
      if (offset < start || offset + length > start + loaded.length) {
        loaded = new Uint8Array(await file.slice(offset, offset + Math.max(length, WINDOW)).arrayBuffer());
        start = offset;
      }
      return loaded.subarray(offset - start, offset - start + length);
    },
  };
};
