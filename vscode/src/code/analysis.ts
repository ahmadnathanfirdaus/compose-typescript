import { findComposableCalls, isComposableName } from "./compiler.ts";
import { isFunction, walk, type Node, type Source } from "./tree.ts";

/** A composable in the text, to give it its color. */
export interface Spot {
  start: number;
  length: number;
  /** The name after `const`, and not a call. */
  isDeclaration: boolean;
}

/** Every composable that the compiler sees, also calls inside of calls. */
export const findSpots = (source: Source): Spot[] => {
  const spot = ({ name, start }: Node, isDeclaration: boolean): Spot => ({ start, length: name.length, isDeclaration });
  const declared: Spot[] = [];
  walk(source.ast, (node) => {
    if (node.type === "VariableDeclarator" && node.id.type === "Identifier" && isFunction(node.init) && isComposableName(node.id.name)) declared.push(spot(node.id, true));
    if (node.type === "FunctionDeclaration" && node.id && isComposableName(node.id.name)) declared.push(spot(node.id, true));
  });
  return [...findComposableCalls(source.ast).map(({ callee }) => spot(callee as Node, false)), ...declared].sort((a, b) => a.start - b.start);
};

const SKIPPED = String.raw`\/\/.*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'`;
const WORDS = new RegExp(String.raw`${SKIPPED}|(?<![\w$.]|new\s+|function\s+)([A-Za-z]\w*)(?=\()`, "g");

/** The same while the syntax is wrong, which it is for a moment with every key that is pressed. Goes by the text alone. */
export const guessSpots = (code: string): Spot[] =>
  [...code.matchAll(WORDS)].filter(([, name]) => name && isComposableName(name)).map(({ index, 1: name }) => ({ start: index, length: name.length, isDeclaration: false }));
