import type { Orientation } from "../types";
import { asciiAt, viewOf, type Bytes } from "./bytes";

export interface ExifSummary {
  orientation: Orientation;
  hasLocation: boolean;
}

const ORIENTATION = 0x0112;
const GPS_DIRECTORY = 0x8825;
const GPS_LATITUDE = 2;
const GPS_LONGITUDE = 4;

export const asOrientation = (value: number): Orientation => (value >= 1 && value <= 8 ? value : 1) as Orientation;

/** `tiff` starts at the byte order mark. Broken metadata only costs the metadata, never the picture. */
export const readExif = (tiff: Uint8Array): ExifSummary => {
  const summary: ExifSummary = { orientation: 1, hasLocation: false };
  const order = asciiAt(tiff, 0, 2);
  if (order !== "II" && order !== "MM") return summary;
  const little = order === "II";
  const view = viewOf(tiff);
  const eachEntry = (directory: number, visit: (tag: number, value: number) => void) => {
    const count = view.getUint16(directory, little);
    for (let i = 0; i < count; i++) visit(view.getUint16(directory + 2 + i * 12, little), directory + 10 + i * 12);
  };
  try {
    eachEntry(view.getUint32(4, little), (tag, value) => {
      if (tag === ORIENTATION) summary.orientation = asOrientation(view.getUint16(value, little));
      // Many cameras write a GPS directory that only holds a version number.
      if (tag === GPS_DIRECTORY) {
        eachEntry(view.getUint32(value, little), (gpsTag) => {
          if (gpsTag === GPS_LATITUDE || gpsTag === GPS_LONGITUDE) summary.hasLocation = true;
        });
      }
    });
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
  }
  return summary;
};

export const EXIF_PREFIX = "Exif\0\0";

/** PNG and WebP should hold bare TIFF data, but some programs keep the JPEG prefix. */
export const readPrefixedExif = (bytes: Uint8Array): ExifSummary =>
  readExif(asciiAt(bytes, 0, 6) === EXIF_PREFIX ? bytes.subarray(6) : bytes);

/** XMP repeats the coordinates as text. */
export const xmpHasLocation = (bytes: Uint8Array): boolean => /GPSL(?:atitude|ongitude)/.test(new TextDecoder("latin1").decode(bytes));

/** The smallest TIFF block that still carries the orientation. */
export const orientationTiff = (orientation: Orientation): Bytes => new Uint8Array([
  0x4d, 0x4d, 0, 42, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, orientation, 0, 0, 0, 0, 0, 0,
]);
