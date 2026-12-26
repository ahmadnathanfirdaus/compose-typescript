---
title: QR codes
description: Read codes with the camera or from a picture, and draw your own as part of the page.
components: QrCode, QrScannerPreview
---
Reading and drawing are in `compose-typescript/qr`. The scanner with a frame, a light, and buttons is the [QrScanner](ui:/components/qr-scanner) of Compose UI.

## Show a code

::example qr/code

It is SVG in the exported HTML, and stays black on white in dark mode, because that is what scanners read best. Put the address next to it as a link, for people who cannot scan.

- With a `picture` in the middle, the error correction is "high", and the code grows where that is needed.
- `downloadQrCode({ text, type: "svg" })` saves it.
- For a text that people type, ask `fitsQrCode(text)` first. With the usual error correction, a code holds about 2,300 letters without accents.

## Scan a code

```ts
const Scan = (found: (text: string) => void) => {
  const scanner = rememberQrScanner({ onScan: ({ text }) => found(text) });
  QrScannerPreview({ scanner, contentDescription: "Picture of the camera" });
  Button({ onClick: () => void scanner.start() }, () => Text("Scan"));
};
```

`QrScannerPreview` shows the picture of the camera and nothing else, for a scanner that you draw yourself.

- The camera needs https. `localhost` works too. Reading from a picture works without it.
- QR codes work in every browser. Other `formats` need `BarcodeDetector`, which is mostly in Chrome on Android.
- A code that stays in view is reported once. `repeatAfterMillis` says how long it has to be gone to count as new.
- Only the code nearest to the middle is reported. With `multiple: true` all of them are.
- `scanner.pause()` keeps the camera on while you ask something, and `scanner.resume()` goes on.

### A code is written by a stranger

The scanner never opens anything. Show where an address goes, ask, and only open https.

```ts
const content = readQrContent("https://bank.example@other.example/login");
if (content.type === "url") {
  content.host; // "other.example"
  content.warnings; // ["has-login"]
}
```

`readQrContent()` knows addresses, wifi, contacts, mail, and phone numbers. It warns about http, about a login in front of the host, and about letters of other alphabets. No warning does not mean that an address is honest. `javascript:` and the like stay text.

## Read a picture

`await scanQrImage(file)` gives every code in a picture, with its corners. The list is empty when there is none. A file that cannot be opened throws an `ImageError`.

## Test it

```ts
import { afterEach, expect, test } from "vitest";
import { createFakeQrCamera, restoreBrowser } from "compose-typescript/qr/testing";

afterEach(restoreBrowser);

test("shows what was scanned", async () => {
  const camera = createFakeQrCamera();
  // Render your page and press its button here. Then:
  await camera.show("https://example.com/menu");
  expect(document.body.textContent).toContain("example.com");
});
```

## Options

::components
