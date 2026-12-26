import {
  BasicTreeView, BasicTriStateCheckbox, compositionLocalOf, Element, Icon, Modifier, treeCheck, treeToggle, widgetCss,
  type Content, type ModifierChain, type TreeBehavior, type TreeLabels, type TreeNode, type TreeNodeState, type WithModifier,
} from "../../framework.ts";
import { textCss, useForcedColors } from "../../building-blocks/index.ts";
import { boxLook, useMarkCss } from "../form/choice-look.ts";
import { stillWell } from "../form/field-look.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { floating, quiet } from "../look/relief.ts";
import { motionOf } from "../overlay/theme-speed.ts";
import { useMotionCss } from "../theme/motion-css.ts";
import { selectedContentOf } from "../theme/color-from-accent.ts";
import { Colors, Motion, Shapes, Sizes, Typography } from "../theme/theme.ts";

/** `icon` is the arrow of a branch. `selected` and `selectedContent` belong to a chosen row. */
export type TreeViewColors = "container" | "content" | "icon" | "selected" | "selectedContent" | "error";
/** `shape`, `textStyle`, and `contentPadding` are for every row. The room before deeper levels is added to that. */
export interface TreeViewLook extends Look<TreeViewColors, "row" | "toggle" | "check" | "icon" | "label" | "nameField"> {
  /** How far one level is to the right of the one above, in px. */
  indent?: number;
}
declare module "../look/customize.ts" {
  interface ComponentLooks { treeView: TreeViewLook }
}

const ENGLISH: TreeLabels = {
  rename: (name) => `New name for ${name}`,
  loading: "loading",
  loaded: (name, count) => `${name}: ${count} ${count === 1 ? "item" : "items"}`,
  failed: (name) => `${name} could not be loaded`,
  cut: (names) => `${names.join(", ")} cut`,
  moved: (names, target) => `${names.join(", ")} moved to ${target ?? "the top"}`,
};
/**
 * Words for every TreeView below it, so they are given once per language:
 *
 *   CompositionLocalProvider([LocalTreeLabels.provides({ loading: stringResource("loading"), ... })], content);
 */
export const LocalTreeLabels = compositionLocalOf<Partial<TreeLabels>>(() => ({}));

export interface TreeViewProps<T = unknown> extends TreeBehavior<T>, WithModifier, TreeViewLook {
  /** Before the name, such as a folder or a picture of the kind of file. */
  icon?: (node: TreeNode<T>, state: TreeNodeState) => void;
  /** At the end of a row, such as a number or a menu button. */
  trailing?: (node: TreeNode<T>, state: TreeNodeState) => void;
  labels?: Partial<TreeLabels>;
}

const useTreeCss = widgetCss("tree", [
  "[data-k-tree-arrow]:dir(rtl){scale:-1 1}[aria-expanded=true]>[data-k-tree-toggle] [data-k-tree-arrow]{rotate:90deg;scale:1 1}",
  `[data-k-tree-arrow]{transition:rotate ${Motion.fast} ease-out}`,
  `[data-k-tree-target]{outline:2px dashed ${Colors.primaryText}!important;outline-offset:2px;border-radius:${Shapes.small}}`,
  "@media (forced-colors:active){[role=treeitem][data-k-tree-over]{outline:2px dashed Highlight!important}}",
  // The border that indents a row is see-through, and contrast themes would give it a color.
  "@media (forced-colors:active){[data-k-tree-indent]{border-color:Canvas!important}}",
]);

const SIDE = 24;
const place = Modifier.css({ display: "grid", "place-items": "center", "flex-shrink": "0" });
const HOVER = "color-mix(in oklab, currentColor 7%, transparent)";
const SPINNER = Modifier.size(14).borderRadius("50%").css({ border: "2px solid currentColor", "border-top-color": "transparent", "forced-color-adjust": "none" }).attr("data-k-motion", "spin");
/** The arrow keeps its size and gets a larger area, up to the edge of the row. */
const toggleBox = place.css({ width: `${SIDE}px`, "align-self": "stretch", "margin-inline-start": "-4px" }).borderRadius(Shapes.extraSmall);

/**
 * Things inside of things: files and folders, chapters, departments. Rows are quiet, because there are many of them.
 *
 *   const tree = rememberTreeState({ initiallyExpanded: ["src"] });
 *   TreeView({ label: "Files", nodes, state: tree, selected: file.value, onSelectedChange: (ids) => (file.value = ids) });
 *
 * For a menu of pages, take a NavigationDrawer, and for a table with parts that open, a DataTable.
 */
export const TreeView = <T = unknown>(props: TreeViewProps<T>): void => {
  const p = { ...props, ...lookFor("treeView", props) } as TreeViewProps<T>;
  const { colors = {}, parts = {}, indent = 20, icon, trailing, labels, modifier, shape, textStyle, contentPadding, ...behavior } = p;
  useTreeCss();
  useMarkCss();
  useMotionCss();
  useForcedColors();
  const words = { ...ENGLISH, ...LocalTreeLabels.current, ...labels };
  const own = lookModifier({ shape, textStyle, contentPadding });

  const row = (node: TreeNode<T>, s: TreeNodeState): ModifierChain => {
    let m = Modifier.css({ display: "flex", "align-items": "center", gap: "6px", "box-sizing": "border-box", "min-width": "0" }).css(textCss({ style: Typography.bodySmall }))
      .heightIn({ min: `max(${Sizes.small}, ${Sizes.touch})` }).padding({ horizontal: 8, vertical: 4 }).borderRadius(Shapes.extraSmall).then(quiet(HOVER)).focus((f) => f.css({ "outline-offset": "-2px" }));
    if (colors.content) m = m.color(colors.content);
    if (s.isSelected) m = m.background(colors.selected ?? Colors.selected).color(selectedContentOf(colors, Colors.onSurface)).hover((h) => h.background(colors.selected ?? Colors.selected));
    if (s.isDropTarget) m = m.background(Colors.primaryContainer).css({ outline: `2px dashed ${Colors.primaryText}`, "outline-offset": "-2px" }).attr("data-k-tree-over", "");
    if (s.isCut) m = m.alpha(0.55);
    m = m.overrideWith(own).overrideWith(parts.row);
    // A border and not padding, so the padding of a row can be anything.
    return s.level > 1 ? m.css({ "border-inline-start": `${(s.level - 1) * indent}px solid transparent`, "background-clip": "border-box" }).attr("data-k-tree-indent", "") : m;
  };

  BasicTreeView<T>({
    ...behavior, animationSpec: motionOf(p, "medium"), labels: words, modifier: Modifier.css({ "min-width": "0" }).then(colors.container ? Modifier.background(colors.container) : undefined).overrideWith(modifier),
    rowModifier: row,
    dragPreview: ([first, ...others]) => {
      Element("div", { modifier: floating(undefined, Shapes.small).css(textCss({ style: Typography.label })).css({ display: "flex", gap: "8px" }).padding({ horizontal: 10, vertical: 6 }) }, () => {
        Element("span", { text: first?.label ?? "" });
        if (others.length) Element("span", { modifier: Modifier.color(Colors.muted), text: `+${others.length}` });
      });
    },
    nameFieldModifier: stillWell("outlined", {}, { contentPadding: { horizontal: 6, vertical: 2 } }).css({ flex: "1 1 auto", "min-width": "0", "min-height": "0", width: "100%", font: "inherit" }).borderRadius(Shapes.extraSmall)
      .overrideWith(parts.nameField),
  }, (node, s, nameField) => {
    const tint = Modifier.color(colors.icon ?? (s.isSelected ? "inherit" : Colors.muted));
    Element("span", { modifier: (s.isBranch ? toggleBox.then(treeToggle) : toggleBox.attr("aria-hidden", "true")).then(tint).overrideWith(parts.toggle) }, () => {
      if (s.isLoading) Element("span", { modifier: SPINNER });
      else if (s.isBranch) Icon("M9 6l6 6-6 6", { size: 16, strokeWidth: 2.25, modifier: Modifier.attr("data-k-tree-arrow", "") });
    });
    if (s.checked !== undefined) {
      Element("span", { modifier: place.then(treeCheck).css({ "align-self": "stretch", "padding-inline-end": "4px" }) }, () => {
        BasicTriStateCheckbox({
          state: s.checked!, onClick: NOTHING, enabled: s.isEnabled,
          modifier: boxLook().margin(0).css({ "pointer-events": "none" }).attrs({ tabindex: -1, "aria-hidden": "true" }).overrideWith(parts.check),
        });
      });
    }
    if (icon) Element("span", { modifier: place.then(tint).overrideWith(parts.icon) }, () => icon(node, s));
    if (s.isRenaming) nameField();
    else Element("span", { modifier: NAME.then(s.hasFailed ? Modifier.color(colors.error ?? Colors.error) : undefined).overrideWith(parts.label), text: node.label });
    if (trailing) Element("span", { modifier: place }, (() => trailing(node, s)) as Content);
  });
};
const NAME = Modifier.css({ flex: "1 1 auto", "min-width": "0", "overflow-wrap": "anywhere" });
const NOTHING = (): void => {};
