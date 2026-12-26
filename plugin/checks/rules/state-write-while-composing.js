import { childrenOf, endOf, isFunction, nameOfMember, rootOf, startOf, unwrap } from "../syntax.js";

const KEEPS_RESULT = new Set(["=", "||=", "&&=", "??="]);
const CHANGES_LIST = new Set(["push", "unshift", "pop", "shift"]);
const BRANCHES = new Set(["IfStatement", "ConditionalExpression", "LogicalExpression", "SwitchStatement", "CatchClause", "WhileStatement", "DoWhileStatement"]);
const HELP = "Move it into an event handler or an effect. For a value that follows from other state, use a const or derivedStateOf().";

/**
 * count.value++ in the body of a composable reads and changes the same state, so the composable asks for another run
 * in every run. Writing a value that settles (`latest.value = p.value`) and writing behind an `if` are left alone.
 */
export const stateWriteWhileComposing = {
  name: "state-write-while-composing",
  about: "State that a composable changes every time it runs, which makes it run again without end.",
  check: ({ file, places, composition, state, code }) => {
    const textOf = (node) => code.slice(startOf(node), endOf(node));
    const isAlways = (node, owner) => {
      for (const p of file.around(node)) {
        if (p === owner) return !file.exits.some((exit) => file.functionAround(exit) === owner && startOf(exit) < startOf(node));
        if (BRANCHES.has(p.type)) return false;
      }
      return false;
    };
    const runsWhileComposing = (node) => {
      const owner = places.ownerOf(node);
      const kind = places.runsIn(node).kind;
      return isFunction(owner) && (kind === "named" || kind === "unknown") && composition.composes(owner) && isAlways(node, owner);
    };
    const isKept = (node) => {
      const root = rootOf(node);
      const binding = root && file.resolve(root);
      if (!binding) return false;
      if (state.makerOf(binding)) return !state.isForgotten(binding, places.ownerOf(node));
      return binding.kind === "const" && /^rememberViewModel$/.test(binding.init?.callee?.name ?? "");
    };
    const contains = (node, text) => !isFunction(node) && ((node.type === "MemberExpression" && textOf(node) === text) || childrenOf(node).some((c) => contains(c, text)));
    /** `a.value + 1` and `[...a.value, 1]` are new every time. `Math.max(a.value, 1)` settles. */
    const growsFromItself = (value, target) => {
      value = unwrap(value);
      return ["BinaryExpression", "ArrayExpression", "ObjectExpression", "TemplateLiteral"].includes(value.type)
        && !/^([=!]==?|[<>]=?|in|instanceof|%)$/.test(value.operator ?? "") && contains(value, textOf(target));
    };

    const written = file.writes.filter((node) => {
      const target = unwrap(node.type === "UpdateExpression" ? node.argument : node.left);
      if (nameOfMember(target) !== "value" || !isKept(target)) return false;
      if (node.type === "AssignmentExpression" && KEEPS_RESULT.has(node.operator) && !(node.operator === "=" && growsFromItself(node.right, target))) return false;
      return runsWhileComposing(node);
    });
    const changed = file.calls.filter((call) => {
      const callee = unwrap(call.callee);
      if (!CHANGES_LIST.has(nameOfMember(callee))) return false;
      const list = unwrap(callee.object);
      const binding = list.type === "Identifier" ? file.resolve(list) : null;
      return /List/.test(state.makerOf(binding) ?? "") && isKept(list) && runsWhileComposing(call);
    });
    return [...written, ...changed].map((node) => ({ node, message: `This changes ${rootOf(node.argument ?? node.left ?? node.callee).name} every time the composable runs, and the change makes it run again.`, help: HELP }));
  },
};
