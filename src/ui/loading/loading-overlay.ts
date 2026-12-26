import {
  DisposableEffect, rememberElementRef, Alignment, Arrangement, mix, widgetCss, Modifier, Element, Box, Row, Announcement,
  rememberDelayedVisible, type Content, type WithModifier, type DelayedVisibleOptions,
} from "../../framework.ts";
import { useMotionCss } from "../theme/motion-css.ts";
import { Colors, Motion, Spacing, Typography } from "../theme/theme.ts";
import { CircularProgressIndicator } from "../feedback/progress.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { floatingLook, type FloatingColors } from "../overlay/popup-surface.ts";
import { Text } from "../text/text.ts";

/** For the box with the spinner. `scrim` is the veil over what is blocked. */
export interface LoadingOverlayLook extends Look<FloatingColors | "scrim", "message"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { loadingOverlay: LoadingOverlayLook }
}

export interface LoadingOverlayProps extends WithModifier, LoadingOverlayLook, DelayedVisibleOptions {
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
export const LoadingOverlay: LoadingOverlay = (props: LoadingOverlayProps, content?: Content): void => {
  const p = { ...props, ...lookFor("loadingOverlay", props) };
  const visible = rememberDelayedVisible(p.active, p).value;
  if (content) BoxOverlay(p, visible, content);
  else PageOverlay(p, visible);
};

const Spinner = (p: LoadingOverlayProps): void => {
  useMotionCss();
  const padding = p.contentPadding ?? { left: Spacing.large, right: 20, vertical: Spacing.medium };
  Row({
    modifier: floatingLook({ ...p, textStyle: undefined, contentPadding: padding }).attr("data-k-motion", "enter").overrideWith(p.parts?.message),
    verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(Spacing.medium),
  }, () => {
    CircularProgressIndicator({ label: p.label });
    // The spinner already has this name.
    Text(p.label, { style: { ...Typography.label, ...p.textStyle }, modifier: Modifier.attr("aria-hidden", "true") });
  });
};

const BoxOverlay = (p: LoadingOverlayProps, visible: boolean, content: Content): void => {
  const inside = rememberElementRef();
  Element("div", { modifier: Modifier.fillMaxWidth().position("relative").overrideWith(p.modifier), attrs: { "aria-busy": p.active ? "true" : null } }, () => {
    Announcement(visible ? p.label : "");
    KeepFocus(p.active, inside);
    Element("div", { ref: inside, attrs: { inert: p.active } }, content);
    if (!visible) return;
    Box({
      modifier: Modifier.position("absolute", { top: 0, right: 0, bottom: 0, left: 0 }).zIndex(2).borderRadius("inherit")
        .background(p.colors?.scrim ?? mix(Colors.surface, 65, "transparent")),
      contentAlignment: Alignment.Center,
    }, () => Spinner(p));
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
    modifier: Modifier.size("100%").css({ outline: "none", transition: `background ${Motion.fast} ease-out`, background: visible ? (p.colors?.scrim ?? Colors.scrim) : "transparent" }).overrideWith(p.modifier),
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
    if (visible) Box({ modifier: Modifier.fillMaxSize(), contentAlignment: Alignment.Center }, () => Spinner(p));
  });
  DisposableEffect(active, () => {
    if (!active) return;
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  });
};
