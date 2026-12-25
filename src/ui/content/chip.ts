import { flushSync, type Content } from "../../runtime/composer.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { selectedAttribute } from "../../style/modifier/semantics.ts";
import { Colors, Shapes, Typography } from "../../style/theme.ts";
import { Element } from "../element.ts";
import { Icon } from "../media/media.ts";
import { Text } from "../text/text.ts";
import { LocalChipSelection } from "./chip-group.ts";
import { Pressable, type PressableProps } from "./pressable.ts";
import { stateLayer, touchTarget } from "./state-layer.ts";
import { shadowOf } from "./elevation.ts";

const CHECK = "M5 12.5l4.5 4.5L19 7.5";
const CROSS = "M7 7l10 10M17 7L7 17";

interface ChipLook {
  selected?: boolean;
  elevated?: boolean;
  enabled?: boolean;
  selectedColor?: string;
  selectedContentColor?: string;
}
const lookOf = ({ selected, elevated, enabled = true, selectedColor, selectedContentColor }: ChipLook): ModifierChain => {
  const m = Modifier.css({ display: "inline-flex", "align-items": "center", gap: "8px", "flex-shrink": "0", "white-space": "nowrap" })
    .heightIn({ min: 32 }).padding({ horizontal: 12 }).borderRadius(Shapes.small).alpha(enabled ? 1 : 0.5)
    .border(1, selected || elevated ? "transparent" : Colors.outline)
    .background(selected ? selectedColor ?? Colors.primaryContainer : elevated ? Colors.surface : "transparent")
    .color(selected ? selectedContentColor ?? Colors.onPrimaryContainer : Colors.onSurface);
  return elevated ? m.shadow(shadowOf(1)!) : m;
};

export interface ChipProps extends PressableProps {
  label: string;
  leadingIcon?: Content;
  trailingIcon?: Content;
  /** With a shadow instead of an outline, for chips on top of a picture. */
  elevated?: boolean;
}

const chip = (p: ChipProps, look: ChipLook, extra?: ModifierChain): void => {
  const { label, leadingIcon, trailingIcon, elevated, ...press } = p;
  Pressable({
    ...press,
    modifier: lookOf({ ...look, elevated, enabled: p.enabled })
      .then(stateLayer(p.enabled, elevated ? shadowOf(1) : undefined)).then(touchTarget()).then(extra).then(p.modifier),
  }, () => {
    leadingIcon?.();
    Text(label, { style: Typography.label });
    trailingIcon?.();
  });
};

/** Starts something that fits what is on the screen, such as "Add to calendar". */
export const AssistChip = (p: ChipProps): void => chip(p, {});
/** A suggestion to continue with, such as a quick reply. */
export const SuggestionChip = (p: Omit<ChipProps, "trailingIcon">): void => chip(p, {});

export interface FilterChipProps extends Omit<ChipProps, "href" | "newTab"> {
  selected: boolean;
  selectedColor?: string;
  selectedContentColor?: string;
  /** The check mark that takes the place of leadingIcon while selected. */
  showCheck?: boolean;
}
/** On or off. Inside a ChipGroup with selection "single" it is one choice out of several. */
export const FilterChip = (p: FilterChipProps): void => {
  const { selected, selectedColor, selectedContentColor, showCheck = true, ...rest } = p;
  const role = LocalChipSelection.current === "single" ? "radio" : undefined;
  const leadingIcon = selected && showCheck ? () => Icon(CHECK, { size: 18 }) : p.leadingIcon;
  chip({ ...rest, leadingIcon }, { selected, selectedColor, selectedContentColor },
    Modifier.attrs({ role, [selectedAttribute(role ?? "button")]: String(selected) }));
};

export interface InputChipProps extends Omit<ChipProps, "href" | "newTab" | "trailingIcon" | "contentDescription"> {
  selected?: boolean;
  /** Adds a remove button. Delete and Backspace work as well. */
  onRemove?: () => void;
  /** Name of the remove button, e.g. "Remove Budi". Required together with onRemove. */
  removeLabel?: string;
}

const removeButtons = (chip: Element) =>
  [...(chip.closest("[data-k-chips]") ?? chip.parentElement!).querySelectorAll<HTMLElement>("[data-k-chip-remove]")];

/** Something the user entered: a recipient, a tag. */
export const InputChip = (p: InputChipProps): void => {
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
    if (hadFocus && !chip.isConnected) (before[at + 1] ?? before[at - 1] ?? field)?.focus();
  };
  const content = () => {
    leadingIcon?.();
    Text(label, { style: Typography.label });
  };
  const inner = Modifier.css({ display: "inline-flex", "align-items": "center", gap: "8px", "align-self": "stretch" }).padding({ horizontal: 12 });

  Element("span", {
    modifier: lookOf({ selected, elevated, enabled }).css({ gap: "0" }).padding({ horizontal: 0 }).then(p.modifier),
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
      Pressable({ onClick, enabled, modifier: inner.borderRadius("inherit").then(stateLayer(enabled)).then(touchTarget()).then(pressed) }, content);
    } else {
      Element("span", { modifier: inner }, content);
    }
    if (!onRemove) return;
    Element("button", {
      modifier: Modifier.css({ display: "grid", "place-items": "center", border: "0", background: "none", padding: "0", "margin-inline": "-6px 4px" })
        .size(24).borderRadius(Shapes.full).then(stateLayer(enabled)).then(touchTarget()),
      attrs: { type: "button", disabled: !enabled, "aria-label": p.removeLabel, "data-k-chip-remove": "" },
      on: { click: (e) => remove(e.currentTarget.parentElement!) },
    }, () => Icon(CROSS, { size: 16 }));
  });
};
