import { fileNameOf, saveBlob } from "../../network/download.ts";

/** Saves a picture under its own name. Call it from a click. */
export const downloadPicture = async (src: string, fileName?: string): Promise<void> => {
  try {
    const response = await fetch(src);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    saveBlob(await response.blob(), fileName ?? fileNameOf(response, src));
  } catch {
    // Another site does not let us read its file. Showing it in a new tab at least lets people save it from there.
    const link = document.createElement("a");
    Object.assign(link, { href: src, download: fileName ?? "", target: "_blank", rel: "noopener" });
    link.click();
  }
};
