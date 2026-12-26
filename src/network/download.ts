import type { ProgressListener } from "./http-request.ts";

export interface DownloadedFile {
  blob: Blob;
  /** From the server, or else the last part of the address. */
  fileName: string;
}

/** Content-Length counts compressed bytes while the stream gives unpacked ones, so it says nothing in that case. */
const expectedBytes = (headers: Headers): number | null => {
  const length = Number(headers.get("Content-Length") ?? NaN);
  return Number.isFinite(length) && !headers.get("Content-Encoding") ? length : null;
};

/** Reads a body piece by piece. `onProgress` runs for every piece, also without a known size. */
export const readBlob = async (response: Response, onProgress?: ProgressListener): Promise<Blob> => {
  if (!response.body || !onProgress) return response.blob();
  const total = expectedBytes(response.headers);
  const reader = response.body.getReader();
  const pieces: Uint8Array<ArrayBuffer>[] = [];
  let received = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    pieces.push(value);
    received += value.byteLength;
    // Another site may hide Content-Encoding, which shows up as receiving more than was announced.
    onProgress(received, total !== null && received <= total ? total : null);
  }
  return new Blob(pieces, { type: response.headers.get("Content-Type") ?? "" });
};

const decode = (text: string): string => {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
};
/** A name is only a name: no folders and no control characters. */
const cleanName = (name: string): string => name.replace(/^.*[\\/]/, "").replace(/[\u0000-\u001f\u007f]/g, "").trim();

/** The name the server gives a file, or else the last part of the address. */
export const fileNameOf = (response: Response, url: string): string => {
  const header = response.headers.get("Content-Disposition") ?? "";
  const encoded = /filename\*\s*=\s*(?:utf-8|iso-8859-1)'[^']*'([^;]+)/i.exec(header)?.[1];
  const quoted = /filename\s*=\s*"((?:\\.|[^"\\])*)"/i.exec(header)?.[1].replace(/\\(.)/g, "$1");
  const bare = /filename\s*=\s*([^";]+)/i.exec(header)?.[1];
  const address = decode(url.split(/[?#]/)[0].split("/").pop() ?? "");
  return cleanName(encoded ? decode(encoded.trim()) : quoted ?? bare ?? "") || cleanName(address) || "download";
};

/** Browsers start saving after the click has been handled, some of them only after a confirmation. */
const RELEASE_AFTER_MS = 60_000;

/** Hands a file to the person, as if they had clicked a download link. Call it from an event handler. */
export const saveBlob = (blob: Blob, fileName: string): void => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), RELEASE_AFTER_MS);
};
