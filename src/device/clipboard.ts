import { notePermissionAnswer } from "../permissions/permission-answers.ts";
import { copyText } from "./copy-text.ts";
import { DeviceState, rememberDeviceState } from "./device-state.ts";

const PNG = "image/png";

/** PNG is the only kind of picture every browser accepts on the clipboard. */
const toPng = async (image: Blob): Promise<Blob> => {
  if (image.type === PNG) return image;
  const bitmap = await createImageBitmap(image);
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [bitmap.width, bitmap.height];
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0);
  bitmap.close();
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("PNG"))), PNG));
};

class ClipboardState extends DeviceState {
  protected readonly subject = "the clipboard";
  /** Copying text also works on http. */
  protected override readonly needsHttps = false;

  protected hasApi() { return Boolean(navigator.clipboard) || typeof document.execCommand === "function"; }

  /** Call from a click. true once it is copied. */
  readonly writeText = async (text: string): Promise<boolean> =>
    (await this.attempt(async () => {
      await copyText(text);
      return true;
    })) ?? false;

  /** Safari and Firefox show a small "Paste" button every time. null when refused; the reason is in `error`. */
  readonly readText = (): Promise<string | null> => this.read(async () => {
    if (!navigator.clipboard?.readText) throw new DOMException("readText", "NotSupportedError");
    return navigator.clipboard.readText();
  });

  /** Copies a picture as PNG. Accepts a promise, so a picture that still has to load keeps the click valid. */
  readonly writeImage = async (image: Blob | Promise<Blob>): Promise<boolean> =>
    (await this.attempt(async () => {
      if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") throw new DOMException("write", "NotSupportedError");
      await navigator.clipboard.write([new ClipboardItem({ [PNG]: Promise.resolve(image).then(toPng) })]);
      return true;
    })) ?? false;

  /** The first picture on the clipboard. null without an `error` means there is none. */
  readonly readImage = (): Promise<Blob | null> => this.read(async () => {
    if (!navigator.clipboard?.read) throw new DOMException("read", "NotSupportedError");
    for (const item of await navigator.clipboard.read()) {
      const type = item.types.find((t) => t.startsWith("image/"));
      if (type) return item.getType(type);
    }
    return null;
  });

  private async read<T>(action: () => Promise<T | null>): Promise<T | null> {
    const result = await this.attempt(action);
    if (!this.error) notePermissionAnswer("clipboard-read", "granted");
    else if (this.error.kind === "denied") notePermissionAnswer("clipboard-read", "denied");
    return result;
  }
}
export type { ClipboardState };

export const rememberClipboard = (): ClipboardState => rememberDeviceState(() => new ClipboardState());
