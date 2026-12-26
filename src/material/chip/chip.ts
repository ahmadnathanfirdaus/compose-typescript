import { Element, flushSync, mix, Modifier, touchTarget, type Content, type ModifierChain } from "../../framework.ts";
import { pressReset } from "../../building-blocks/index.ts";
import { AVATAR_FONT, AVATAR_SIZE } from "../avatar/avatar.ts";
import { CANCEL } from "../icon/glyphs.ts";
import { ICON_SIZE, SvgIcon } from "../icon/svg-icon.ts";
import { lookFor, lookModifier, provideLooks, type Look } from "../look/customize.ts";
import { forcedEdge } from "../look/forced-edge.ts";
import { emitPressable, type PressableProps, type WithRipple } from "../press/pressable.ts";
import { colorRole, type ColorName } from "../theme/color-roles.ts";
import { Colors, createTransition, denseHeight, Shadows, TextStyles } from "../theme/theme.ts";
import { contrastTextOn, darkToneOf, lightDark, tintOf } from "../theme/tones.ts";

/** `container` is the area. With another one, the text and the tone below the pointer follow from it. */
export interface ChipDefaults extends Look<"container" | "content" | "border", "avatar" | "icon" | "label" | "deleteIcon">, WithRipple {
  /** Default: "filled" */
  variant?: "filled" | "outlined";
  /** 32 or 24px high. Default: "medium" */
  size?: "small" | "medium";
  /** Default: "default", a light gray */
  color?: "default" | ColorName;
  /**
   * Name of the delete button, e.g. "Remove Ana", or a function that gets the label. A theme can say it for all chips:
   * `{ chip: { deleteLabel: (label) => \`Remove ${label}\` } }`. Required together with `onDelete`.
   */
  deleteLabel?: string | ((label: string) => string);
}
declare module "../look/customize.ts" {
  interface MaterialComponents { chip: ChipDefaults }
}
export interface ChipProps extends Pick<PressableProps, "onClick" | "enabled" | "href" | "newTab" | "locale" | "contentDescription" | "modifier">, ChipDefaults {
  /** What it says. It is cut off where there is no room. */
  label: string;
  /** An Avatar at the start. It gets the size of the chip. */
  avatar?: Content;
  /** An icon at the start, 24px or 18px in a small chip. */
  icon?: Content;
  /** Adds a button that takes the chip away. Delete and Backspace do the same while the focus is in the chip. */
  onDelete?: () => void;
  /** Instead of the disc with a cross. */
  deleteIcon?: Content;
}

type Variant = NonNullable<ChipDefaults["variant"]>;
type Size = NonNullable<ChipDefaults["size"]>;
/** Room before what is at the start, before and after the label, and after the button. Part of it goes into the line of an outlined one. */
const ROOM: Record<Variant, Record<Size, { start: number; label: number; end: number }>> = {
  filled: { medium: { start: 5, label: 12, end: 5 }, small: { start: 4, label: 8, end: 4 } },
  outlined: { medium: { start: 4, label: 11, end: 5 }, small: { start: 2, label: 7, end: 3 } },
};
/** The label has more room than it needs next to an icon. */
const PULL = { medium: "-6px", small: "-4px" };
const ICONS = { medium: ["1.5rem", "22px"], small: ["18px", "16px"] } as const;

interface Face {
  container: string;
  content: string;
  border?: string;
  over: string;
  focused: string;
  icon: string;
  cross: string;
  crossOver: string;
}
const faceOf = ({ variant, color = "default", colors = {} }: ChipDefaults): Face => {
  const role = color === "default" ? undefined : colorRole(color);
  const { container, border } = colors;
  const quiet = { icon: "inherit", cross: Colors.actionDisabled, crossOver: Colors.textSecondary };
  const onArea = (content: string) => ({ content, icon: "inherit", cross: lightDark(mix(content, 70, "transparent"), mix(content, 80, "transparent")), crossOver: content });
  if (container) return { container, over: darkToneOf(container), focused: darkToneOf(container), border, ...onArea(colors.content ?? contrastTextOn(container)) };
  if (variant === "outlined") {
    const text = colors.content ?? role?.text;
    if (text) return { container: "transparent", ...onArea(text), cross: mix(text, 70, "transparent"), over: tintOf(text, "hover"), focused: tintOf(text, "focus"), border: border ?? mix(text, 70, "transparent") };
    return { ...quiet, container: "transparent", content: Colors.textPrimary, over: Colors.actionHover, focused: Colors.actionFocus, border: border ?? lightDark(Colors.grey400, Colors.grey700), icon: lightDark(Colors.grey700, Colors.grey300) };
  }
  if (role) return { container: role.main, over: role.dark, focused: role.dark, border, ...onArea(colors.content ?? role.contrastText) };
  return {
    ...quiet, container: Colors.actionSelected, content: colors.content ?? Colors.textPrimary, border, icon: colors.content ? "inherit" : lightDark(Colors.grey700, Colors.grey300),
    over: lightDark("rgb(0 0 0/.12)", "rgb(255 255 255/.24)"), focused: lightDark("rgb(0 0 0/.2)", "rgb(255 255 255/.28)"),
  };
};

const ROW = Modifier.css({ display: "inline-flex", "align-items": "center", "justify-content": "center" });

/** `isWhole`: the chip itself is what people press, and nothing inside of it. */
const lookOf = (p: ChipDefaults, face: Face, { isPressed, isWhole, isOff }: Record<"isPressed" | "isWhole" | "isOff", boolean>): ModifierChain => {
  const { size = "medium" } = p;
  let m = ROW.then(forcedEdge()).css({
    "max-width": "100%", "vertical-align": "middle", "white-space": "nowrap", "font-family": TextStyles.body1.fontFamily!, "font-size": "0.8125rem", "line-height": "1.5", "background-color": face.container,
  }).color(face.content).height(size === "small" ? 24 : denseHeight(32)).borderRadius("16px").transition(createTransition(["background-color", "box-shadow"]));
  if (face.border) m = m.border(1, face.border);
  if (isPressed) {
    const focused = (at: ModifierChain) => at.css({ "background-color": face.focused });
    m = m.hover((at) => at.css({ "background-color": face.over })).active((at) => at.shadow(Shadows[1]));
    m = isWhole ? m.focus(focused) : m.focusWithin(focused);
  }
  if (isOff) m = m.alpha(0.38).css({ "pointer-events": "none" });
  return m.overrideWith(lookModifier({ shape: p.shape, textStyle: p.textStyle }));
};

const DELETE = "data-m-chip-delete";
/** The chips that belong together, whether or not each of them has an element around it. */
const deleteButtons = (chip: HTMLElement): HTMLElement[] =>
  [...(chip.closest("ul,ol,[role=list],[role=listbox],[role=group]") ?? chip.parentElement!).querySelectorAll<HTMLElement>(`[${DELETE}]`)].filter((x) => !x.closest("[inert]"));

const deleteChip = (chip: HTMLElement, onDelete: () => void): void => {
  const before = deleteButtons(chip);
  const at = before.findIndex((x) => chip.contains(x));
  const hadFocus = chip.contains(document.activeElement);
  const field = chip.closest("[data-k-field]")?.querySelector<HTMLElement>("input,textarea");
  onDelete();
  flushSync();
  // Without this, the keyboard would start again at the top of the page.
  if (hadFocus && (!chip.isConnected || chip.closest("[inert]"))) (before[at + 1] ?? before[at - 1] ?? field)?.focus();
};

/**
 * Something small that stands for itself: a tag, a choice, somebody in a list of recipients. With `onClick` or `href` it can be pressed,
 * and with `onDelete` it can be taken away:
 *
 *   Chip({ label: "Ana Putri", avatar: () => Avatar({ contentDescription: "", src: ana }), onDelete: remove, deleteLabel: "Remove Ana Putri" });
 */
export const Chip = (props: ChipProps): void => {
  const p: ChipProps = { ...props, ...lookFor("chip", props) };
  const { label, avatar, icon, onClick, href, onDelete, deleteLabel, enabled = true, variant = "filled", size = "medium", color = "default", parts = {} } = p;
  if (import.meta.env.DEV && onDelete && !deleteLabel) throw new Error("Chip with onDelete needs a deleteLabel, the name of its delete button.");
  const face = faceOf({ ...p, variant });
  const room = ROOM[variant][size];
  const [iconSize, crossSize] = ICONS[size];
  const isPressed = onClick !== undefined || href !== undefined;
  const avatarRole = color === "primary" || color === "secondary" ? colorRole(color) : undefined;
  const atStart = Modifier.css({ display: "inline-flex", "flex-shrink": "0", "margin-inline": `${room.start}px ${PULL[size]}` });

  const inside = () => {
    if (avatar) {
      Element("span", { modifier: atStart.css({ [AVATAR_SIZE]: size === "small" ? "18px" : "24px", [AVATAR_FONT]: size === "small" ? "0.625rem" : "0.75rem" }).overrideWith(parts.avatar) }, () => {
        provideLooks({ avatar: { colors: avatarRole ? { container: avatarRole.dark, content: avatarRole.contrastText } : { content: lightDark("rgb(0 0 0/1)", "rgb(255 255 255/1)") } } }, avatar);
      });
    }
    if (icon) Element("span", { modifier: atStart.color(face.icon).css({ [ICON_SIZE]: iconSize }).overrideWith(parts.icon) }, icon);
    Element("span", { modifier: Modifier.css({ overflow: "hidden", "text-overflow": "ellipsis" }).padding(p.contentPadding ?? { horizontal: room.label }).overrideWith(parts.label), text: label });
  };
  const look = (isWhole: boolean) => lookOf(p, face, { isPressed, isWhole, isOff: !enabled });
  if (!onDelete) {
    if (isPressed) return emitPressable(p, look(true).then(touchTarget()), inside);
    const { contentDescription } = p;
    return Element("span", { modifier: look(true).attrs({ role: contentDescription ? "img" : undefined, "aria-label": contentDescription, "aria-disabled": enabled ? undefined : "true" }).overrideWith(p.modifier) }, inside);
  }

  Element("span", {
    modifier: look(false).overrideWith(p.modifier),
    on: {
      keydown: (e) => {
        if (!enabled || (e.key !== "Delete" && e.key !== "Backspace")) return;
        e.preventDefault();
        deleteChip(e.currentTarget, onDelete);
      },
    },
  }, () => {
    const inner = ROW.css({ "align-self": "stretch", "min-width": "0", "border-radius": "inherit" });
    if (isPressed) emitPressable({ ...p, disableRipple: true, modifier: undefined }, inner.then(touchTarget()), inside);
    else Element("span", { modifier: inner }, inside);
    Element("button", {
      modifier: pressReset().css({ display: "inline-flex", "flex-shrink": "0", "margin-inline": `${PULL[size]} ${room.end}px`, "border-radius": "50%", cursor: "pointer", [ICON_SIZE]: crossSize })
        .color(face.cross).hover((at) => at.color(face.crossOver)).active((at) => at.color(face.crossOver)).then(touchTarget()).attr(DELETE, "").overrideWith(parts.deleteIcon),
      attrs: { type: "button", disabled: !enabled, "aria-label": typeof deleteLabel === "function" ? deleteLabel(label) : deleteLabel },
      on: { click: (e) => deleteChip(e.currentTarget.parentElement!, onDelete) },
    }, p.deleteIcon ?? (() => SvgIcon(CANCEL)));
  });
};
