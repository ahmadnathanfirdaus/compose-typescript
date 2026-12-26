import { isFunction, nameOfMember, unwrap } from "../syntax.js";
import { wrapInKey } from "./wrap-in-key.js";

const REPEATS = new Set(["map", "forEach", "flatMap"]);
/** These give what is inside them an identity of its own. */
const GIVES_KEY = new Set(["key", "ReusableContent", "AnimatedContent", "Crossfade"]);

/**
 * Without key() the items of a list are told apart by their position. That only hurts when the list changes and
 * an item remembers something: after removing the first item, the second one gets what the first remembered.
 * So a constant list is fine, and so are items that only show what they are given.
 */
export const loopWithoutKey = {
  name: "loop-without-key",
  about: "Items of a changing list that remember something and have no key().",
  check: ({ ast, file, places, composition, state }) => {
    /** Is everything between the call and the loop part of composing, without a key? */
    const isPlain = (call, scope) => {
      for (const p of file.around(call)) {
        if (p === scope) return true;
        if (p.type === "CallExpression" && GIVES_KEY.has(unwrap(p.callee).name)) return false;
        if (isFunction(p) && places.placeOf(p).kind !== "now" && !composition.isContent(p)) return false;
      }
      return false;
    };
    /** The first call in here that remembers something, looking into the composables of this file as well. */
    const findState = (scope, seen = new Set()) => file.calls.find((call) => {
      if (!isPlain(call, scope)) return false;
      if (state.holdsState(call, scope)) return true;
      const callee = file.calleeOf(call);
      const own = callee && composition.needsComposition(call) ? file.functionOf(file.resolve(callee)) : null;
      if (!own || seen.has(own)) return false;
      return Boolean(findState(own, seen.add(own)));
    });

    const repeated = file.calls.filter((call) => REPEATS.has(nameOfMember(unwrap(call.callee))) && isFunction(unwrap(call.arguments[0])))
      .map((call) => ({ node: call, list: unwrap(call.callee).object, scope: unwrap(call.arguments[0]) }));
    return [...file.loops.map((node) => ({ node, list: node.right, scope: node })), ...repeated].flatMap(({ node, list, scope }) => {
      const kind = places.runsIn(node).kind;
      if ((kind !== "named" && kind !== "unknown") || !state.isChanging(list)) return [];
      const found = findState(scope);
      if (!found) return [];
      return [{
        node: found, message: `${file.calleeOf(found).name}() remembers something for an item of a list that changes, but the item has no key.`,
        help: "Wrap the item in key(item.id, () => { ... }), or what it remembers moves to another item when one is added or removed.",
        fixes: wrapInKey(scope, { ast, file, list, state }),
      }];
    });
  },
};
