import {
  BasicTransferButton, BasicTransferList, BasicTransferOptions, Element, Modifier, rememberId, type Content, type ModifierChain, type OptionId, type OptionReaders, type SearchableOption, type TransferColumn, type TransferLabels, type TransferSide,
  type WithModifier,
} from "../../framework.ts";
import { buttonModifier } from "../button/button.ts";
import { Checkbox } from "../choice/checkbox.ts";
import { messageOf, onlyGiven, type ControlMessage } from "../form/control-message.ts";
import { isEnabledHere } from "../form/enabled.ts";
import { FormHelperText } from "../form/form-helper-text.ts";
import { BOX_CHECKED, BOX_EMPTY } from "../form/glyphs.ts";
import { SvgIcon } from "../icon/svg-icon.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { paperModifier } from "../paper/paper.ts";
import { ripple } from "../press/ripple.ts";
import { colorRole } from "../theme/color-roles.ts";
import { Colors, createTransition, denseHeight } from "../theme/theme.ts";
import { InheritText } from "../typography/inherited-text.ts";
import { Typography, variantModifier } from "../typography/typography.ts";

/** `list` is the paper around one of the two lists, `option` one of its rows, `header` what is above it, and `button` moves things over. */
export interface TransferListDefaults extends Look<"container" | "content" | "checked" | "error" | "helperText", "list" | "header" | "option" | "button" | "helperText"> {
  /** A header with the name of the list, how many are marked, and a checkbox for all. It takes the place of the two buttons that move everything. */
  showSelectAll?: boolean;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { transferList: TransferListDefaults }
}
export interface TransferListLabels extends TransferLabels {
  /** How many are marked, below the name of a list. Default: (marked, all) => `${marked}/${all} selected` */
  count?: (marked: number, all: number) => string;
}
export interface TransferListProps<T, Id extends OptionId> extends WithModifier, TransferListDefaults, ControlMessage, Pick<OptionReaders<T, Id>, "optionId" | "optionLabel" | "optionEnabled"> {
  /** Everything there is, in both lists together. */
  options: readonly T[];
  /** The ids of what is in the second list, in its order. */
  value: readonly Id[];
  /** Gets the ids of the second list after something has moved. */
  onValueChange: (value: Id[]) => void;
  /** Names of the two lists, and words for screen readers. */
  labels: TransferListLabels;
  /** Draws an option next to its box. By default its label. */
  optionContent?: (option: T) => void;
  /** false switches it off. Default: true */
  enabled?: boolean;
  /** Forms send every chosen id under this name. */
  name?: string;
}

const optionLook = (p: TransferListDefaults): ModifierChain => Modifier.css({ display: "flex", "align-items": "center", cursor: "pointer", padding: "4px 16px", "min-height": denseHeight(32, 2), "white-space": "nowrap", "background-color": "transparent" })
  .then(variantModifier("body2")).transition(createTransition("background-color", { duration: "shortest" })).hover((at) => at.css({ "background-color": Colors.actionHover })).disabled((at) => at.alpha(0.38).css({ cursor: "default" }))
  .css({ "outline-offset": "-2px" }).then(ripple()).overrideWith(lookModifier({ textStyle: p.textStyle })).overrideWith(p.parts?.option);

/** On phones the lists are below each other, so the signs point down and up. Without a direction they would turn around once more in Arabic. */
const SIGN = Modifier.css({ rotate: "90deg", direction: "ltr", "unicode-bidi": "isolate" }).sm((at) => at.css({ rotate: "0deg", direction: "inherit", "unicode-bidi": "normal" }));

interface TransferList {
  // First, so TypeScript knows what `optionId` gets.
  <T, Id extends OptionId>(p: TransferListProps<T, Id> & Required<Pick<OptionReaders<T, Id>, "optionId" | "optionLabel">>): void;
  <O extends SearchableOption<any>>(p: TransferListProps<O, O["id"]>): void;
}
/**
 * Two lists, to choose some things out of many: mark them in one list and move them to the other.
 *
 *   TransferList({ options: countries, labels: { available: "All countries", chosen: "This trip" }, ...form.field("countries") });
 *
 * Each list is one stop for Tab. The arrow keys move, Space marks, and Ctrl+A marks all.
 */
export const TransferList: TransferList = <T, Id extends OptionId>(props: TransferListProps<T, Id>): void => {
  const p = { ...props, ...lookFor("transferList", props) };
  const { labels, colors = {}, parts = {}, showSelectAll = false } = p;
  const enabled = isEnabledHere(p.enabled);
  const labelOf = p.optionLabel ?? ((option: T) => (option as unknown as SearchableOption<Id>).label);
  const messageId = rememberId("message");
  const message = messageOf(p);
  const on = colors.checked ?? colorRole("primary").text;
  const option = optionLook(p);
  // On the lists, because a group cannot be wrong, and this is what a form goes to.
  const wrong = p.error ? { "aria-invalid": "true", "aria-describedby": messageId } : {};

  const list = (side: TransferSide, column: TransferColumn) => {
    const paper = paperModifier({ elevation: 1, colors: onlyGiven({ container: colors.container, content: colors.content }) }).css({ display: "flex", "flex-direction": "column", width: "200px", "max-width": "100%", height: showSelectAll ? "300px" : "230px" });
    Element("div", { modifier: paper.overrideWith(lookModifier({ shape: p.shape, contentPadding: p.contentPadding })).overrideWith(parts.list) }, () => {
      if (showSelectAll) header(column);
      BasicTransferOptions<T>({ side, optionModifier: option, modifier: Modifier.css({ overflow: "auto", flex: "1 1 auto", padding: "8px 0", "outline-offset": "-2px" }).attrs(wrong) }, (item, { isChecked }) => {
        SvgIcon(isChecked ? BOX_CHECKED : BOX_EMPTY, { modifier: Modifier.color(isChecked ? on : Colors.textSecondary).css({ "margin-inline": "9px 13px" }) });
        InheritText(() => {
          if (p.optionContent) p.optionContent(item);
          else Element("span", { modifier: Modifier.css({ overflow: "hidden", "text-overflow": "ellipsis" }), text: labelOf(item) });
        });
      });
    });
  };
  const header = ({ label, count, checkedCount, allChecked, checkAll }: TransferColumn) => {
    Element("div", { modifier: Modifier.css({ display: "flex", "align-items": "center", gap: "8px", padding: "8px 16px 8px 7px", "border-bottom": `1px solid ${Colors.divider}` }).overrideWith(parts.header) }, () => {
      Checkbox({ checked: allChecked === "on", indeterminate: allChecked === "indeterminate", onCheckedChange: checkAll, enabled: enabled && count > 0, contentDescription: label, colors: onlyGiven({ checked: colors.checked }) });
      Element("div", { modifier: Modifier.css({ "min-width": "0" }) }, () => {
        Typography(label, { variant: "body2", as: "p", noWrap: true });
        Typography((labels.count ?? ((marked, all) => `${marked}/${all} selected`))(checkedCount, count), { variant: "body2", as: "p", color: colors.content ? "inherit" : "textSecondary" });
      });
    });
  };
  const button = (to: TransferSide, all: boolean, words: string) => {
    const look = Modifier.css({ display: "inline-flex", "align-items": "center", "justify-content": "center", cursor: "pointer", margin: "4px 0" }).then(buttonModifier({ variant: "outlined", size: "small" })).then(ripple()).disabled((at) => at.css({ cursor: "default" }));
    BasicTransferButton({ to, all, modifier: look.overrideWith(parts.button) }, () => Element("span", { modifier: SIGN, attrs: { "aria-hidden": "true" }, text: words }));
  };

  const lists = (modifier: ModifierChain | undefined) => BasicTransferList<T, Id>({ options: p.options, value: p.value, onValueChange: p.onValueChange, optionId: p.optionId, optionLabel: p.optionLabel, optionEnabled: p.optionEnabled, labels, enabled, name: p.name, modifier }, ({ available, chosen }) => {
    list("available", available);
    Element("div", { modifier: Modifier.css({ display: "flex", "flex-direction": "row", gap: "0 8px" }).sm((at) => at.css({ "flex-direction": "column" })) }, () => {
      if (!showSelectAll) button("chosen", true, "\u226b");
      button("chosen", false, ">");
      button("available", false, "<");
      if (!showSelectAll) button("available", true, "\u226a");
    });
    list("chosen", chosen);
  });
  const row = Modifier.css({ display: "flex", "flex-direction": "column", gap: "16px", "justify-content": "center", "align-items": "center" }).sm((at) => at.css({ "flex-direction": "row" }));
  if (p.error === undefined && !p.helperText) return lists(row.overrideWith(p.modifier));
  const inside: Content = () => {
    lists(row.semantics({ role: "group" }).attrs({ "aria-describedby": message ? messageId : undefined }));
    FormHelperText(message, { field: { id: null, labelId: null, messageId }, invalid: Boolean(p.error), enabled, animationSpec: p.animationSpec, modifier: parts.helperText, colors: onlyGiven({ content: colors.helperText, error: colors.error }) });
  };
  // One column, as wide as the lists, so the message begins where they do.
  Element("div", { modifier: Modifier.css({ display: "grid", "justify-content": "center" }).overrideWith(p.modifier) }, inside);
};
