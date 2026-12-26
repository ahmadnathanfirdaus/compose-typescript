import { BasicText, type BasicTextProps, type TextStyle } from "compose-typescript";

export interface TextProps extends Omit<BasicTextProps, "breakWords"> {
  /** CSS, such as "0.875rem". */
  fontSize?: string;
  fontWeight?: number;
  fontFamily?: string;
  lineHeight?: number;
}

/** Text on every site. The articles are the same on all of them, so they are drawn with the framework and not with a design system. */
export const Text = (text: string | number, { fontSize, fontWeight, fontFamily, lineHeight, ...rest }: TextProps = {}) => {
  const style: TextStyle = { ...rest.style, ...(fontSize && { fontSize }), ...(fontWeight && { fontWeight }), ...(fontFamily && { fontFamily }), ...(lineHeight && { lineHeight }) };
  BasicText(text, { ...rest, style, breakWords: true });
};
