import { LaunchedEffect, LocalRouter, mutableStateOf, remember, type MutableState } from "compose-typescript";
import type { Query } from "./settings-tools.ts";

/** Browsers limit how often the address may change, and dragging a slider would do it dozens of times. */
const PAUSE_MS = 250;

/** Settings that follow the address, and write themselves into it, so a theme can be sent to somebody as a link. */
export const rememberSettings = <S>(readSettings: (query: Query) => S, queryOf: (settings: S) => string): MutableState<S> => {
  const router = LocalRouter.current;
  // Empty until the page runs in the browser, like the query of every exported page.
  const address = queryOf(readSettings((name) => router.query(name)));
  const settings = remember(() => mutableStateOf(readSettings((name) => router.query(name))));
  const own = queryOf(settings.value);

  // Somebody opened a link or went back.
  LaunchedEffect(address, () => {
    if (address !== queryOf(settings.value)) settings.value = readSettings((name) => router.query(name));
  });
  LaunchedEffect(own, async ({ signal }) => {
    await new Promise((done) => setTimeout(done, PAUSE_MS));
    if (signal.aborted || own === queryOf(readSettings((name) => router.query(name)))) return;
    router.navigate(`${location.pathname}${own}`, { replace: true });
  });
  return settings;
};
