import { BasicRichText, textProps, type BasicTextProps } from "../../basic/text/basic-text.ts";
import { emit, type Content } from "../../runtime/composer.ts";
import { px, type Size } from "../../style/modifier.ts";
import type { TextStyle } from "../../style/theme.ts";
import { splitArgs, type ContainerWidget } from "../element.ts";

export interface TextProps extends Omit<BasicTextProps, "breakWords"> {
  fontSize?: Size;
  fontWeight?: number;
  fontFamily?: string;
  letterSpacing?: Size;
  /** A number is a multiple of the font size. */
  lineHeight?: number | string;
}

/** The short names win over `style`. */
const basicProps = ({ fontSize, fontWeight, fontFamily, letterSpacing, lineHeight, ...rest }: TextProps): BasicTextProps => {
  const style: TextStyle = { ...rest.style };
  if (fontFamily != null) style.fontFamily = fontFamily;
  if (fontSize != null) style.fontSize = px(fontSize);
  if (fontWeight != null) style.fontWeight = fontWeight;
  if (lineHeight != null) style.lineHeight = lineHeight;
  if (letterSpacing != null) style.letterSpacing = px(letterSpacing);
  return { ...rest, style, breakWords: true };
};

/** Plain text. Use `as` for meaning: "h1", "p", "strong", "em", "time", and so on. */
export const Text = (text: string | number, props: TextProps = {}): void => {
  emit(props.as ?? "span", { ...textProps(basicProps(props)), text: String(text) });
};

/**
 * One paragraph of mixed text:
 *   RichText(() => { Text("Contact "); Link({ href: "/contact" }, () => Text("us")); });
 */
export const RichText: ContainerWidget<TextProps> = (a: TextProps | Content, b?: Content): void => {
  const [p, content] = splitArgs(a, b);
  BasicRichText(basicProps(p), content!);
};
