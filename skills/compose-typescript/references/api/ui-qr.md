# compose-typescript/ui/qr

## Composables

```text
QrScanner(props)
QrScanner props: scanner: QrScannerState; labels?: Partial<QrScannerLabels>; autoStart?: boolean; imagePicker?: boolean; haptics?: boolean; modifier?; shape?; textStyle?; contentPadding?; colors?: { container?, content?, controls?, error?, frame?, icon?, mark?, scrim? }
QrScanner props: parts?: { button?, controls?, frame?, icon?, imageButton?, mark?, startButton?, status?, text? }
QrScannerDialog(options)
QrScannerDialog options: open: boolean; onDismissRequest: () => void; scanner: QrScannerState; closeOnBack?: boolean; modifier?; shape?; textStyle?; contentPadding?; colors?: { container?, content?, controls?, error?, frame?, icon?, mark?, scrim? }
QrScannerDialog options: parts?: { button?, controls?, frame?, icon?, imageButton?, mark?, startButton?, status?, text? }; labels?: Partial<QrScannerLabels>; imagePicker?: boolean; haptics?: boolean
```

## Functions, classes, and constants

```text
QrScannerDefaults: labels
```

## Types

```text
type QrScannerColors = "container" | "content" | "icon" | "error" | "frame" | "scrim" | "mark" | "controls"
type QrScannerLabels: scanner: string; picture: string; intro: string; start: string; retry: string; starting: string; aim: string; hint: string; found: string; paused: string; resume: string; light: string; otherCamera: string; cameras: string; zoom: string; chooseImage: string
type QrScannerLabels: readingImage: string; noCodeInImage: string; imageNotReadable: string; close: string; error: Record<DeviceErrorKind, string>
type QrScannerParts = "icon" | "text" | "startButton" | "imageButton" | "frame" | "mark" | "status" | "controls" | "button"
```

Types of options that are written out above: QrScannerDialogProps, QrScannerLook, QrScannerProps
