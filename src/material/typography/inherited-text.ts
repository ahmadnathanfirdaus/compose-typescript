import { CompositionLocalProvider, compositionLocalOf, type Content } from "../../framework.ts";

/** Whether the text of something around it is already right, such as that of a button. */
export const LocalInheritsText = compositionLocalOf(() => false);

/**
 * Internal: Typography inside takes the text style of the component around it, and is a `<span>`, unless it says something else. For
 * the content of whatever has a text style of its own: buttons, chips, tabs, and menu items.
 */
export const InheritText = (content: Content): void => CompositionLocalProvider([LocalInheritsText.provides(true)], content);
