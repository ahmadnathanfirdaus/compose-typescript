import { CompositionLocalProvider, Modifier, compositionLocalOf, type Content, type ModifierChain, type Size, type TextStyle, type Sides } from "../../framework.ts";
import { textCss } from "../../building-blocks/index.ts";
import { useUiTheme } from "../theme/theme.ts";

/** What people can change about every component of Compose UI, with the same names everywhere. */
export interface Look<Color extends string = never, Part extends string = never> {
  /** Corners, such as Shapes.none or 4. */
  shape?: Size;
  textStyle?: TextStyle;
  contentPadding?: Size | Sides;
  /** Only what should differ. States such as hovered or pressed follow from these. */
  colors?: { readonly [K in Color]?: string };
  /** For elements inside of the component. `modifier` belongs to the outermost one. */
  parts?: { readonly [K in Part]?: ModifierChain };
}

/**
 * One look for a kind of component. Every component adds its own name next to its options:
 *
 *   declare module "../look/customize.ts" { interface ComponentLooks { button: ButtonLook } }
 */
export interface ComponentLooks {}
export type ComponentName = keyof ComponentLooks;

const LocalLooks = compositionLocalOf<Partial<ComponentLooks>>(() => ({}));

type AnyLook = Look<string, string>;
const mergeParts = (a: AnyLook["parts"], b: AnyLook["parts"]): AnyLook["parts"] => {
  if (!a || !b) return a ?? b;
  const names = Object.keys(b);
  return { ...a, ...Object.fromEntries(names.map((name) => [name, a[name] && b[name] ? a[name].overrideWith(b[name]) : (b[name] ?? a[name])])) };
};
/** What `b` says wins, piece by piece: one color can change while the others stay. */
const merge = (a: AnyLook, b: AnyLook): AnyLook => ({
  shape: b.shape ?? a.shape, textStyle: a.textStyle && b.textStyle ? { ...a.textStyle, ...b.textStyle } : (b.textStyle ?? a.textStyle),
  contentPadding: b.contentPadding ?? a.contentPadding, colors: a.colors && b.colors ? { ...a.colors, ...b.colors } : (b.colors ?? a.colors),
  parts: mergeParts(a.parts, b.parts),
});

/** What composeUiTheme({ components }) said, by the theme it made. */
const appLooks = new WeakMap<object, Partial<ComponentLooks>>();
export const rememberLooks = (theme: object, looks: Partial<ComponentLooks>): void => void appLooks.set(theme, looks);

/**
 * The look of a component: what the theme of the app says, then what ComposeUiTheme({ components }) says around it, and on top what
 * it was given itself. Call it first, while composing.
 */
export const lookFor = <N extends ComponentName>(name: N, own: ComponentLooks[N]): ComponentLooks[N] => {
  const [everywhere, around] = [appLooks.get(useUiTheme())?.[name], LocalLooks.current[name]];
  const given = [everywhere, around].filter((look) => look !== undefined) as AnyLook[];
  return given.length ? ([...given, own as AnyLook].reduce(merge) as ComponentLooks[N]) : own;
};

/** Used by ComposeUiTheme. */
export const provideLooks = (looks: Partial<ComponentLooks>, content: Content): void => {
  const before = LocalLooks.current;
  const names = Object.keys(looks) as ComponentName[];
  const next = { ...before, ...Object.fromEntries(names.map((name) => [name, before[name] ? merge(before[name] as AnyLook, looks[name] as AnyLook) : looks[name]])) };
  CompositionLocalProvider([LocalLooks.provides(next)], content);
};

/**
 * For keys, whose side and text follow from their color: a background in the modifier is such a color too. Without a background
 * there is no side either.
 */
export const withModifierColor = <P extends AnyLook & { modifier?: ModifierChain }>(p: P): P => {
  const color = p.modifier?.declared("background-color") ?? p.modifier?.declared("background");
  if (!color || p.colors?.container || /gradient\(|url\(/.test(color)) return p;
  if (/^(none|transparent)$/.test(color)) return { ...p, colors: { edge: "transparent", ...p.colors } };
  return { ...p, colors: { ...p.colors, container: color } };
};

/** `shape`, `textStyle`, and `contentPadding`, for the element that has them. Colors go where the component uses them. */
export const lookModifier = ({ shape, textStyle, contentPadding }: AnyLook): ModifierChain => {
  let m = Modifier;
  if (shape !== undefined) m = m.borderRadius(shape);
  if (contentPadding !== undefined) m = m.padding(contentPadding);
  return textStyle ? m.css(textCss({ style: textStyle })) : m;
};
