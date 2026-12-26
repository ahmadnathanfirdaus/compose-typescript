import { Modifier, widgetCss, type Content, type WithTag } from "../../framework.ts";
import { scrollStop } from "../../building-blocks/index.ts";
import { actionsRow } from "../layout/actions-row.ts";
import { slot, slotLook, type ActionsDefaults, type SlotDefaults } from "../layout/slot.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { Colors } from "../theme/theme.ts";
import { Typography, type TypographyDefaults, type TypographyProps } from "../typography/typography.ts";
import { LocalDialog } from "./local-dialog.ts";

export interface DialogTitleDefaults extends Look<"container" | "content"> {}
export interface DialogContentDefaults extends SlotDefaults {
  /** Lines above and below, which show that a long content scrolls. */
  dividers?: boolean;
}
export interface DialogContentTextDefaults extends TypographyDefaults {}
export interface DialogActionsDefaults extends ActionsDefaults {}
declare module "../look/customize.ts" {
  interface MaterialComponents { dialogTitle: DialogTitleDefaults; dialogContent: DialogContentDefaults; dialogContentText: DialogContentTextDefaults; dialogActions: DialogActionsDefaults }
}
export interface DialogTitleProps extends WithTag, DialogTitleDefaults {}
export interface DialogContentProps extends WithTag, DialogContentDefaults {}
export interface DialogActionsProps extends WithTag, DialogActionsDefaults {}
export interface DialogContentTextProps extends TypographyProps {}

const useDialogCss = widgetCss("material-dialog", ["[data-m-dialog-content]{--m-dialog-top:initial}[data-m-dialog-title]+[data-m-dialog-content]{--m-dialog-top:0px}"]);

/** The heading of a Dialog, and its name for screen readers: `DialogTitle("Delete this file?")`. */
export const DialogTitle = (text: string | Content, props: DialogTitleProps = {}): void => {
  const p = { ...props, ...lookFor("dialogTitle", props) };
  useDialogCss();
  const m = Modifier.css({ flex: "0 0 auto" }).padding({ horizontal: 24, vertical: 16 }).attrs({ id: LocalDialog.current?.titleId, "data-m-dialog-title": "" });
  const look: TypographyProps = { variant: "h6", as: p.as ?? "h2", modifier: slotLook(m, p).overrideWith(p.modifier) };
  if (typeof text === "string") Typography(text, look);
  else Typography(look, text);
};

/** What is between the title and the buttons of a Dialog. This part scrolls when it is higher than the screen. */
export const DialogContent = slot<DialogContentDefaults>("dialogContent", ({ dividers, colors }) => {
  useDialogCss();
  const m = Modifier.css({ flex: "1 1 auto", "overflow-y": "auto" }).attr("data-m-dialog-content", "").then(scrollStop()).focus((at) => at.css({ "outline-offset": "-2px" }));
  if (!dividers) return m.padding({ horizontal: 24, vertical: 20 }).css({ "padding-top": "var(--m-dialog-top,20px)" });
  const line = `1px solid ${colors?.border ?? Colors.divider}`;
  return m.padding({ horizontal: 24, vertical: 16 }).css({ "border-top": line, "border-bottom": line });
});

/** A paragraph in a DialogContent. The first one of an "alertdialog" is read together with its name. */
export const DialogContentText = (text: string | Content, props: DialogContentTextProps = {}): void => {
  const look: TypographyProps = { variant: "body1", as: "p", color: "textSecondary", ...props, ...lookFor("dialogContentText", props), modifier: Modifier.attrs({ id: LocalDialog.current?.textId }).overrideWith(props.modifier) };
  if (typeof text === "string") Typography(text, look);
  else Typography(look, text);
};

/** The buttons of a Dialog, at its end. The one that people came for is the last. */
export const DialogActions = slot<DialogActionsDefaults>("dialogActions", (p) => actionsRow(p, true).css({ flex: "0 0 auto" }));
