import type { AttributesOf, EventsOf, TagName } from "../html/attributes.ts";
import type { ElementRef, HostProps } from "../host/types.ts";
import { emit, type Content } from "../runtime/composer.ts";
import { Modifier, type ModifierChain } from "../style/modifier.ts";

export interface WithModifier {
  /** Look, size, and place, such as `Modifier.padding(16)`. */
  modifier?: ModifierChain;
}
/** Semantic tag, e.g. as: "main". The default depends on the widget. */
export interface WithTag extends WithModifier {
  /** The HTML tag, such as "main". The default depends on the component. */
  as?: TagName;
}

export interface ElementProps<T extends TagName> extends WithModifier {
  attrs?: AttributesOf<T>;
  on?: EventsOf<T>;
  /** Text content. For mixed text, pass content with Text() and other elements. */
  text?: string;
  value?: string;
  checked?: boolean;
  ref?: ElementRef<any>;
}

/** Any HTML or SVG element, with attributes and events checked by TypeScript. */
export const Element = <T extends TagName>(tag: T, props: ElementProps<T> = {}, content?: Content): void => {
  const { modifier = Modifier, attrs, on, ...rest } = props;
  const m = modifier.toProps();
  emit(tag, {
    ...m,
    ...rest,
    attrs: { ...m.attrs, ...(attrs as HostProps["attrs"]) },
    on: { ...m.on, ...(on as HostProps["on"]) },
  }, content);
};

/** For widgets that support both Widget({ ... }, () => {}) and Widget(() => {}). */
export interface ContainerWidget<P> {
  (props: P, content: Content): void;
  (content: Content): void;
}
export const splitArgs = <P>(a: P | Content, b?: Content): [P, Content | undefined] =>
  typeof a === "function" ? [{} as P, a as Content] : [a, b];
