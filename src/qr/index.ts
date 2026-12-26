/**
 * Reading and drawing codes, without a look. The part of the library that reads is only downloaded when somebody scans, and it does
 * not come with QrCode. What people see around the camera is in compose-typescript/ui/qr.
 */
export { rememberQrScanner, type QrScannerOptions } from "./scanner/remember-qr-scanner.ts";
export type { PictureProblem, QrScannerState } from "./scanner/qr-scanner-state.ts";
export { QrScannerPreview, type QrScannerPreviewProps } from "./scanner/qr-scanner-preview.ts";
export { scanQrImage, type ScanQrImageOptions } from "./scanner/scan-qr-image.ts";
export type { CodeCorners, CodeFormat, CodePoint, DetectedCode } from "./types.ts";

export { readQrContent, type AddressWarning, type QrAddress, type QrContent, type QrEmail, type QrPhone, type QrText, type QrWifi } from "./content/read-qr-content.ts";
export type { QrContact } from "./content/contact.ts";

export { QrCode, type QrCodeProps } from "./code/qr-code.ts";
export type { QrLook, QrPicture } from "./code/qr-layout.ts";
export type { QrDots } from "./code/qr-path.ts";
export { fitsQrCode, QrTextTooLong, type ErrorCorrection } from "./code/qr-matrix.ts";
export { createQrCodeFile, downloadQrCode, type QrDownloadOptions, type QrFileOptions } from "./code/qr-code-file.ts";
