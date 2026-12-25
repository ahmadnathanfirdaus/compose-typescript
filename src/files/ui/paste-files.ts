import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { checkFiles, type PickedFiles, type PickLimits } from "./picked-files.ts";

export interface PasteFilesOptions extends PickLimits {
  /** Listen on the whole page, so nothing in particular needs the focus. */
  wholePage?: boolean;
}
interface PasteValue extends PasteFilesOptions {
  onPick: (picked: PickedFiles) => void;
}

/**
 * Takes pictures and files that are pasted here, e.g. a screenshot into a message:
 *
 *   TextArea({ ..., modifier: onPasteFiles(({ files }) => vm.attach(files), { accept: "image/*" }) });
 *
 * Text is pasted as usual. That also goes for text copied from a document, which comes with a picture of itself.
 */
export const onPasteFiles = (onPick: (picked: PickedFiles) => void, options: PasteFilesOptions = {}): ModifierChain =>
  Modifier.attach<PasteValue>({
    name: "onPasteFiles", key: Boolean(options.wholePage), value: { ...options, onPick },
    setup: (el, read) => {
      const controller = new AbortController();
      (options.wholePage ? document : el).addEventListener("paste", (event) => {
        const e = event as ClipboardEvent;
        const data = e.clipboardData;
        if (e.defaultPrevented || !data?.files.length || [...data.types].includes("text/plain")) return;
        e.preventDefault();
        const { onPick: report, ...limits } = read();
        report(checkFiles(data.files, limits));
      }, { signal: controller.signal });
      return () => controller.abort();
    },
  });
