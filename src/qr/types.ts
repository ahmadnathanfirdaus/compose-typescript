export interface CodePoint {
  x: number;
  y: number;
}
/** The outer corners, clockwise. The first one is the top left corner of the code itself, also when it is turned. */
export type CodeCorners = readonly [CodePoint, CodePoint, CodePoint, CodePoint];

/** The names browsers use. Every browser reads "qr_code"; the others need BarcodeDetector, which is in Chrome on Android. */
export type CodeFormat =
  | "qr_code" | "aztec" | "codabar" | "code_39" | "code_93" | "code_128" | "data_matrix" | "ean_8" | "ean_13" | "itf" | "pdf417" | "upc_a" | "upc_e";

export interface DetectedCode {
  /** What the code says. Written by a stranger: never open it, or put it into a page as HTML, without a look at it. See readQrContent(). */
  text: string;
  format: CodeFormat;
  /** In px of the camera picture (`frameSize` of the scanner), or of the picture that was read. */
  corners: CodeCorners;
}
export interface PictureSize {
  width: number;
  height: number;
}
