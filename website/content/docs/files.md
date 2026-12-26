---
title: Files and images
description: Choosing files, making pictures smaller before they are sent, and uploads that survive a lost connection.
---
## Choose

`rememberFilePicker()` from `compose-typescript/files` opens the window of the system from any button. It checks type, size, and number, and tells which files did not fit.

```ts
const AddPhotos = (add: (files: File[]) => void) => {
  const picker = rememberFilePicker({
    accept: "image/*",
    multiple: true,
    maxBytes: 25 * 1024 * 1024,
    onPick: ({ files }) => add(files),
  });
  Button({ onClick: picker.open }, () => Text("Add photos"));
};
```

`FileDropZone` accepts dropped files, and `onPasteFiles()` pasted ones. They check in the same way. See [the examples](ui:/components/file-upload).

> These checks help people. They protect nothing, because a request can be made without your page. The server has to check every file again.

## Pictures

`processImage()` from `compose-typescript/image` turns, crops, resizes, and compresses in a background worker, so the page stays usable.

```ts
import { IMAGE_PRESETS, processImage } from "compose-typescript/image";

export const prepare = async (photo: File, signal: AbortSignal) => {
  const { file, before, after } = await processImage(photo, { ...IMAGE_PRESETS.medium, signal });
  console.info(`${before.bytes} bytes became ${after.bytes}`);
  return file;
};
```

- The place, the camera, and the time are always removed. Without any options, that is all it does, and the picture itself is untouched.
- `targetBytes` lowers the quality first and then the size, until the file is small enough.
- `format: "auto"` picks WebP, or JPEG or PNG where WebP cannot be written, and keeps the original when that is smaller.
- `notes` in the result tells what went differently, for example that a type was not possible.

`estimateSize()` says how large each choice would be without making it, for a question such as "Medium, about 1.2 MB". `readImageInfo()` reads the size and the type from the start of the file.

`rememberObjectUrl(file)` gives an address for a file that is still on the device, for a preview before the upload. It is `null` at first, and is given back to the browser when nobody shows it.

HEIC photos from an iPhone mostly open in Safari only. `canDecode("heic")` tells whether this browser can.

## Uploads

`createUploadManager()` is a queue. It sends three files at a time, waits while the device is offline, and tries again after a passing failure. Every upload has state for its progress, so a list of them updates by itself.

```ts
class PhotosViewModel extends ViewModel {
  readonly uploads = createUploadManager<{ id: number }>({
    upload: (file, { signal, onProgress }) => {
      const body = new FormData();
      body.set("file", file);
      return http.post("/photos", body, { signal, onUploadProgress: onProgress, timeoutMillis: Infinity });
    },
  });

  protected override onCleared() {
    this.uploads.dispose();
  }
}
```

For a progress of your own, `rememberTransferRate(sentBytes, isMoving)` tells how many bytes go out in a second, or `null` while there is too little to go by.

A request in one piece starts over when the connection is lost. For large files, give a `transport` that sends parts. It is an object with five functions, for creating an upload, asking how far it is, sending a part, finishing, and cancelling, and your server has to support them. An unfinished upload then continues, even after a reload, when the person picks the same file again.

[UploadList and UploadSummary](ui:/components/file-upload) of Compose UI show all of this, with buttons to pause, repeat, and cancel.
