import {
  BasicDialog, rememberElementRef, rememberId, Alignment, Arrangement, Modifier, Box, Column, Row, type ElementRef, type Content,
} from "../../framework.ts";
import type { ModalProps } from "../../building-blocks/index.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { PRESSED } from "../look/relief.ts";
import { Colors, Spacing, Typography } from "../theme/theme.ts";
import { Button } from "../button/button.ts";
import { CircularProgressIndicator } from "../feedback/progress.ts";
import { Text } from "../text/text.ts";
import { inTheMiddle, modalOf } from "./dialog.ts";
import type { FloatingColors } from "./popup-surface.ts";

export interface AlertDialogLook extends Look<FloatingColors | "icon", "scrim" | "icon" | "title" | "text" | "actions"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { alertDialog: AlertDialogLook }
}

export interface AlertDialogProps extends ModalProps, AlertDialogLook {
  /** Say what will happen: "Delete this post?". */
  title: string;
  text?: string;
  /** Shown above the title. */
  icon?: Content;
  confirmLabel: string;
  onConfirm: () => void;
  /** Without it there is only one button, for messages that need no choice. */
  dismissLabel?: string;
  /** The default is onDismissRequest. */
  onDismiss?: () => void;
  /** For what cannot be undone: the confirm button gets the color of errors. */
  destructive?: boolean;
  /** true while the action runs. The dialog then stays open and its buttons wait. */
  pending?: boolean;
  confirmEnabled?: boolean;
}

/**
 * Asks before something happens. The focus starts on the safe choice, so pressing Enter by accident does no harm.
 * `content` comes below the text, for example a checkbox.
 */
export const AlertDialog = (props: AlertDialogProps, content?: Content): void => {
  const p = { ...props, ...lookFor("alertDialog", props) };
  const { parts = {} } = p;
  const id = rememberId("alert");
  const confirm = rememberElementRef();
  const dismiss = rememberElementRef();
  BasicDialog({
    ...modalOf(p), ...inTheMiddle(p, "min(420px, calc(100vw - 32px))"), role: "alertdialog", labelledBy: `${id}-title`, describedBy: p.text ? `${id}-text` : undefined,
    initialFocus: () => dismiss.current ?? confirm.current, dismissible: !p.pending,
  }, () => {
    Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(Spacing.medium) }, () => {
      if (p.icon) {
        const color = p.colors?.icon ?? (p.destructive ? Colors.error : Colors.primaryText);
        Box({ modifier: Modifier.color(color).overrideWith(parts.icon) }, p.icon);
      }
      Text(p.title, { as: "h2", style: Typography.title, modifier: Modifier.id(`${id}-title`).overrideWith(parts.title) });
      if (p.text) Text(p.text, { as: "p", modifier: Modifier.id(`${id}-text`).color(p.colors?.content ?? Colors.muted).overrideWith(parts.text) });
      content?.();
      Row({
        modifier: Modifier.fillMaxWidth().padding({ top: Spacing.medium }).overrideWith(parts.actions), wrap: true, verticalAlignment: Alignment.CenterVertically,
        horizontalArrangement: Arrangement.spacedBy(Spacing.medium, Arrangement.End),
      }, () => {
        if (p.dismissLabel) {
          Choice({ label: p.dismissLabel, onClick: p.onDismiss ?? p.onDismissRequest, ref: dismiss, waiting: p.pending });
        }
        Choice({
          label: p.confirmLabel, onClick: p.onConfirm, ref: confirm, waiting: p.pending, showProgress: p.pending, primary: true,
          destructive: p.destructive, enabled: p.confirmEnabled,
        });
      });
    });
  });
};

interface ChoiceProps {
  label: string;
  onClick: () => void;
  ref: ElementRef;
  primary?: boolean;
  destructive?: boolean;
  enabled?: boolean;
  /** Does nothing for now, but keeps the focus, which a disabled button would lose. */
  waiting?: boolean;
  showProgress?: boolean;
}
const Choice = (p: ChoiceProps): void => {
  const look = Modifier.ref(p.ref).css(p.waiting ? { ...PRESSED, opacity: "0.6", cursor: "progress" } : {})
    .attrs({ "aria-disabled": p.waiting ? "true" : undefined, "aria-busy": p.showProgress ? "true" : undefined });
  Button({
    variant: p.primary ? "filled" : "text", enabled: p.enabled !== false, modifier: look, colors: p.destructive ? { container: Colors.error } : undefined,
    onClick: () => { if (!p.waiting) p.onClick(); },
  }, () => {
    if (p.showProgress) CircularProgressIndicator({ size: 18, label: p.label, colors: { indicator: "currentColor", track: "transparent" } });
    Text(p.label);
  });
};
