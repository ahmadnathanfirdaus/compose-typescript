import {
  BasicButton, mix, DisposableEffect, remember, rememberElementRef, rememberUpdatedState, mutableStateOf, Alignment, Modifier, Element, Box, Icon,
  type WithModifier,
} from "../../framework.ts";
import { hasFiles, isSurelyRefused, readDrop, rememberFilePicker, type FilePickerOptions } from "../../files/index.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { fittingColors } from "../table/fitting-colors.ts";
import { sunken } from "../look/relief.ts";
import { Colors, Motion, Shapes, Sizes, Spacing, Typography } from "../theme/theme.ts";
import { Text } from "../text/text.ts";

/** "over" while files are held above it, "refused" when none of them has a type that is accepted. */
export type DropState = "idle" | "over" | "refused";

/** `selected` is the background while files are held above it, and `label` the text of the hint. */
export type FileDropZoneColors = "container" | "content" | "border" | "label" | "icon" | "selected" | "error";
/** `button` is the area itself. */
export interface FileDropZoneLook extends Look<FileDropZoneColors, "button" | "icon" | "title" | "text"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { fileDropZone: FileDropZoneLook }
}

export interface FileDropZoneProps extends WithModifier, FileDropZoneLook, Omit<FilePickerOptions, "capture"> {
  /** Shown in the zone, which is one large button: "Drop photos here, or choose them". */
  label: string;
  /** Smaller text below, e.g. which types and sizes are accepted. */
  hint?: string;
  /** Shown while files are held above it. Defaults to `label`. */
  dropLabel?: string;
  /** Shown when their type is not accepted. Defaults to `hint`, then `label`. */
  refusedLabel?: string;
  /** Accepts files dropped anywhere on the page, and shows `dropLabel` over the page meanwhile. */
  wholePage?: boolean;
  enabled?: boolean;
}

export interface FileDropZoneScope {
  /** State, so what reads it is drawn again. */
  readonly dropState: DropState;
  /** Opens the window to choose files. Put it on a button: not everyone can drag. */
  open: () => void;
}

interface FileDropZoneWidget {
  (props: FileDropZoneProps): void;
  /** Your own content instead of the button. It has to offer another way to choose files: zone.open. */
  (props: FileDropZoneProps, content: (zone: FileDropZoneScope) => void): void;
}

const UPLOAD_ICON = "M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3";

/** A place to drop files, also by clicking and from the keyboard. */
export const FileDropZone: FileDropZoneWidget = (props: FileDropZoneProps, content?: (zone: FileDropZoneScope) => void): void => {
  const p: FileDropZoneProps = { ...props, ...lookFor("fileDropZone", props) };
  const enabled = p.enabled !== false;
  const state = remember(() => mutableStateOf<DropState>("idle"));
  const area = rememberElementRef();
  const latest = rememberUpdatedState(p);
  const picker = rememberFilePicker(p);
  const zone = remember(picker, (): FileDropZoneScope => ({
    get dropState() { return state.value; },
    open: picker.open,
  }));

  DisposableEffect(enabled, Boolean(p.wholePage), () => {
    if (!enabled) return;
    return watchDrops(p.wholePage ? window : area.current!, () => latest.value, (next) => { state.value = next; });
  });

  Element("div", { ref: area, modifier: Modifier.fillMaxWidth().overrideWith(p.modifier), attrs: { "data-k-drop": state.value } }, () => {
    if (content) content(zone);
    else ZoneButton(p, state.value, picker.open);
    if (p.wholePage && state.value !== "idle") PageTarget(state.value === "refused" ? refusedText(p) : p.dropLabel ?? p.label, state.value);
  });
};

const refusedText = (p: FileDropZoneProps): string => p.refusedLabel ?? p.hint ?? p.label;

const ZoneButton = (p: FileDropZoneProps, state: DropState, open: () => void): void => {
  const { enabled = true, parts = {} } = p;
  const colors = fittingColors(p.colors);
  const [isOver, isRefused] = [state === "over", state === "refused"];
  const error = colors.error ?? Colors.error;
  const line = isRefused ? error : isOver ? Colors.primaryText : colors.border ?? Colors.controlOutline;
  const container = isRefused ? mix(error, 12, Colors.surface) : isOver ? colors.selected ?? Colors.selected : colors.container ?? Colors.well;
  // A well: it takes something in. It gives way a little when it is pressed, but has no side that would go down.
  let look = sunken(container, Shapes.medium)
    .css({ display: "grid", "justify-items": "center", "align-content": "center", gap: Spacing.small, cursor: "pointer", "text-align": "center" })
    .fillMaxWidth().heightIn({ min: `calc(${Sizes.control} * 3)` }).padding(Spacing.large).border(2, line, "dashed").color(colors.content ?? Colors.onSurface)
    .transition(`background-color ${Motion.fast} ease-out, border-color ${Motion.fast} ease-out`)
    .disabled((m) => m.css({ cursor: "not-allowed", opacity: "0.5", "box-shadow": "none" }));
  if (state === "idle") look = look.hover((m) => m.css({ "border-color": Colors.onSurface })).active((m) => m.background(mix(Colors.onSurface, 5, container)));
  BasicButton({ onClick: open, enabled, modifier: look.overrideWith(lookModifier(p)).overrideWith(parts.button) }, () => {
    Icon(UPLOAD_ICON, { size: 28, modifier: Modifier.color(isRefused ? error : isOver ? Colors.primaryText : colors.icon ?? Colors.muted).overrideWith(parts.icon) });
    Text(isRefused ? refusedText(p) : isOver ? p.dropLabel ?? p.label : p.label, { style: { ...Typography.labelLarge, ...p.textStyle }, modifier: parts.title });
    if (p.hint && state === "idle") Text(p.hint, { style: Typography.bodySmall, color: colors.label ?? Colors.muted, modifier: parts.text });
  });
};

/** Only a picture: the drop itself lands on what is below. */
const PageTarget = (text: string, state: DropState): void => {
  const color = state === "refused" ? Colors.error : Colors.primaryText;
  Box({
    modifier: Modifier.position("fixed", { top: 12, right: 12, bottom: 12, left: 12 }).zIndex(90).css({ "pointer-events": "none" })
      .border(3, color, "dashed").borderRadius(Shapes.large).color(Colors.onSurface).background(mix(Colors.surface, 90, "transparent"))
      .attr("aria-hidden", "true"),
    contentAlignment: Alignment.Center,
  }, () => Text(text, { style: Typography.title, textAlign: "center", modifier: Modifier.padding(24) }));
};

const watchDrops = (
  target: HTMLElement | Window, read: () => FileDropZoneProps, show: (state: DropState) => void,
): (() => void) => {
  const controller = new AbortController();
  const options = { signal: controller.signal };
  const on = (where: EventTarget, type: string, handler: (e: DragEvent) => void) => where.addEventListener(type, handler as EventListener, options);

  on(target, "dragover", (e) => {
    if (!hasFiles(e.dataTransfer)) return;
    // Another zone inside this one is taking care of it.
    if (e.defaultPrevented) return show("idle");
    e.preventDefault();
    const isRefused = isSurelyRefused(e.dataTransfer!, read().accept);
    e.dataTransfer!.dropEffect = isRefused ? "none" : "copy";
    show(isRefused ? "refused" : "over");
  });
  on(target, "dragleave", (e) => {
    // Moving to an element inside also counts as leaving. Out of the window there is no next element.
    const next = e.relatedTarget as Node | null;
    if (!next || !(target instanceof Node ? target : document).contains(next)) show("idle");
  });
  on(target, "drop", (e) => {
    show("idle");
    if (!hasFiles(e.dataTransfer) || e.defaultPrevented) return;
    e.preventDefault();
    const { onPick, multiple, folder, accept, maxBytes, maxFiles } = read();
    void readDrop(e.dataTransfer!, { accept, maxBytes, maxFiles: multiple || folder ? maxFiles : 1, folder }).then((picked) => {
      if (!controller.signal.aborted && (picked.files.length || picked.rejected.length)) onPick(picked);
    });
  });
  // A near miss would open the file in place of the page, and everything typed there would be gone.
  for (const type of ["dragover", "drop"]) {
    on(window, type, (e) => {
      if (e.defaultPrevented || !hasFiles(e.dataTransfer) || (e.target instanceof HTMLInputElement && e.target.type === "file")) return;
      e.preventDefault();
      e.dataTransfer!.dropEffect = "none";
    });
  }
  return () => {
    controller.abort();
    show("idle");
  };
};
