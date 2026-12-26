import {
  BasicTreeView, Element, mix, Modifier, treeCheck, treeToggle, widgetCss, type Content, type ModifierChain, type TreeBehavior, type TreeLabels, type TreeNode, type TreeNodeState, type WithModifier,
} from "../../framework.ts";
import { useForcedColors } from "../../building-blocks/index.ts";
import { onlyGiven } from "../form/control-message.ts";
import { BOX_CHECKED, BOX_EMPTY, BOX_PARTLY } from "../form/glyphs.ts";
import { CHEVRON_RIGHT, ERROR } from "../icon/glyphs.ts";
import { ICON_SIZE, SvgIcon } from "../icon/svg-icon.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { paperModifier } from "../paper/paper.ts";
import { Spinner } from "../progress/spinner.ts";
import { Colors, createTransition, dense, Shape } from "../theme/theme.ts";
import { lightDark, tintOf } from "../theme/tones.ts";
import { themeMotion } from "../transitions/theme-motion.ts";
import { InheritText } from "../typography/inherited-text.ts";
import { variantModifier } from "../typography/typography.ts";

/** Words that are read aloud, or that name something without a text. Those that nobody gives are in English. */
export type TreeViewLabels = TreeLabels;

/**
 * `selected` is the color that a chosen item has a tint of, and `icon` that of the arrows and checkboxes. `content` as a part is one row, and
 * `iconContainer` the place of its arrow. `shape`, `textStyle`, and `contentPadding` are for every row. The room before deeper levels comes on top of that.
 */
export interface RichTreeViewDefaults extends Look<"container" | "content" | "icon" | "selected" | "error", "content" | "iconContainer" | "checkbox" | "icon" | "label" | "labelInput"> {
  /** How far one level is to the right of the one above, in px. Default: 12 */
  itemChildrenIndentation?: number;
  /** Words that are read aloud. Those that nobody gives are in English. */
  labels?: Partial<TreeViewLabels>;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { richTreeView: RichTreeViewDefaults }
}
export interface RichTreeViewProps<T = unknown> extends Omit<TreeBehavior<T>, "label">, WithModifier, RichTreeViewDefaults {
  /** What is in the tree, for screen readers. */
  contentDescription: string;
  /** Before the name of an item, such as a folder. */
  itemIcon?: (node: TreeNode<T>, state: TreeNodeState) => void;
  /** At the end of an item, such as a number or a button. */
  itemAction?: (node: TreeNode<T>, state: TreeNodeState) => void;
  /** For a branch that is closed. Without a `collapseIcon` it turns when the branch opens. Default: an arrow to the end of the line */
  expandIcon?: Content;
  /** For a branch that is open. */
  collapseIcon?: Content;
  /** In the place of the arrow, for an item with nothing inside. */
  endIcon?: Content;
}

const ENGLISH: TreeViewLabels = {
  rename: (name) => `New name for ${name}`,
  loading: "Loading\u2026",
  loaded: (name, count) => `${name}: ${count} ${count === 1 ? "item" : "items"}`,
  failed: (name) => `${name} could not be loaded`,
  cut: (names) => `${names.join(", ")} cut`,
  moved: (names, target) => `${names.join(", ")} moved to ${target ?? "the top"}`,
};

const useTreeCss = widgetCss("material-tree", [
  "[data-m-tree-arrow]:dir(rtl){scale:-1 1}[aria-expanded=true]>[data-k-tree-toggle]>[data-m-tree-arrow=turns]{rotate:90deg;scale:1 1}",
  `[data-k-tree-target]{outline:2px dashed ${Colors.primaryText};outline-offset:2px;border-radius:${Shape.borderRadius}}`,
  "@media (forced-colors:active){[role=treeitem][data-m-tree-over]{outline:2px dashed Highlight!important}}",
]);

const PLACE = Modifier.css({ display: "inline-flex", "align-items": "center", "justify-content": "center", "flex-shrink": "0" });
/** 16px wide for the eye. A press counts up to the edges of the row, and 4px to both sides. */
const ARROW = PLACE.css({ width: "24px", "margin-inline-end": "-4px", "align-self": "stretch", [ICON_SIZE]: "18px" });
const LABEL = Modifier.css({ flex: "1 1 auto", "min-width": "0", overflow: "hidden", "text-overflow": "ellipsis" });
const usualMotion = themeMotion("standard");

const boxOf = { on: BOX_CHECKED, off: BOX_EMPTY, indeterminate: BOX_PARTLY } as const;

/**
 * Things inside of things, such as files and folders, chapters, or departments. It is made from data and not from parts, so only the items near the
 * screen are on the page, and thousands of them are fine:
 *
 *   const tree = rememberTreeState({ initiallyExpanded: ["src"] });
 *   RichTreeView({ contentDescription: "Files", nodes, state: tree, selected: file.value, onSelectedChange: (ids) => { file.value = ids; } });
 *
 * The keys are those that people know from other trees: arrows, Home, End, and the first letters of a name. With `onRename`, F2 changes a
 * name, and with `onMove` items can be dragged into other branches.
 */
export const RichTreeView = <T = unknown>(props: RichTreeViewProps<T>): void => {
  const p = { ...props, ...lookFor("richTreeView", props) } as RichTreeViewProps<T>;
  const {
    colors = {}, parts = {}, contentDescription, itemChildrenIndentation: indent = 12, itemIcon, itemAction, expandIcon, collapseIcon, endIcon, labels, modifier, shape, textStyle, contentPadding, ...behavior
  } = p;
  useTreeCss();
  useForcedColors();
  const accent = colors.selected ?? Colors.primaryText;
  const own = lookModifier({ shape, textStyle, contentPadding });

  const row = (_: TreeNode<T>, s: TreeNodeState): ModifierChain => {
    // Where nothing else can be chosen, a checkbox chooses its item.
    const isChosen = s.isSelected || (p.selected === undefined && s.checked === "on");
    const [rest, over, focused] = isChosen
      ? [tintOf(accent, "selected"), tintOf(accent, "activated"), lightDark(mix(accent, 20, "transparent"), mix(accent, 28, "transparent"))] : ["transparent", Colors.actionHover, Colors.actionFocus];
    let m = variantModifier("body1").css({
      display: "flex", "align-items": "center", gap: "8px", "box-sizing": "border-box", width: "100%", position: "relative", cursor: s.isEnabled ? "pointer" : "default", "user-select": "none", "-webkit-user-select": "none",
      "background-color": rest, "border-radius": Shape.borderRadius, "outline-offset": "-2px",
    }).padding({ horizontal: 8, vertical: dense(4) }).color(colors.content ?? Colors.textPrimary);
    if (s.isEnabled) m = m.hover((at) => at.css({ "background-color": over })).focus((at) => at.css({ "background-color": focused }));
    else m = m.alpha(0.38);
    if (s.isDropTarget) m = m.css({ "background-color": tintOf(accent, "activated"), outline: `2px dashed ${accent}` }).attr("data-m-tree-over", "");
    if (s.isCut) m = m.alpha(0.6);
    return m.overrideWith(own).overrideWith(parts.content);
  };
  const tinted = colors.icon ? Modifier.color(colors.icon) : Modifier;

  const Arrow = (s: TreeNodeState): void => {
    if (s.isLoading) return Spinner(14);
    if (!s.isBranch) return endIcon?.();
    const isOpen = s.isExpanded && collapseIcon !== undefined;
    const turns = Modifier.css({ display: "inline-flex" }).transition(createTransition("rotate", { duration: "shortest" })).attr("data-m-tree-arrow", isOpen || collapseIcon ? "" : "turns");
    Element("span", { modifier: turns }, isOpen ? collapseIcon : expandIcon ?? (() => SvgIcon(CHEVRON_RIGHT)));
  };

  BasicTreeView<T>({
    ...behavior, label: contentDescription, labels: { ...ENGLISH, ...labels && onlyGiven(labels) }, animationSpec: p.animationSpec === undefined ? usualMotion : p.animationSpec,
    modifier: Modifier.css(colors.container ? { "background-color": colors.container } : {}).overrideWith(modifier), rowModifier: row,
    dragPreview: ([first, ...others]) => {
      Element("div", { modifier: paperModifier({ elevation: 8 }).then(variantModifier("body2")).css({ display: "flex", gap: "8px" }).padding({ horizontal: 12, vertical: 6 }) }, () => {
        Element("span", { text: first?.label ?? "" });
        if (others.length) Element("span", { modifier: Modifier.color(Colors.textSecondary), text: `+${others.length}` });
      });
    },
    nameFieldModifier: Modifier.css({
      flex: "1 1 auto", "min-width": "0", width: "100%", height: "1.5rem", "box-sizing": "border-box", border: "0", padding: "0 2px", margin: "0 -2px", font: "inherit", "letter-spacing": "inherit", "background-color": Colors.backgroundPaper,
      "border-radius": Shape.borderRadius,
    }).color(Colors.textPrimary).overrideWith(parts.labelInput),
  }, (node, s, nameField) => InheritText(() => {
    // Before the arrow and not in the row, so that the padding of a row can be anything.
    Element("span", { modifier: ARROW.css({ "margin-inline-start": `${(s.level - 1) * indent - 4}px` }).then(s.isBranch ? treeToggle : Modifier.attr("aria-hidden", "true")).then(tinted).overrideWith(parts.iconContainer) }, () => Arrow(s));
    if (s.checked !== undefined) {
      const color = !s.isEnabled ? Colors.actionDisabled : s.checked === "off" ? colors.icon ?? Colors.textSecondary : accent;
      const box = boxOf[s.checked];
      Element("span", { modifier: PLACE.then(treeCheck).css({ "align-self": "stretch" }).color(color).overrideWith(parts.checkbox) }, () => SvgIcon(box));
    }
    if (itemIcon) Element("span", { modifier: PLACE.then(tinted).css({ [ICON_SIZE]: "20px" }).overrideWith(parts.icon) }, () => itemIcon(node, s));
    if (s.isRenaming) nameField();
    else Element("span", { modifier: (s.hasFailed ? LABEL.color(colors.error ?? Colors.errorText) : LABEL).overrideWith(parts.label), text: node.label });
    // A color alone would not tell everybody.
    if (s.hasFailed) Element("span", { modifier: PLACE.color(colors.error ?? Colors.errorText).css({ [ICON_SIZE]: "18px" }).attr("aria-hidden", "true") }, () => SvgIcon(ERROR));
    if (itemAction) Element("span", { modifier: PLACE }, () => itemAction(node, s));
  }));
};
