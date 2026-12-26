import { childrenOf, isFunction, nameOfMember, rootOf, unwrap } from "./syntax.js";

const MAKES_STATE = /^(mutableStateOf|mutableState(List|Map|Set)Of|toMutableState(List|Map|Set))$/;
const KEEPS = new Set(["remember", "rememberSaveable", "retain"]);
/** Their value belongs to the place they are called at. What rememberLocale() gives is the same everywhere. */
const HOLDS = /^(remember\w*State|animate\w*AsState|updateTransition|produceState)$/;

const calleeName = (node) => (node?.type === "CallExpression" && unwrap(node.callee).type === "Identifier" ? unwrap(node.callee).name : null);
/** What `() => value` gives back, when it is that simple. */
const resultOf = (fn) => (isFunction(fn) && fn.body.type !== "BlockStatement" ? unwrap(fn.body) : null);

/** Which values are state, and which calls keep a value for one place on the page. */
export const createStateFacts = (file, composition) => {
  /** The call that made the state in this variable, such as mutableStateListOf(). Null when this is not certain. */
  const makerOf = (binding) => {
    if (binding?.kind !== "const") return null;
    const name = calleeName(binding.init);
    if (MAKES_STATE.test(name)) return name;
    if (!KEEPS.has(name)) return null;
    const made = calleeName(resultOf(unwrap(binding.init.arguments.at(-1))));
    return MAKES_STATE.test(made) ? made : null;
  };
  /** Made again every time, because nothing remembers it. */
  const isForgotten = (binding, owner) => MAKES_STATE.test(calleeName(binding.init)) && file.functionAround(binding.node) === owner;

  /** true for `names.value`, and for a list that tells when it changes. */
  const isChanging = (node, depth = 0) => {
    node = unwrap(node);
    if (!node || depth > 5 || isFunction(node)) return false;
    if (nameOfMember(node) === "value" && rootOf(node)) return true;
    // The names in a record rarely change, only what is behind them.
    if (node.type === "CallExpression" && rootOf(node)?.name === "Object") return false;
    if (node.type === "Identifier") {
      const binding = file.resolve(node);
      return Boolean(makerOf(binding)) || (binding?.kind === "const" && isChanging(binding.init, depth + 1));
    }
    return childrenOf(node).some((child) => isChanging(child, depth));
  };

  /** true when this call keeps something that would show up at another item after the list changed. */
  const holdsState = (call, scope) => {
    const name = calleeName(call);
    if (!composition.needsComposition(call)) return false;
    if (KEEPS.has(name)) return call.arguments.length === 1;
    return HOLDS.test(name) && !call.arguments.some((a) => file.usesNamesOf(a, scope));
  };

  return { makerOf, isForgotten, isChanging, holdsState };
};
