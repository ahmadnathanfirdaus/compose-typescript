import { DisposableEffect } from "../../runtime/effects.ts";
import { remember, rememberUpdatedState } from "../../runtime/remember.ts";
import { acceptAttribute, checkFiles, isHiddenFile, type PickedFiles, type PickLimits } from "./picked-files.ts";

export interface FilePickerOptions extends PickLimits {
  /** Not called when the person closes the window without choosing. */
  onPick: (picked: PickedFiles) => void;
  /** Several files at once. Without it `maxFiles` is 1. */
  multiple?: boolean;
  /** A whole folder with everything in it. Each file then has a webkitRelativePath. Phones offer files instead. */
  folder?: boolean;
  /** On phones, opens the camera or recorder that fits `accept` right away: "environment" for the back camera, "user" for the front. */
  capture?: "user" | "environment";
}

export interface FilePicker {
  /** Opens the window of the browser. Only works in answer to a click or key press. */
  open: () => void;
}

class BrowserFilePicker implements FilePicker {
  private input: HTMLInputElement | null = null;

  constructor(private readonly read: () => FilePickerOptions) {}

  readonly open = (): void => {
    this.close();
    const { accept, multiple = false, folder = false, capture } = this.read();
    const input = document.createElement("input");
    input.type = "file";
    input.hidden = true;
    input.multiple = multiple || folder;
    input.accept = acceptAttribute(accept);
    input.webkitdirectory = folder;
    if (capture) input.setAttribute("capture", capture);
    input.addEventListener("change", () => {
      const files = [...(input.files ?? [])];
      this.close();
      const options = this.read();
      if (!files.length) return;
      options.onPick(checkFiles(folder ? files.filter((f) => !isHiddenFile(f)) : files, multiple || folder ? options : { ...options, maxFiles: 1 }));
    });
    input.addEventListener("cancel", this.close);
    // On the page, because Safari on iPhone loses the answer for an input that is not.
    document.body.append(input);
    this.input = input;
    input.click();
  };

  readonly close = (): void => {
    this.input?.remove();
    this.input = null;
  };
}

/**
 * Lets people choose files with any button:
 *
 *   const picker = rememberFilePicker({ accept: "image/*", multiple: true, maxBytes: 25 * 1024 * 1024, onPick: ({ files, rejected }) => ... });
 *   Button({ onClick: picker.open }, () => Text("Add photos"));
 */
export const rememberFilePicker = (options: FilePickerOptions): FilePicker => {
  const latest = rememberUpdatedState(options);
  const picker = remember(() => new BrowserFilePicker(() => latest.value));
  DisposableEffect(picker, () => picker.close);
  return picker;
};
