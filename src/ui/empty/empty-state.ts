import { Element, Modifier, type Content, type ModifierChain, type TagName, type WithModifier } from "../../framework.ts";
import { textCss } from "../../building-blocks/index.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { Colors, Shapes, Spacing, Typography } from "../theme/theme.ts";

/** `label` is the quieter text below the title, and `icon` the sign with `iconContainer` behind it. */
export interface EmptyStateLook extends Look<"container" | "content" | "label" | "icon" | "iconContainer", "icon" | "title" | "text" | "actions"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks {
    /** Also for what lists show by themselves when nothing is in them. */
    emptyState: EmptyStateLook;
  }
}

export interface EmptyStateProps extends WithModifier, EmptyStateLook {
  /** What is not there: "No messages yet". */
  title?: string;
  /** Why, or what to do about it. */
  text?: string | Content;
  /** Only decoration, so screen readers skip it. */
  icon?: Content;
  /** Instead of `icon`: a drawing of your own, without anything around it. */
  picture?: Content;
  /** One button, or two at most. */
  actions?: Content;
  /** "small" for a place inside of something else, such as a card or a menu. */
  size?: "medium" | "small";
  /** "p" by default. A heading only where the whole page is empty. */
  titleAs?: TagName;
}

const TILE = 56;
/**
 * Says why there is nothing here, and what can be done. Pass it as `empty` to a list, a table, or UiStateContent:
 *
 *   EmptyState({ icon: () => Icon(INBOX), title: "No messages yet", text: "New ones show up here.", actions: () => Button(...) });
 */
export const EmptyState = (props: EmptyStateProps): void => {
  const p = { ...props, ...lookFor("emptyState", props) };
  const { title, text, icon, picture, actions, size = "medium", colors = {}, parts = {} } = p;
  const isSmall = size === "small";
  const words = (style: Parameters<typeof textCss>[0]["style"], color: string): ModifierChain =>
    Modifier.css(textCss({ style })).color(color).margin(0).css({ "max-width": "44ch", "text-wrap": "balance", "overflow-wrap": "break-word" });
  let box = Modifier.fillMaxWidth().css({ display: "flex", "flex-direction": "column", "align-items": "center", "text-align": "center" })
    .padding({ horizontal: Spacing.large, vertical: isSmall ? 20 : 36 });
  if (colors.container) box = box.background(colors.container).borderRadius(Shapes.medium);
  Element("div", { modifier: box.overrideWith(lookModifier(p)).overrideWith(p.modifier) }, () => {
    if (picture) Element("div", { modifier: Modifier.css({ "max-width": "100%", "margin-bottom": "16px" }).overrideWith(parts.icon), attrs: { "aria-hidden": "true" } }, picture);
    else if (icon) {
      Element("div", {
        modifier: Modifier.css({ display: "grid", "place-items": "center", "margin-bottom": isSmall ? "8px" : "14px" }).size(isSmall ? 40 : TILE).borderRadius(isSmall ? Shapes.small : Shapes.medium)
          .background(colors.iconContainer ?? Colors.surfaceVariant).color(colors.icon ?? Colors.muted).css({ outline: "1px solid transparent", "outline-offset": "-1px" }).overrideWith(parts.icon),
        attrs: { "aria-hidden": "true" },
      }, icon);
    }
    if (title) Element(p.titleAs ?? "p", { modifier: words(isSmall ? Typography.label : Typography.titleSmall, colors.content ?? "inherit").overrideWith(parts.title), text: title });
    if (text !== undefined) {
      const look = words(Typography.bodySmall, colors.label ?? Colors.muted).css({ "margin-top": title ? "4px" : "0" }).overrideWith(parts.text);
      if (typeof text === "string") Element("p", { modifier: look, text });
      else Element("div", { modifier: look }, text);
    }
    if (actions) Element("div", { modifier: Modifier.css({ display: "flex", "flex-wrap": "wrap", "justify-content": "center", gap: "8px", "margin-top": isSmall ? "12px" : "18px" }).overrideWith(parts.actions) }, actions);
  });
};
