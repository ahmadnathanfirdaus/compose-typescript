import { copyText } from "./copy-text.ts";
import { DeviceState, rememberDeviceState } from "./device-state.ts";

export interface ShareContent {
  title?: string;
  text?: string;
  /** Relative addresses are fine. */
  url?: string;
  files?: File[];
}
/** "copied": there is no share sheet for this, so the link or text is on the clipboard now. Tell the person. */
export type ShareResult = "shared" | "copied" | "cancelled" | "failed";

const canShareNatively = (content: ShareContent): boolean => {
  if (!navigator.share) return false;
  // Older browsers can share links but have no canShare(); those cannot share files.
  return navigator.canShare ? navigator.canShare(content) : !content.files?.length;
};

class ShareState extends DeviceState {
  protected readonly subject = "sharing";

  /** false on browsers without a share sheet, where share() copies the link instead. */
  protected hasApi() { return Boolean(navigator.share); }

  /** Whether the share sheet takes this. Ask before showing a button for files. Not while composing: it is not state. */
  readonly canShare = (content: ShareContent): boolean => canShareNatively(content);

  /** Call from a click. */
  readonly share = async (content: ShareContent): Promise<ShareResult> => {
    this.failure.value = null;
    if (canShareNatively(content)) {
      try {
        await navigator.share(content);
        return "shared";
      } catch (e) {
        if ((e as DOMException)?.name === "AbortError") return "cancelled";
        this.fail(e);
        return "failed";
      }
    }
    if (content.url === undefined && content.text === undefined) {
      this.failUnsupported(content.files?.length ? "sharing files" : "sharing");
      return "failed";
    }
    try {
      await copyText(content.url === undefined ? content.text! : new URL(content.url, location.href).href);
      return "copied";
    } catch (e) {
      this.fail(e);
      return "failed";
    }
  };
}
export type { ShareState };

export const rememberShare = (): ShareState => rememberDeviceState(() => new ShareState());
