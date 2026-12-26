import type { Content } from "../../runtime/composer.ts";
import { CompositionLocalProvider, compositionLocalOf } from "../../runtime/composition-local.ts";
import { Modifier, type ModifierChain, type Sides, type Size } from "../../style/modifier.ts";
import type { TextStyle } from "../../style/text-style.ts";
import { textCss } from "../text/text-css.ts";

/** What people can change about every component of a design system, with the same names everywhere. */
export interface Look<Color extends string = never, Part extends string = never> {
  /** Corners, such as 4 or a value of the theme. */
  shape?: Size;
  /** Font, size, and weight. */
  textStyle?: TextStyle;
  /** Space around the content. */
  contentPadding?: Size | Sides;
  /** Only what should differ. States such as hovered or pressed follow from these. */
  colors?: { readonly [K in Color]?: string };
  /** For elements inside of the component. `modifier` belongs to the outermost one. */
  parts?: { readonly [K in Part]?: ModifierChain };
}
type AnyLook = Look<string, string>;

const mergeParts = (a: AnyLook["parts"], b: AnyLook["parts"]): AnyLook["parts"] => {
  if (!a || !b) return a ?? b;
  const names = Object.keys(b);
  return { ...a, ...Object.fromEntries(names.map((name) => [name, a[name] && b[name] ? a[name].overrideWith(b[name]) : (b[name] ?? a[name])])) };
};
const given = (look: AnyLook): AnyLook => Object.fromEntries(Object.entries(look).filter(([, value]) => value !== undefined));
/** What `b` says wins, piece by piece: one color can change while the others stay. */
const merge = (a: AnyLook, b: AnyLook): AnyLook => ({
  ...a, ...given(b), textStyle: a.textStyle && b.textStyle ? { ...a.textStyle, ...b.textStyle } : (b.textStyle ?? a.textStyle),
  colors: a.colors && b.colors ? { ...a.colors, ...b.colors } : (b.colors ?? a.colors),
  parts: mergeParts(a.parts, b.parts),
});

/**
 * The looks of one design system. `L` has a Look for every kind of component, and can have more of its options, such as `variant`: what
 * a theme says about those counts where a component is not given them.
 */
export interface Looks<L extends object> {
  /**
   * The look of a component: what the theme of the app says, then what provideLooks() says around it, and on top what it was given
   * itself. Call it first, while composing.
   *
   *   const p = { ...props, ...lookFor("button", props) };
   */
  lookFor: <N extends keyof L>(name: N, own: L[N]) => L[N];
  /** One look for a kind of component, for everything inside. For `components` of a theme that goes around a part of a page. */
  provideLooks: (looks: Partial<L> | undefined, content: Content) => void;
  /** The same for a whole app: keeps the looks with a theme from copyTheme(), and returns that theme. */
  keepLooks: <T extends object>(theme: T, looks: Partial<L> | undefined) => T;
}

/**
 * Lets people change every component of a design system in the same way: with `colors`, `parts`, `shape`, `textStyle`, and
 * `contentPadding`, on the component or in its theme. Each design system calls this once, so two of them on one page know nothing of
 * each other, also where their components have the same name. `useTheme` is the one that defineTheme() returns.
 *
 *   export interface ShopLooks { button: Look<"container" | "content", "icon"> }
 *   export const { lookFor, provideLooks, keepLooks } = defineLooks<ShopLooks>(useTheme);
 */
export const defineLooks = <L extends object>(useTheme: () => object): Looks<L> => {
  const LocalLooks = compositionLocalOf<Partial<L>>(() => ({}));
  const byTheme = new WeakMap<object, Partial<L>>();
  return {
    lookFor: (name, own) => {
      const given = [byTheme.get(useTheme())?.[name], LocalLooks.current[name]].filter((look) => look !== undefined) as AnyLook[];
      return given.length ? ([...given, own as AnyLook].reduce(merge) as typeof own) : own;
    },
    provideLooks: (looks, content) => {
      if (!looks) return content();
      const before = LocalLooks.current;
      const names = Object.keys(looks) as (keyof L)[];
      const next = { ...before, ...Object.fromEntries(names.map((name) => [name, before[name] ? merge(before[name] as AnyLook, looks[name] as AnyLook) : looks[name]])) };
      CompositionLocalProvider([LocalLooks.provides(next)], content);
    },
    keepLooks: (theme, looks) => {
      if (looks) byTheme.set(theme, looks);
      return theme;
    },
  };
};

/** `shape`, `textStyle`, and `contentPadding`, for the element that has them. Colors go where the component uses them. */
export const lookModifier = ({ shape, textStyle, contentPadding }: AnyLook): ModifierChain => {
  let m = Modifier;
  if (shape !== undefined) m = m.borderRadius(shape);
  if (contentPadding !== undefined) m = m.padding(contentPadding);
  return textStyle ? m.css(textCss({ style: textStyle })) : m;
};
