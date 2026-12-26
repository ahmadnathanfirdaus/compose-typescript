import {
  AnimatedItems, Element, Icon, Modifier, rememberId, slideInVertically, slideOutVertically, widgetCss, type BasicPickerProps, type Content, type ModifierChain, type OptionId,
  type OptionReaders, type OptionState, type PickerFieldBox, type PickerPanelState, type PickerStatus,
} from "../../framework.ts";
import { useForcedColors } from "../../building-blocks/index.ts";
import { Button, IconButton } from "../button/button.ts";
import { InputChip } from "../content/chip.ts";
import { CircularProgressIndicator } from "../feedback/progress.ts";
import { lookFor, type ComponentLooks, type Look } from "../look/customize.ts";
import { floating } from "../look/relief.ts";
import { floatingMotion } from "../overlay/popup-surface.ts";
import { motionOf } from "../overlay/theme-speed.ts";
import { shaded } from "../overlay/scrim.ts";
import { topCorners } from "../overlay/sheet-parts.ts";
import { Text } from "../text/text.ts";
import { Colors, Shapes, Sizes, Spacing, Typography } from "../theme/theme.ts";
import { bareInput, FieldBox, FieldIconButton, type FieldDecoration } from "./field-box.ts";
import type { FieldColors, FieldParts } from "./field-look.ts";
import { fieldAria, FieldFrame, type FieldProps } from "./field.ts";
import { HighlightedText } from "./highlighted-text.ts";

/**
 * The closed field is a key, as that of a Select. `panel` floats next to it, or comes from below on phones: `search` is the field in it,
 * `option` one of the rows, `check` the sign on a chosen one, and `group` the name above a group. `selected` is the color of chosen rows.
 */
export interface PickerLook extends Look<FieldColors | "edge" | "selected", Exclude<FieldParts, "counter" | "prefix" | "suffix"> | "arrow" | "clear" | "panel" | "search" | "option" | "check" | "group"> {}

export interface PickerProps<T, Id extends OptionId> extends PickerLook, FieldProps, Pick<FieldDecoration, "leadingIcon" | "trailingIcon">,
  Omit<BasicPickerProps<T, Id>, keyof FieldProps | keyof OptionReaders<T, Id> | "optionContent" | "field" | "invalid" | "panelModifier" | "sheet" | "searchModifier" | "searchBox" | "footer"
    | "optionModifier" | "groupHeading" | "statusContent" | "listModifier" | "enter" | "exit" | "animationSpec" | "side" | "gap" | "maxHeight">,
  OptionReaders<T, Id> {
  /** Draws an option. By default its icon, its label with what was typed in bold, and its description. */
  optionContent?: (option: T, state: OptionState) => void;
  /** Shows when nothing fits, e.g. with a button that adds what was typed. */
  emptyContent?: (query: string) => void;
}

const LENS = ["M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14", "M16 16l4.5 4.5"];
const CROSS = "M7 7l10 10M17 7L7 17";
const CHECK = "M5 12.5l4.5 4.5L19 7.5";

/** The box shows the focus of the button in it, because it looks like the button. */
const usePickerCss = widgetCss("picker", [
  "@supports selector(:has(*)){[data-k-pick]:focus-visible{outline:none}[data-k-field]:has(>[data-k-pick]:focus-visible){outline:2px solid var(--k-ring,CanvasText);outline-offset:max(3px,var(--ui-sizes-edge) + 1px)}}",
  "[data-k-pick]:disabled{cursor:not-allowed}",
  // The search field has the focus all the time, and little room around it, so its ring lies on its line.
  "[data-k-picker-panel] [data-k-field]:has(:is(input):focus-visible){outline-offset:-1px}",
]);

const bareButton = Modifier.attr("data-k-pick", "").padding({ vertical: 4, horizontal: 0 }).css({
  flex: "1 1 0", "min-width": "0", "align-self": "stretch", cursor: "inherit", "border-radius": "inherit", overflow: "hidden", "text-overflow": "ellipsis", "white-space": "nowrap",
});
// What stays above and below the list would cover the line of contrast themes, so that one lies outside.
const panelLook = floating().css({ "min-width": "min(260px, calc(100vw - 16px))", "outline-offset": "0" });
const sheetLook = floating(undefined, topCorners()).css({ height: "calc(100dvh - 20px - var(--k-keyboard,0px))", "padding-bottom": "env(safe-area-inset-bottom)" });
const fromBelow = (height: number) => height;
const { scrimModifier, ...sheetMotion } = shaded("medium");

const row = Modifier.css({ display: "flex", "align-items": "center", gap: "10px", cursor: "pointer", "overflow-wrap": "anywhere" })
  .heightIn({ min: `max(${Sizes.control} - 4px, ${Sizes.touch})` }).padding({ horizontal: 10, vertical: 6 }).borderRadius(Shapes.small);
const optionLook = ({ isActive, isSelected, isEnabled }: OptionState, look: PickerLook): ModifierChain =>
  row.background(isSelected ? look.colors?.selected ?? Colors.selected : isActive ? Colors.surfaceVariant : "transparent")
    // The same ring as around everything else, because this is where the keyboard is.
    .css(isActive ? { outline: `2px solid ${Colors.onSurface}`, "outline-offset": "-2px" } : {})
    .css(isEnabled ? {} : { opacity: "0.5", cursor: "not-allowed" })
    .hover((m) => (isEnabled && !isActive && !isSelected ? m.background(Colors.surfaceVariant) : m)).overrideWith(look.parts?.option);
const slot = Modifier.css({ display: "flex", "flex-shrink": "0" });
const lines = Modifier.css({ display: "grid", "min-width": "0", flex: "1 1 auto" });
const note = Modifier.css({ display: "flex", "align-items": "center", "flex-wrap": "wrap", gap: "10px" }).color(Colors.muted).padding({ horizontal: 16, vertical: 14 });
const bar = Modifier.css({ display: "flex", "align-items": "center", gap: Spacing.small });

const drawOption = <T, Id extends OptionId>(p: PickerProps<T, Id>) => (option: T, state: OptionState): void => {
  if (p.optionContent) p.optionContent(option, state);
  else {
    // The plain kind of option has these as fields. With optionId, the app says where they are.
    const plain = (p.optionId ? {} : option) as { label?: string; description?: string; icon?: Content };
    const icon = p.optionIcon ? p.optionIcon(option) : plain.icon;
    const description = p.optionDescription ? p.optionDescription(option) : plain.description;
    if (icon) Element("span", { modifier: slot }, icon);
    Element("span", { modifier: lines }, () => {
      HighlightedText(p.optionLabel ? p.optionLabel(option) : plain.label ?? "", { query: state.query });
      if (description) HighlightedText(description, { query: state.query, style: Typography.bodySmall, color: Colors.muted });
    });
  }
  if (state.isSelected) Icon(CHECK, { size: 18, modifier: Modifier.color(Colors.primaryText).css({ "margin-inline-start": "auto", "flex-shrink": "0" }).overrideWith(p.parts?.check) });
};

const drawStatus = (p: PickerProps<any, any>) => ({ kind, text, query, retry, labels }: PickerStatus): void => {
  if (kind === "empty" && p.emptyContent) return p.emptyContent(query);
  Element("div", { modifier: note }, () => {
    if (kind === "loading" || kind === "more") CircularProgressIndicator({ size: 18, label: text });
    Text(text);
    if (retry) Button({ variant: "outlined", size: "small", onClick: retry }, () => Text(labels.retry));
  });
};

const drawSearch = (p: PickerProps<any, any>, isMultiple: boolean) => (search: Content, state: PickerPanelState): void => {
  const { isSheet, labels, query } = state;
  Element("div", { modifier: Modifier.css({ display: "grid", "grid-template-columns": "minmax(0,1fr)", gap: Spacing.small }).padding(isSheet ? { horizontal: Spacing.large, top: Spacing.medium, bottom: Spacing.small } : Spacing.small) }, () => {
    if (isSheet) {
      Element("div", { modifier: bar }, () => {
        Text(p.label, { style: Typography.title, modifier: Modifier.css({ flex: "1 1 auto", "min-width": "0", "overflow-wrap": "anywhere" }) });
        if (isMultiple) Button({ size: "small", onClick: state.close }, () => Text(labels.done));
        else IconButton({ contentDescription: labels.close, onClick: state.close }, () => Icon(CROSS));
      });
    }
    FieldBox({
      invalid: false, leadingIcon: () => Icon(LENS, { size: 18 }), look: { parts: { field: p.parts?.search } },
      trailingIcon: () => {
        // A place of its own, so nothing moves while a server is asked.
        if (state.isLoading) CircularProgressIndicator({ size: 18, label: labels.loading });
        else if (query) FieldIconButton({ contentDescription: labels.clear, onClick: state.clearQuery }, () => Icon(CROSS, { size: 18 }));
      },
    }, search);
  });
};

const footer = (p: { clearable?: boolean; showChooseAll?: boolean }) => (state: PickerPanelState): void => {
  const { labels, chosenCount, addableCount, isFull } = state;
  const quietButton = (text: string, onClick: () => void, enabled = true) => Button({ variant: "text", size: "small", enabled, onClick }, () => Text(text));
  Element("div", {
    modifier: bar.css({ "flex-wrap": "wrap", "border-top": `1px solid ${Colors.outline}`, "min-height": Sizes.control }).padding({ horizontal: Spacing.medium, vertical: 6 }),
  }, () => {
    Text(labels.chosen(chosenCount), { style: Typography.label, color: Colors.muted, modifier: Modifier.css({ "margin-inline-end": "auto" }) });
    if (p.showChooseAll) quietButton(labels.chooseAll(addableCount), state.chooseShown, addableCount > 0 && !isFull);
    if (p.clearable) quietButton(labels.clear, state.clear, chosenCount > 0);
  });
};

/** What a MultiSelect shows in the closed field. */
export interface ChoiceSummary {
  /** "chips" shows every choice, and "count" only how many there are. */
  summary?: "chips" | "count";
  /** At most this many chips. The rest is a number. */
  maxChips?: number;
}
export interface SeveralLook extends ChoiceSummary {
  /** A button that chooses everything that fits what was typed. */
  showChooseAll?: boolean;
}

const chipPlace = Modifier.css({ display: "flex", "min-width": "0", "max-width": "100%" });
const fieldBox = <T, Id extends OptionId>(p: PickerProps<T, Id>, ids: { messageId: string; inputId: string; labelId: string }, several?: SeveralLook): PickerFieldBox<T, Id> => (trigger, state) => {
  const { parts = {} } = p;
  const { chosen, labels, isExpanded, isEmpty, isEnabled } = state;
  const canChange = isEnabled && !p.readOnly;
  const { summary = "chips", maxChips = 12 } = several ?? {};
  const chips = several && summary === "chips" && !isEmpty ? () => {
    AnimatedItems(chosen.slice(0, maxChips), { key: ({ id }) => `${typeof id} ${id}`, axis: "horizontal", animationSpec: motionOf(p, "fast"), modifier: chipPlace }, ({ label, remove }) => {
      InputChip({ label, enabled: isEnabled, ...(canChange && { onRemove: remove, removeLabel: labels.remove(label) }) });
    });
    if (chosen.length > maxChips) Text(`+${chosen.length - maxChips}`, { style: Typography.label, modifier: Modifier.attr("aria-hidden", "true").padding({ horizontal: 4 }) });
  } : undefined;
  const only = several ? undefined : chosen[0]?.option;
  const ownIcon = only === undefined ? undefined : p.optionIcon ? p.optionIcon(only) : p.optionId ? undefined : (only as { icon?: Content }).icon;
  FieldFrame(p, ids.messageId, () => {
    FieldBox({
      invalid: Boolean(p.error), enabled: isEnabled, readOnly: p.readOnly, opens: p.readOnly ? undefined : { isOpen: isExpanded }, look: p, chips,
      leadingIcon: p.leadingIcon ?? ownIcon,
      // Chips come closer to the edge, while the arrow stays where it is in every other field.
      modifier: chips && p.contentPadding === undefined ? Modifier.css({ "padding-inline-end": "var(--field-x)" }).then(state.boxModifier) : state.boxModifier,
      trailingIcon: () => {
        if (p.clearable && !isEmpty && canChange) {
          FieldIconButton({ contentDescription: labels.clear, onClick: state.clear, modifier: Modifier.margin({ horizontal: 0, vertical: -4 }).overrideWith(parts.clear) }, () => Icon(CROSS, { size: 18 }));
        }
        if (p.trailingIcon) p.trailingIcon();
        else if (!p.readOnly) Icon("M6 9l6 6 6-6", { size: 18, modifier: parts.arrow });
      },
    }, trigger);
  }, ids);
};

/** Everything that SearchableSelect and MultiSelect have in common, as options for the Basic ones. */
export const rememberPickerLook = <T, Id extends OptionId>(name: "searchableSelect" | "multiSelect", props: PickerProps<T, Id>, several?: SeveralLook) => {
  usePickerCss();
  useForcedColors();
  const p: PickerProps<T, Id> = { ...props, ...(lookFor(name, props as ComponentLooks[typeof name]) as PickerLook) };
  const ids = { messageId: rememberId("field"), inputId: rememberId("field"), labelId: rememberId("field") };
  const { parts = {} } = p;
  const aria = fieldAria(p, ids.messageId);
  const heading = (group: string) => Text(group, {
    style: Typography.labelSmall, color: Colors.muted, modifier: Modifier.css({ display: "block" }).padding({ horizontal: 10, top: 10, bottom: 4 }).overrideWith(parts.group),
  });
  const basic: BasicPickerProps<T, Id> = {
    ...p, field: { id: ids.inputId, labelId: p.hideLabel ? null : ids.labelId, messageId: aria["aria-describedby"] }, invalid: Boolean(p.error), modifier: bareButton.overrideWith(parts.input),
    ...floatingMotion, gap: 8, maxHeight: 400, panelModifier: panelLook.overrideWith(parts.panel),
    sheet: { panelModifier: sheetLook.overrideWith(parts.panel), scrimModifier, ...sheetMotion, enter: slideInVertically(fromBelow), exit: slideOutVertically(fromBelow) },
    listModifier: Modifier.padding({ horizontal: 6, top: 0, bottom: 6 }), optionModifier: (_, state) => optionLook(state, p), optionContent: drawOption(p), groupHeading: heading,
    statusContent: drawStatus(p), searchModifier: bareInput(), searchBox: drawSearch(p, several !== undefined), footer: several && footer({ clearable: p.clearable, showChooseAll: several.showChooseAll }),
  };
  return { p, basic, fieldBox: fieldBox(p, ids, several) };
};
