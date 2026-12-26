import { touchTarget, flushSync, Modifier, Element, Icon, type Content, type ModifierChain } from "../../framework.ts";
import { selectedAttribute, textCss } from "../../building-blocks/index.ts";
import { lookFor, lookModifier, withModifierColor, type Look } from "../look/customize.ts";
import { heldDown, PRESSED, quiet, raised } from "../look/relief.ts";
import { readableOn } from "../theme/color-from-accent.ts";
import { Colors, Elevation, Shapes, Sizes, Typography } from "../theme/theme.ts";
import { Text } from "../text/text.ts";
import { LocalChipSelection } from "./chip-group.ts";
import { Pressable, type PressableProps } from "./pressable.ts";

const CHECK = "M5 12.5l4.5 4.5L19 7.5";
const CROSS = "M7 7l10 10M17 7L7 17";

/** `edge` is there when the chip can be pressed. `selected` and `selectedContent` are the colors while it is on. */
export interface ChipLook extends Look<"container" | "content" | "border" | "edge" | "selected" | "selectedContent", "text" | "check" | "remove"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks {
    /** All kinds of chips. */
    chip: ChipLook;
  }
}

interface ChipState {
  selected?: boolean;
  elevated?: boolean;
  enabled?: boolean;
  isKey: boolean;
}
const OFF = Modifier.css({ ...PRESSED, cursor: "not-allowed", opacity: "0.5" });
/** A chip that can be pressed is a small key, and stays down while it is on. One that only informs lies flat. */
const lookOf = ({ selected, elevated, enabled = true, isKey }: ChipState, p: ChipLook): ModifierChain => {
  const { colors = {} } = p;
  const base = Modifier.css({ display: "inline-flex", "align-items": "center", gap: "6px", "flex-shrink": "0", "max-width": "100%" })
    .css(textCss({ style: Typography.label })).heightIn({ min: Sizes.small }).padding({ horizontal: 12 });
  const own = lookModifier(p);
  const { selected: chosenColor } = colors;
  const chosen = [chosenColor ?? Colors.primaryContainer, colors.selectedContent ?? (chosenColor ? readableOn(chosenColor) : Colors.onPrimaryContainer)] as const;
  if (!isKey) {
    const flat = base.background(selected ? chosen[0] : colors.container ?? Colors.surfaceVariant).color(selected ? chosen[1] : colors.content ?? Colors.onSurface)
      .borderRadius(Shapes.extraSmall).border(1, colors.border ?? "transparent").overrideWith(own);
    return enabled ? flat : flat.alpha(0.5);
  }
  const { container } = colors;
  let key = base.then(raised({
    color: container, contentColor: colors.content, edge: colors.edge, height: Sizes.edgeSmall, shape: Shapes.extraSmall, shadow: elevated ? Elevation.level3 : undefined,
  })).border(1, colors.border ?? (elevated || container ? "transparent" : Colors.outline));
  if (selected) key = key.overrideWith(heldDown(...chosen).css({ "border-color": colors.border ?? "transparent" }));
  return (enabled ? key : key.overrideWith(OFF)).overrideWith(own);
};

export interface ChipProps extends PressableProps, ChipLook {
  label: string;
  leadingIcon?: Content;
  trailingIcon?: Content;
  /** With a soft shadow, for chips on top of a picture. */
  elevated?: boolean;
}

const words = (label: string, { parts }: ChipLook): void => Text(label, { modifier: Modifier.css({ "min-width": "0" }).overrideWith(parts?.text) });

const chip = (p: ChipProps, selected?: boolean, extra?: ModifierChain): void => {
  const { label, leadingIcon, trailingIcon, elevated, href, newTab, onClick, enabled, contentDescription } = p;
  const content = () => {
    leadingIcon?.();
    words(label, p);
    trailingIcon?.();
  };
  const isKey = onClick !== undefined || href !== undefined || extra !== undefined;
  const look = lookOf({ selected, elevated, enabled, isKey }, p);
  if (!isKey) return Element("span", { modifier: look.attrs({ role: contentDescription ? "img" : undefined, "aria-label": contentDescription }).overrideWith(p.modifier) }, content);
  Pressable({ href, newTab, onClick, enabled, contentDescription, modifier: look.then(touchTarget()).then(extra).overrideWith(p.modifier) }, content);
};
const withLook = <P extends ChipLook>(p: P): P => withModifierColor({ ...p, ...lookFor("chip", p) });

/** Starts something that fits what is on the screen, such as "Add to calendar". Without onClick and href it only informs, such as "Paid". */
export const AssistChip = (p: ChipProps): void => chip(withLook(p));
/** A suggestion to continue with, such as a quick reply. */
export const SuggestionChip = (p: Omit<ChipProps, "trailingIcon">): void => chip(withLook(p));

export interface FilterChipProps extends Omit<ChipProps, "href" | "newTab"> {
  selected: boolean;
  /** The same as `colors.selected`. */
  selectedColor?: string;
  /** The same as `colors.selectedContent`. */
  selectedContentColor?: string;
  /** The check mark that takes the place of leadingIcon while selected. */
  showCheck?: boolean;
}
/** On or off. Inside a ChipGroup with selection "single" it is one choice out of several. */
export const FilterChip = (p: FilterChipProps): void => {
  const { selected, selectedColor, selectedContentColor, showCheck = true, ...rest } = withLook(p);
  const role = LocalChipSelection.current === "single" ? "radio" : undefined;
  const leadingIcon = selected && showCheck ? () => Icon(CHECK, { size: 18, modifier: Modifier.css({ "margin-inline-start": "-4px" }).overrideWith(p.parts?.check) }) : p.leadingIcon;
  chip({ ...rest, leadingIcon, colors: { ...rest.colors, selected: rest.colors?.selected ?? selectedColor, selectedContent: rest.colors?.selectedContent ?? selectedContentColor } }, selected,
    Modifier.attrs({ role, [selectedAttribute(role ?? "button")]: String(selected) }));
};

export interface InputChipProps extends Omit<ChipProps, "href" | "newTab" | "trailingIcon" | "contentDescription"> {
  selected?: boolean;
  /** Adds a remove button. Delete and Backspace work as well. */
  onRemove?: () => void;
  /** Name of the remove button, e.g. "Remove Budi". Required together with onRemove. */
  removeLabel?: string;
}

/** A tint of the text, because the chip can have any color. */
const REMOVE_HOVER = "color-mix(in srgb, currentColor 14%, transparent)";
const removeButtons = (chip: Element) =>
  [...(chip.closest("[data-k-chips]") ?? chip.parentElement!).querySelectorAll<HTMLElement>("[data-k-chip-remove]")].filter((x) => !x.closest("[inert]"));

/** Something the user entered: a recipient, a tag. */
export const InputChip = (props: InputChipProps): void => {
  const p = withLook(props);
  const { label, leadingIcon, selected, elevated, onClick, onRemove, enabled = true } = p;
  if (import.meta.env.DEV && onRemove && !p.removeLabel) throw new Error("InputChip with onRemove needs a removeLabel.");

  const remove = (chip: HTMLElement) => {
    const before = removeButtons(chip);
    const at = before.findIndex((x) => chip.contains(x));
    const hadFocus = chip.contains(document.activeElement);
    const field = chip.closest("[data-k-field]")?.querySelector<HTMLElement>("input,textarea");
    onRemove!();
    flushSync();
    // Without this, the keyboard would start again at the top of the page.
    if (hadFocus && (!chip.isConnected || chip.closest("[inert]"))) (before[at + 1] ?? before[at - 1] ?? field)?.focus();
  };
  const content = () => {
    leadingIcon?.();
    words(label, p);
  };
  const inner = Modifier.css({ display: "inline-flex", "align-items": "center", gap: "6px", "align-self": "stretch", "min-width": "0" }).padding(p.contentPadding ?? { horizontal: 12 });

  Element("span", {
    modifier: lookOf({ selected, elevated, enabled, isKey: onClick !== undefined }, { ...p, contentPadding: 0 }).css({ gap: "0" }).overrideWith(p.modifier),
    on: {
      keydown: (e) => {
        if (!enabled || !onRemove || (e.key !== "Delete" && e.key !== "Backspace")) return;
        e.preventDefault();
        remove(e.currentTarget);
      },
    },
  }, () => {
    if (onClick) {
      const pressed = Modifier.attrs({ "aria-pressed": selected === undefined ? undefined : String(selected) });
      Pressable({ onClick, enabled, modifier: inner.borderRadius("inherit").css({ cursor: "inherit" }).then(touchTarget()).then(pressed) }, content);
    } else {
      Element("span", { modifier: inner }, content);
    }
    if (!onRemove) return;
    Element("button", {
      modifier: Modifier.css({ display: "grid", "place-items": "center", border: "0", background: "none", padding: "0", "margin-inline": "-6px 4px" })
        .size(24).borderRadius(Shapes.extraSmall).then(quiet(REMOVE_HOVER)).then(touchTarget()).overrideWith(p.parts?.remove),
      attrs: { type: "button", disabled: !enabled, "aria-label": p.removeLabel, "data-k-chip-remove": "" },
      on: { click: (e) => remove(e.currentTarget.parentElement!) },
    }, () => Icon(CROSS, { size: 16 }));
  });
};
