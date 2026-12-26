import type { TagName } from "../../html/attributes.ts";
import { emit, type Content } from "../../runtime/composer.ts";
import { compositionLocalOf, CompositionLocalProvider } from "../../runtime/composition-local.ts";
import { remember } from "../../runtime/remember.ts";
import { currentRegistry } from "../css-registry.ts";
import { Modifier } from "../modifier.ts";
import { MODE_ATTRIBUTE } from "./modes.ts";
import { readValues, type AnyDefinition, type ThemeData } from "./theme-data.ts";
import { followersOf, writeToken, type TokenValue, type TokenValues } from "./token-value.ts";

export interface ScopeOptions {
  /** Shows this part in light or dark mode, whatever the page has. Leave it out to follow what is around it. */
  mode?: "light" | "dark";
  /**
   * The element that carries the values. It takes no room and draws nothing. The default "div" is not allowed everywhere:
   * use "span" inside a paragraph, "tbody" in a table, and "li" in a list.
   */
  as?: TagName;
}

/** What the scopes around this one have changed. */
const LocalChanges = compositionLocalOf<TokenValues>(() => new Map());

/** Only values that are made from others matter to the scopes inside, and those rarely change while a page is open. */
const linksOf = (own: TokenValues, before: TokenValues): string =>
  JSON.stringify([...own].map(([name, { css, uses }]) => [name, uses.length ? css : before.get(name)?.uses.length ? 1 : 0]));

/** Its own composable, so new values do not run the content again. */
const ScopeContent = (content: Content): void => content();

const names = (css: string): string[] => [...css.matchAll(/--[\w-]+/g)].map(([name]) => name);

export const AnyThemeScope = (data: ThemeData, { mode, as = "div", ...changes }: AnyDefinition & ScopeOptions, content: Content): void => {
  const registry = currentRegistry();
  registry.addTheme(data);
  const { tokens, page } = registry;
  const around = LocalChanges.current;
  const own = readValues(data.name, changes, data.tokens);
  const all = new Map<string, TokenValue>([...tokens, ...around, ...own]);
  const inside = remember(around, linksOf(own, new Map([...tokens, ...around])), () => new Map([...around, ...own]));

  const written = [...own.keys(), ...followersOf(own.keys(), all)];
  const touched = new Set(written);
  // Inherited color and font were worked out further up, with the values from there.
  const look = Object.fromEntries(Object.entries(page).filter(([property, css]) =>
    property !== "background" && (((property === "color" || property.startsWith("--")) && mode) || names(css).some((name) => touched.has(name)))));
  const m = Modifier.css({ display: "contents", ...look }).attrs({ "data-k-through": "", [MODE_ATTRIBUTE]: mode })
    .style(Object.fromEntries(written.map((name) => [name, writeToken(all.get(name)!)])));
  emit(as, m.toProps(), () => {
    CompositionLocalProvider([LocalChanges.provides(inside)], () => ScopeContent(content));
  });
};
