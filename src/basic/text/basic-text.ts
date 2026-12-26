import { emit, type Content } from "../../runtime/composer.ts";
import { CompositionLocalProvider } from "../../runtime/composition-local.ts";
import { Modifier } from "../../style/modifier.ts";
import { LocalContentColor, LocalTextStyle } from "../../style/text-style.ts";
import { splitArgs, type ContainerWidget, type WithTag } from "../../foundation/element.ts";
import { textCss, type TextFit, type TextLook } from "./text-css.ts";

export interface BasicTextProps extends WithTag, TextLook, TextFit {}

/**
 * What BasicText puts on its element, for a text component of your own that should not be one composable deeper:
 *   emit("span", { ...textProps({ maxLines: 1 }), text })
 */
export const textProps = (p: BasicTextProps) => Modifier.css(textCss({
  ...p, style: { ...LocalTextStyle.current, ...p.style }, color: p.color ?? LocalContentColor.current,
})).then(p.modifier).toProps();

/** Plain text without a look of its own. Use `as` for meaning: "h1", "p", "strong", "em", "time", and so on. */
export const BasicText = (text: string | number, props: BasicTextProps = {}): void => {
  emit(props.as ?? "span", { ...textProps(props), text: String(text) });
};

/**
 * One paragraph of mixed text. What is inside takes over its style:
 *   BasicRichText(() => { BasicText("Contact "); Link({ href: "/contact" }, () => BasicText("us")); });
 */
export const BasicRichText: ContainerWidget<BasicTextProps> = (a: BasicTextProps | Content, b?: Content): void => {
  const [p, content] = splitArgs(a, b);
  emit(p.as ?? "p", textProps(p), content && (() => {
    // The browser hands the style down already. Texts that wrote it again would undo what this paragraph changed.
    CompositionLocalProvider([LocalTextStyle.provides({}), LocalContentColor.provides(undefined)], content);
  }));
};
