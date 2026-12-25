import type { Content } from "../../runtime/composer.ts";
import { DisposableEffect } from "../../runtime/effects.ts";
import { rememberElementRef } from "../../runtime/remember.ts";
import { Alignment, Arrangement } from "../../style/arrangement.ts";
import { widgetCss } from "../../style/css-registry.ts";
import { Modifier } from "../../style/modifier.ts";
import { Colors, Shapes, Typography } from "../../style/theme.ts";
import { Element, type WithModifier } from "../element.ts";
import { CircularProgressIndicator } from "../feedback/progress.ts";
import { Box } from "../layout/box.ts";
import { Row } from "../layout/flex.ts";
import { Text } from "../text/text.ts";
import { Announcement } from "./announcement.ts";
import { rememberDelayedVisible, type DelayedVisibleOptions } from "./delayed-visible.ts";

export interface LoadingOverlayProps extends WithModifier, DelayedVisibleOptions {
  active: boolean;
  /** What is going on. Shown next to the spinner and read aloud. */
  label: string;
}

interface LoadingOverlay {
  /** Over one part of the page. That part cannot be used in the meantime, also not with the keyboard. */
  (props: LoadingOverlayProps, content: Content): void;
  /** Over the whole page, including open dialogs. */
  (props: LoadingOverlayProps): void;
}

/**
 * Blocks what is below it right away, so nothing can be pressed twice. The spinner follows a moment later and only when
 * it takes long enough to notice.
 */
export const LoadingOverlay: LoadingOverlay = (p: LoadingOverlayProps, content?: Content): void => {
  const visible = rememberDelayedVisible(p.active, p).value;
  if (content) BoxOverlay(p, visible, content);
  else PageOverlay(p, visible);
};

const Spinner = (label: string): void => {
  Row({
    modifier: Modifier.background(Colors.surface).color(Colors.onSurface).borderRadius(Shapes.medium).padding({ horizontal: 16, vertical: 12 })
      .shadow("0 8px 24px rgb(0 0 0 / 0.2)").attr("data-k-motion", "enter"),
    verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(12),
  }, () => {
    CircularProgressIndicator({ label });
    // The spinner already has this name.
    Text(label, { style: Typography.label, modifier: Modifier.attr("aria-hidden", "true") });
  });
};

const BoxOverlay = (p: LoadingOverlayProps, visible: boolean, content: Content): void => {
  const inside = rememberElementRef();
  Element("div", { modifier: Modifier.fillMaxWidth().position("relative").then(p.modifier), attrs: { "aria-busy": p.active ? "true" : null } }, () => {
    Announcement(visible ? p.label : "");
    KeepFocus(p.active, inside);
    Element("div", { ref: inside, attrs: { inert: p.active } }, content);
    if (!visible) return;
    Box({
      modifier: Modifier.position("absolute", { top: 0, right: 0, bottom: 0, left: 0 }).zIndex(2).borderRadius("inherit")
        .background(`color-mix(in oklab, ${Colors.surface} 65%, transparent)`),
      contentAlignment: Alignment.Center,
    }, () => Spinner(p.label));
  });
};

/** An element that becomes inert loses the focus. Give it back afterwards, unless the person went somewhere else. */
const KeepFocus = (active: boolean, inside: { current: HTMLElement | null }): void => {
  // Runs before the browser takes the focus away, because that only happens when the page is drawn again.
  DisposableEffect(active, () => {
    const focused = document.activeElement as HTMLElement | null;
    if (!active || !focused || !inside.current?.contains(focused)) return;
    return () => {
      if (document.activeElement === document.body || document.activeElement === focused) focused.focus({ preventScroll: true });
    };
  });
};

const usePageOverlayCss = widgetCss("page-overlay", [`[data-k-page-overlay]::backdrop{background:transparent}`]);

/** A modal <dialog>, because only that also blocks the browser's own focus order and other dialogs. */
const PageOverlay = (p: LoadingOverlayProps, visible: boolean): void => {
  usePageOverlayCss();
  const ref = rememberElementRef<HTMLDialogElement>();
  const { active } = p;
  Element("dialog", {
    ref,
    modifier: Modifier.size("100%").css({ outline: "none", transition: "background 150ms ease", background: visible ? Colors.scrim : "transparent" }).then(p.modifier),
    attrs: { "aria-label": p.label, "aria-busy": "true", tabindex: -1, "data-k-page-overlay": "" },
    on: {
      cancel: (e) => e.preventDefault(),
      // Browsers close it on a second Escape, whatever the page says.
      close: (e) => {
        if (active && e.currentTarget.isConnected) e.currentTarget.showModal();
      },
    },
  }, () => {
    // Inside, because nothing outside an open modal dialog is read.
    Announcement(visible ? p.label : "");
    if (visible) Box({ modifier: Modifier.fillMaxSize(), contentAlignment: Alignment.Center }, () => Spinner(p.label));
  });
  DisposableEffect(active, () => {
    if (!active) return;
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  });
};
