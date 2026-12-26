import { isComposableName } from "../transform-composables.js";
import { isFramework } from "./sources.js";
import { isFunction, nameOfKey, nameOfMember, unwrap } from "./syntax.js";

/** These run the function right away, so its content belongs to the function around it. */
const RUNS_NOW = new Set(["map", "forEach", "flatMap", "filter", "some", "every", "find", "findIndex", "reduce", "reduceRight", "findLast", "sort", "toSorted"]);
const EFFECTS = new Set(["LaunchedEffect", "DisposableEffect", "SideEffect", "OnVisible"]);
const TIMERS = new Set(["setTimeout", "setInterval", "setImmediate", "requestAnimationFrame", "requestIdleCallback", "queueMicrotask"]);
const PROMISE = new Set(["then", "catch", "finally"]);

export const isEventName = (name) => /^on[A-Z]/.test(name ?? "");
/** Some components call the parts they show for a state like this: `onEmpty: () => Text("Nothing here")`. */
const isMaybeSlot = (name) => /^on(Loading|Empty|Error|Success|Failure|Idle)$/.test(name);

/**
 * When a function runs. The answer is `{ kind, name }`:
 *   "now"     together with the code around it, such as the function given to forEach() or key()
 *   "later"   after composing, in an event handler, an effect, a timer; `name` says which
 *   "async"   as "later", because the function itself is async
 *   "named"   whenever somebody calls it by its name
 *   "unknown" anything else: content, slots, functions of other libraries
 */
export const createPlaces = (file) => {
  const cache = new Map();

  const placeAsArgument = (fn, call, node) => {
    const callee = unwrap(call.callee);
    const isLast = call.arguments.at(-1) === node;
    if (callee === fn) return { kind: "now" };
    if (callee.type === "Identifier") {
      const { name } = callee;
      if (EFFECTS.has(name) && isLast) return { kind: "later", name };
      if (TIMERS.has(name) && call.arguments[0] === node && !file.resolve(callee)) return { kind: "later", name: `${name}()` };
      if (name === "key" && isLast && file.resolve(callee)?.kind === "import") return { kind: "now" };
      return { kind: "unknown" };
    }
    const method = nameOfMember(callee);
    if (RUNS_NOW.has(method) && call.arguments[0] === node) return { kind: "now" };
    if (PROMISE.has(method)) return { kind: "later", name: `${method}()`, isValueUsed: true };
    if (method === "launch") return { kind: "later", name: "launch()" };
    if ((method === "addEventListener" && call.arguments[1] === node) || isEventName(method)) return { kind: "later", name: method };
    if (TIMERS.has(method) && /^(window|globalThis|self)$/.test(unwrap(callee.object).name)) return { kind: "later", name: `${method}()` };
    return { kind: "unknown" };
  };

  const isFrameworkCall = (node) => {
    const callee = node?.type === "CallExpression" && file.calleeOf(node);
    const binding = callee && file.resolve(callee);
    return binding?.kind === "import" && isFramework(binding.source);
  };
  const placeOfValue = (fn) => {
    const { parent, node } = file.placeOf(fn);
    if (parent.type === "CallExpression") return placeAsArgument(fn, parent, node);
    if (parent.type !== "Property") return { kind: "unknown" };
    const name = nameOfKey(parent);
    const { parent: owner } = file.placeOf(file.parentOf(parent));
    if (isEventName(name)) return isMaybeSlot(name) && !isFrameworkCall(owner) ? { kind: "unknown" } : { kind: "later", name };
    if (owner?.type === "Property" && nameOfKey(owner) === "on" && file.parentOf(parent).type === "ObjectExpression") return { kind: "later", name: `on.${name}` };
    return { kind: "unknown" };
  };

  /** A function with a name runs later when it is handed to an event, or called from something that runs later. */
  const placeOfNamed = (binding) => {
    const { name } = binding.id;
    if (isEventName(name) && !isMaybeSlot(name)) return { kind: "later", name };
    // The call is the mistake then, and not what the composable does.
    if (isComposableName(name)) return { kind: "named" };
    for (const use of binding.uses) {
      const { parent } = file.placeOf(use);
      const isCall = parent.type === "CallExpression" && unwrap(parent.callee) === use;
      const place = isCall ? runsIn(parent) : placeOfValue(use);
      if (place.kind === "later" || place.kind === "async") return { kind: "later", name: place.name, through: name };
    }
    return { kind: "named" };
  };

  const placeOf = (fn) => {
    if (cache.has(fn)) return cache.get(fn);
    cache.set(fn, { kind: "unknown" }); // for functions that call each other
    const binding = file.bindingOf(fn);
    let place = binding ? placeOfNamed(binding) : placeOfValue(fn);
    if (place.kind !== "later" && (fn.async || fn.generator)) place = { kind: fn.async ? "async" : "unknown" };
    cache.set(fn, place);
    return place;
  };

  /** The function that decides when this code runs, or null at the top level of the module. */
  const ownerOf = (node) => {
    for (const p of file.around(node)) {
      if (p.type === "PropertyDefinition" && !p.static && p.value) return p;
      if (isFunction(p) && placeOf(p).kind !== "now") return p;
    }
    return null;
  };
  const runsIn = (node) => {
    const owner = ownerOf(node);
    return owner === null ? { kind: "module" } : isFunction(owner) ? placeOf(owner) : { kind: "unknown" };
  };

  return { placeOf, ownerOf, runsIn };
};
