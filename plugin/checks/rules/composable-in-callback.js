import { isComposableName } from "../../transform-composables.js";
import { readBefore } from "./read-before.js";

const HELP = "Change a state there instead, and show the composable while composing: if (isOpen.value) Dialog(...).";
const HELP_VALUE = "Read it while composing, into a const above, and use that const there.";
const HELP_EFFECT = "An effect belongs in the body of a composable. Here, do the work right away, or start it with launch() of rememberCoroutineScope().";
const EFFECTS = /^(LaunchedEffect|DisposableEffect|SideEffect)\(\)$/;

const whenOf = ({ kind, name, through }) => {
  if (kind === "async") return "in an async function, which goes on after composing has ended";
  return `in ${name}${through ? `, through ${through}()` : ""}, which runs after composing has ended`;
};

/** onClick: () => Dialog(...) builds nothing. It fails, but only when somebody clicks. */
export const composableInCallback = {
  name: "composable-in-callback",
  about: "Composables in event handlers, effects, timers, and async functions, where nothing is composing.",
  check: ({ file, places, composition, code }) => {
    const seen = new Set();
    const reports = [];
    for (const { node, name, isValue } of composition.all()) {
      const owner = places.ownerOf(node);
      const place = places.runsIn(node);
      if ((place.kind !== "later" && place.kind !== "async") || seen.has(owner)) continue;
      const ownName = file.bindingOf(owner)?.id.name;
      // An async composable is one mistake, and not one per line in it.
      if (place.kind === "async" && ((ownName && isComposableName(ownName)) || composition.isContent(owner))) continue;
      seen.add(owner); // one report per callback says it all
      reports.push({ node, message: `${name} is called ${whenOf(place)}.`, help: EFFECTS.test(name) ? HELP_EFFECT : isValue ? HELP_VALUE : HELP, fixes: readBefore(node, { file, places, composition, code }) });
    }
    return reports;
  },
};
