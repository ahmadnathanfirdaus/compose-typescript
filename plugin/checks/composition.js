import { isComposableName, isValueReturning } from "../transform-composables.js";
import { isFramework, isOwn } from "./sources.js";
import { isFunction, nameOfMember, unwrap } from "./syntax.js";

/** Capitalized in the framework, but they return something and emit nothing. */
const MAKES_VALUE = /(Easing|Transformation|Converter|Shape|Brush|Color|Style)$/;
/** Lowercase names that read the composition without following the rules for names. */
const READS = /^((plural)?[sS]tringResource|stringArrayResource)$/;

/**
 * Which calls need a composition around them. Names are only a hint, because `Money(12)` may be anything.
 * So a call counts when the framework or this file says what it does, or when nobody uses its result.
 */
export const createComposition = (file, places) => {
  const emitting = new Map();

  /** true when the result of the call goes nowhere. An arrow function may hand it on, see isDropped(). */
  const isStatement = (call) => {
    const { parent, node } = file.placeOf(call);
    if (parent.type === "SequenceExpression") return parent.expressions.at(-1) !== node;
    return parent.type === "ExpressionStatement" || (parent.type === "UnaryExpression" && parent.operator === "void");
  };
  const isArrowResult = (call) => {
    const { parent, node } = file.placeOf(call);
    return parent.type === "ArrowFunctionExpression" && parent.body === node;
  };
  const isDropped = (call) => {
    if (isStatement(call)) return true;
    if (!isArrowResult(call)) return false;
    const place = places.placeOf(file.functionAround(call));
    return place.kind === "later" && !place.isValueUsed && !place.through;
  };

  let callsByOwner = null;
  /** The calls that run when this function runs, and not in one inside it. */
  const callsOf = (fn) => {
    if (!callsByOwner) {
      callsByOwner = new Map();
      for (const call of file.calls) {
        const owner = places.ownerOf(call);
        if (!callsByOwner.has(owner)) callsByOwner.set(owner, []);
        callsByOwner.get(owner).push(call);
      }
    }
    return callsByOwner.get(fn) ?? [];
  };

  /** true when this function, and not one inside it, emits or remembers something. */
  const composes = (fn) => {
    if (emitting.has(fn)) return emitting.get(fn);
    emitting.set(fn, false); // for functions that call each other
    const found = callsOf(fn).some(needsComposition);
    emitting.set(fn, found);
    return found;
  };

  const needsComposition = (call) => {
    const callee = file.calleeOf(call);
    if (!callee) return false;
    const { name } = callee;
    const binding = file.resolve(callee);
    if (!binding) return false;
    if (READS.test(name)) return binding.kind === "import" || binding.kind === "part";
    if (!isComposableName(name)) return false;
    const own = file.functionOf(binding);
    if (own) return composes(own);
    if (binding.kind !== "import") return unwrap(binding.init)?.callee?.name === "lazyComposable";
    if (isFramework(binding.source)) return isValueReturning(name) || isStatement(call) || (isArrowResult(call) && !MAKES_VALUE.test(name));
    if (!isOwn(binding.source)) return false;
    return isValueReturning(name) ? !isDropped(call) : isDropped(call);
  };

  /** `LocalRouter.current` looks for a provider above the composable that reads it. */
  const isLocalRead = (member) => {
    if (nameOfMember(member) !== "current") return false;
    const object = unwrap(member.object);
    if (object.type !== "Identifier" || !/^Local[A-Z]/.test(object.name)) return false;
    const binding = file.resolve(object);
    if (binding?.kind === "import") return isFramework(binding.source) || isOwn(binding.source);
    return /^(static)?[cC]ompositionLocalOf$/.test(binding?.init?.callee?.name ?? "");
  };

  return {
    needsComposition, composes, callsOf,
    /** Every place that needs a composition, as `{ node, name, isValue }`. */
    all: () => [
      ...file.calls.filter(needsComposition).map((node) => {
        const { name } = file.calleeOf(node);
        return { node, name: `${name}()`, isValue: isValueReturning(name) || READS.test(name) };
      }),
      ...file.members.filter(isLocalRead).map((node) => ({ node, name: `${unwrap(node.object).name}.current`, isValue: true })),
    ],
    /** Content given straight to a composable: `Column(() => { ... })`. */
    isContent: (fn) => {
      const { parent } = file.placeOf(fn);
      return isFunction(fn) && parent.type === "CallExpression" && needsComposition(parent) && places.placeOf(fn).kind !== "later";
    },
  };
};
