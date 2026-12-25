import { remember } from "../../runtime/remember.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import { Alignment } from "../../style/arrangement.ts";
import { Modifier } from "../../style/modifier.ts";
import { Colors, Shapes } from "../../style/theme.ts";
import { Element, type WithModifier } from "../../ui/element.ts";
import { Box } from "../../ui/layout/box.ts";
import { Icon } from "../../ui/media/media.ts";
import { rememberObjectUrl } from "./object-url.ts";

export interface FileThumbnailProps extends WithModifier {
  file: File;
  /** Defaults to 48 px. */
  size?: number;
}

const ICONS = {
  file: ["M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z", "M14 3v5h5"],
  video: ["M4 6h11v12H4z", "M15 10l5-3v10l-5-3"],
  audio: ["M9 18V5l10-2v13", "M6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6z", "M16 19a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"],
};

/** The picture itself, or an icon for other files and for pictures this browser cannot show. Decorative: the name belongs next to it. */
export const FileThumbnail = (p: FileThumbnailProps): void => {
  const { file, size = 48 } = p;
  const kind = file.type.split("/")[0];
  const isBroken = remember(file, () => mutableStateOf(false));
  const url = rememberObjectUrl(kind === "image" ? file : null);
  Box({
    modifier: Modifier.size(size).clip(Shapes.small).css({ "flex-shrink": "0" }).background(Colors.surfaceVariant).color(Colors.muted).then(p.modifier),
    contentAlignment: Alignment.Center,
  }, () => {
    if (url && !isBroken.value) {
      Element("img", {
        modifier: Modifier.size(size).css({ "object-fit": "cover" }),
        attrs: { src: url, alt: "", width: size, height: size, decoding: "async" },
        on: { error: () => { isBroken.value = true; } },
      });
    } else {
      Icon(kind === "video" || kind === "audio" ? ICONS[kind] : ICONS.file, { size: size / 2 });
    }
  });
};
