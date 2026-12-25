import { refusal, type FakePermissions } from "../../permissions/testing.ts";
import { replaceInBrowser } from "../../permissions/replace-browser.ts";
import type { ShareContent } from "../share.ts";

export interface FakeClipboard {
  text: string;
  image: Blob | null;
}
export interface FakeClipboardOptions {
  /** Without this, reading is allowed. */
  permissions?: FakePermissions;
  /** Like a page on http: only the old way of copying text is left. */
  legacy?: boolean;
}
/** Read and change `text` and `image` directly to see or prepare what is on the clipboard. */
export const createFakeClipboard = ({ permissions, legacy = false }: FakeClipboardOptions = {}): FakeClipboard => {
  const clipboard: FakeClipboard = { text: "", image: null };
  const allowReading = async () => {
    if (permissions && !(await permissions.ask("clipboard-read"))) throw refusal();
  };
  class FakeClipboardItem {
    constructor(private readonly data: Record<string, Blob | Promise<Blob>>) {}
    get types() { return Object.keys(this.data); }
    getType = async (type: string) => this.data[type];
  }
  replaceInBrowser(window, "isSecureContext", !legacy);
  replaceInBrowser(window, "ClipboardItem", legacy ? undefined : FakeClipboardItem);
  replaceInBrowser(document, "execCommand", () => {
    clipboard.text = document.querySelector<HTMLTextAreaElement>("textarea[aria-hidden]")?.value ?? "";
    return true;
  });
  replaceInBrowser(navigator, "clipboard", legacy ? undefined : {
    writeText: async (text: string) => void (clipboard.text = text),
    readText: async () => {
      await allowReading();
      return clipboard.text;
    },
    write: async ([item]: FakeClipboardItem[]) => void (clipboard.image = await item.getType("image/png")),
    read: async () => {
      await allowReading();
      return clipboard.image ? [new FakeClipboardItem({ [clipboard.image.type]: clipboard.image })] : [];
    },
  });
  return clipboard;
};

export interface FakeShare {
  /** What was sent through the share sheet. */
  readonly shared: ShareContent[];
  /** The person closes the next share sheet without choosing anything. */
  cancelNext(): void;
}
/** Pass supported = false for a browser without a share sheet, and files = false for one that only shares links. */
export const createFakeShare = ({ supported = true, files = true }: { supported?: boolean; files?: boolean } = {}): FakeShare => {
  const shared: ShareContent[] = [];
  let isCancelling = false;
  replaceInBrowser(window, "isSecureContext", true);
  replaceInBrowser(navigator, "canShare", supported ? (content: ShareContent) => files || !content.files?.length : undefined);
  replaceInBrowser(navigator, "share", supported ? async (content: ShareContent) => {
    if (isCancelling) {
      isCancelling = false;
      throw new DOMException("Cancelled", "AbortError");
    }
    shared.push(content);
  } : undefined);
  return { shared, cancelNext: () => void (isCancelling = true) };
};
