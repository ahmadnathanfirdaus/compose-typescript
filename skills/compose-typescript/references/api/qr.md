# compose-typescript/qr

## Composables

```text
QrCode(p)
QrCode p: text: string; contentDescription: string; errorCorrection?: "high" | "low" | "medium" | "quartile"; quietZone?: number; color?: string; backgroundColor?: string; dots?: "rounded" | "square"; picture?: QrPicture; modifier?
QrScannerPreview(options)
QrScannerPreview options: scanner: QrScannerState; contentDescription: string; modifier?; mirrored?: boolean; contentScale?: "cover" | "contain"
```

## Composables that return a value

```text
rememberQrScanner(options): QrScannerState
rememberQrScanner options: onScan: (code: DetectedCode) => void; formats?: readonly CodeFormat[]; repeatAfterMillis?: number; multiple?: boolean; framesPerSecond?: number; facing?: "back" | "front"; deviceId?: string; resolution?: Resolution
```

## Functions, classes, and constants

```text
QrScannerState = class (camera: CameraState, rules, tell: (code: DetectedCode) => void)
QrScannerState rules: formats: readonly CodeFormat[]; repeatAfterMillis: number; multiple: boolean; framesPerSecond: number
QrScannerState: camera, isSupported, unsupportedReason, error, isActive, isStarting, isPaused, codes, lastScan, frameSize, isReadingImage, imageProblem
QrScannerState.start(): Promise<boolean>
QrScannerState.stop()
QrScannerState.pause()
QrScannerState.resume()
QrScannerState.scanImage(image: Blob | PictureSource): Promise<readonly DetectedCode[]>
QrScannerState.watch(video: HTMLVideoElement, isCropped: boolean): () => void
QrScannerState.follow(stream: MediaStream): () => void
QrTextTooLong = class (text: string, level: "high" | "low" | "medium" | "quartile")
createQrCodeFile(options): Promise<Blob>
createQrCodeFile options: text: string; type?: "svg" | "png"; size?: number; errorCorrection?: "high" | "low" | "medium" | "quartile"; quietZone?: number; color?: string; backgroundColor?: string; dots?: "rounded" | "square"; picture?: QrPicture
downloadQrCode(options): Promise<void>
downloadQrCode options: text: string; fileName?: string; type?: "svg" | "png"; size?: number; errorCorrection?: "high" | "low" | "medium" | "quartile"; quietZone?: number; color?: string; backgroundColor?: string; dots?: "rounded" | "square"; picture?: QrPicture
fitsQrCode(text: string, errorCorrection?: "high" | "low" | "medium" | "quartile"): boolean
readQrContent(text: string): QrContent
scanQrImage(image: Blob | PictureSource, options?: { formats?: readonly CodeFormat[] }): Promise<DetectedCode[]>
```

## Types

```text
type AddressWarning = "not-encrypted" | "has-login" | "other-letters"
type CodeCorners = readonly [CodePoint, CodePoint, CodePoint, CodePoint]
type CodeFormat = | "qr_code" | "aztec" | "codabar" | "code_39" | "code_93" | "code_128" | "data_matrix" | "ean_8" | "ean_13" | "itf" | "pdf417" | "upc_a" | "upc_e"
type CodePoint: x: number; y: number
type DetectedCode: text: string; format: CodeFormat; corners: CodeCorners
type ErrorCorrection = "low" | "medium" | "quartile" | "high"
type PictureProblem = "no-code" | "not-readable"
type QrAddress: type: "url"; url: string; host: string; warnings: AddressWarning[]
type QrContact: type: "contact"; name: string; organization: string | null; phones: string[]; emails: string[]; websites: string[]; address: string | null
type QrContent: type: "url" or "contact" or "email" or "phone" or "text" or "wifi"; text: string; url?: string; host?: string; warnings?: AddressWarning[]; name?: string; organization?: string | null; phones?: string[]; emails?: string[]; websites?: string[]; address?: string | null or string
type QrContent: subject?: string | null; body?: string | null; number?: string; password?: string | null; security?: "open" | "wep" | "wpa"; isHidden?: boolean
type QrDots = "square" | "rounded"
type QrEmail: type: "email"; address: string; subject: string | null; body: string | null
type QrLook: errorCorrection?: "high" | "low" | "medium" | "quartile"; quietZone?: number; color?: string; backgroundColor?: string; dots?: "rounded" | "square"; picture?: QrPicture
type QrPhone: type: "phone"; number: string
type QrPicture: src: string; size?: number
type QrText: type: "text"
type QrWifi: type: "wifi"; name: string; password: string | null; security: "open" | "wep" | "wpa"; isHidden: boolean
type ScanQrImageOptions: formats?: readonly CodeFormat[]
```

Types of options that are written out above: QrCodeProps, QrDownloadOptions, QrFileOptions, QrScannerOptions, QrScannerPreviewProps
