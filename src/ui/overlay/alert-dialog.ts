import type { ElementRef } from "../../host/types.ts";
import type { Content } from "../../runtime/composer.ts";
import { rememberElementRef, rememberId } from "../../runtime/remember.ts";
import { Alignment, Arrangement } from "../../style/arrangement.ts";
import { Modifier } from "../../style/modifier.ts";
import { Colors, Typography } from "../../style/theme.ts";
import { Button } from "../button/button.ts";
import { CircularProgressIndicator } from "../feedback/progress.ts";
import { Box } from "../layout/box.ts";
import { Column, Row } from "../layout/flex.ts";
import { Text } from "../text/text.ts";
import { centered } from "./dialog.ts";
import { ModalSurface, type ModalProps } from "./modal-surface.ts";

export interface AlertDialogProps extends ModalProps {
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
export const AlertDialog = (p: AlertDialogProps, content?: Content): void => {
  const id = rememberId("alert");
  const confirm = rememberElementRef();
  const dismiss = rememberElementRef();
  ModalSurface(p, {
    ...centered,
    panel: centered.panel.css({ width: "min(420px, calc(100vw - 32px))" }),
    aria: { role: "alertdialog", "aria-labelledby": `${id}-title`, "aria-describedby": p.text ? `${id}-text` : null },
    initialFocus: () => dismiss.current ?? confirm.current,
    dismissible: !p.pending,
  }, () => {
    Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(12) }, () => {
      if (p.icon) Box({ modifier: Modifier.fillMaxWidth().color(p.destructive ? Colors.error : Colors.primary), contentAlignment: Alignment.Center }, p.icon);
      Text(p.title, { as: "h2", style: Typography.title, modifier: Modifier.id(`${id}-title`).css(p.icon ? { "align-self": "center", "text-align": "center" } : {}) });
      if (p.text) Text(p.text, { as: "p", color: Colors.muted, modifier: Modifier.id(`${id}-text`) });
      content?.();
      Row({ modifier: Modifier.fillMaxWidth().margin({ top: 8 }), wrap: true, horizontalArrangement: Arrangement.spacedBy(8, Arrangement.End) }, () => {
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
  const look = Modifier.ref(p.ref)
    .css(p.destructive ? { background: Colors.error, color: Colors.onError, border: `1px solid ${Colors.error}` } : {})
    .css(p.waiting ? { opacity: "0.6", cursor: "progress" } : {})
    .attrs({ "aria-disabled": p.waiting ? "true" : undefined, "aria-busy": p.showProgress ? "true" : undefined });
  Button({
    variant: p.primary ? "filled" : "text", enabled: p.enabled !== false, modifier: look,
    onClick: () => { if (!p.waiting) p.onClick(); },
  }, () => {
    if (p.showProgress) CircularProgressIndicator({ size: 18, label: p.label });
    Text(p.label);
  });
};
