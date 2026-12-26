import { Modifier, ModifierChain } from "./modifier.ts";

type Method = (m: ModifierChain, ...args: any[]) => ModifierChain;
/** As a type for all of them, Method would turn the default of a parameter, such as `corner = 12`, into any. */
type Methods = Record<string, ((m: ModifierChain) => ModifierChain) | Function>;
type Rest<F> = F extends (m: any, ...args: infer A) => ModifierChain ? A : never;

/** Every method gives this type back, those of Modifier too, because they return `this`. */
export type ExtendedModifier<M> = ModifierChain & { [K in keyof M]: (...args: Rest<M[K]>) => ExtendedModifier<M> };

/**
 * A Modifier with methods of your own, for looks that an app uses again and again:
 *
 *   export const Modifier = extendModifier({
 *     card: (m, corner = 12) => m.padding(16).borderRadius(corner).background(theme.colors.paper),
 *   });
 *   Modifier.fillMaxWidth().card(4).hover((m) => m.card(8))
 *
 * Start each one from `m`, which is the chain so far. With a parameter that has no default, write its type too:
 * `tinted: (m: ModifierChain, color: string) => m.background(color)`.
 *
 * `base` is another extended Modifier to add to. Packages are better off with functions, `Modifier.then(card(4))`, which are
 * left out of an app that does not use them.
 */
export const extendModifier = <M extends Methods, B = {}>(
  methods: M & { [K in keyof M]: K extends keyof ModifierChain | keyof B ? never : unknown }, base?: ExtendedModifier<B>,
): ExtendedModifier<B & M> => {
  const Parent = (base ?? Modifier).constructor as typeof ModifierChain;
  class OwnModifier extends Parent {}
  for (const [name, method] of Object.entries(methods as Record<string, Method>)) {
    if (name in Parent.prototype) throw new Error(`Modifier has a method ${name}() already. Give yours another name.`);
    Object.defineProperty(OwnModifier.prototype, name, {
      value(this: ModifierChain, ...args: unknown[]) { return method(this, ...args); },
    });
  }
  return new OwnModifier() as ExtendedModifier<B & M>;
};
