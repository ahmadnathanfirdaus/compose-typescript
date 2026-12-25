import { DisposableEffect } from "../../runtime/effects.ts";
import { remember, rememberElementRef, rememberUpdatedState } from "../../runtime/remember.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import { Alignment } from "../../style/arrangement.ts";
import { Modifier } from "../../style/modifier.ts";
import { Colors, Motion, Shapes, Typography } from "../../style/theme.ts";
import { Element, type WithModifier } from "../../ui/element.ts";
import { Box } from "../../ui/layout/box.ts";
import { Icon } from "../../ui/media/media.ts";
import { Text } from "../../ui/text/text.ts";
import { hasFiles, isSurelyRefused, readDrop } from "./dropped-files.ts";
import { rememberFilePicker, type FilePickerOptions } from "./file-picker.ts";

/** "over" while files are held above it, "refused" when none of them has a type that is accepted. */
export type DropState = "idle" | "over" | "refused";

export interface FileDropZoneProps extends WithModifier, Omit<FilePickerOptions, "capture"> {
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
export const FileDropZone: FileDropZoneWidget = (p: FileDropZoneProps, content?: (zone: FileDropZoneScope) => void): void => {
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

  Element("div", { ref: area, modifier: Modifier.fillMaxWidth().then(p.modifier), attrs: { "data-k-drop": state.value } }, () => {
    if (content) content(zone);
    else ZoneButton(p, state.value, picker.open);
    if (p.wholePage && state.value !== "idle") PageTarget(state.value === "refused" ? refusedText(p) : p.dropLabel ?? p.label, state.value);
  });
};

const refusedText = (p: FileDropZoneProps): string => p.refusedLabel ?? p.hint ?? p.label;

const ZoneButton = (p: FileDropZoneProps, state: DropState, open: () => void): void => {
  const enabled = p.enabled !== false;
  const color = state === "refused" ? Colors.error : state === "over" ? Colors.primary : Colors.outline;
  Element("button", {
    modifier: Modifier
      .css({ display: "grid", "justify-items": "center", "align-content": "center", gap: "8px", cursor: enabled ? "pointer" : "not-allowed", "text-align": "center" })
      .fillMaxWidth().heightIn({ min: 132 }).padding(16).borderRadius(Shapes.medium).border(2, color, "dashed").color(Colors.onSurface)
      .background(state === "over" ? Colors.primaryContainer : "transparent").alpha(enabled ? 1 : 0.5)
      .transition(`background ${Motion.fast}, border-color ${Motion.fast}`)
      .hover((m) => (enabled ? m.background(Colors.surfaceVariant) : m)),
    attrs: { type: "button", disabled: !enabled },
    on: { click: open },
  }, () => {
    Icon(UPLOAD_ICON, { size: 28, modifier: Modifier.color(state === "refused" ? Colors.error : Colors.primary) });
    Text(state === "refused" ? refusedText(p) : state === "over" ? p.dropLabel ?? p.label : p.label, { style: Typography.label });
    if (p.hint && state === "idle") Text(p.hint, { style: Typography.bodySmall, color: Colors.muted });
  });
};

/** Only a picture: the drop itself lands on what is below. */
const PageTarget = (text: string, state: DropState): void => {
  const color = state === "refused" ? Colors.error : Colors.primary;
  Box({
    modifier: Modifier.position("fixed", { top: 12, right: 12, bottom: 12, left: 12 }).zIndex(90).css({ "pointer-events": "none" })
      .border(3, color, "dashed").borderRadius(Shapes.large).background(`color-mix(in oklab, ${Colors.surface} 88%, transparent)`)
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
