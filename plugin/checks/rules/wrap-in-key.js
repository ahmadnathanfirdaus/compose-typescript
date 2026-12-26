import { addImport } from "../add-import.js";
import { endOf, nameOfMember, someInside, startOf, unwrap } from "../syntax.js";

const PLAIN = new Set(["TSStringKeyword", "TSNumberKeyword"]);
const SAME_ITEMS = new Set(["filter", "slice", "toReversed", "toSorted"]);
/** They would leave the function given to key(), and no longer the loop. */
const LEAVES = new Set(["BreakStatement", "ContinueStatement", "ReturnStatement", "AwaitExpression", "YieldExpression"]);

/** The list a method starts from, when the items stay the same: `names` in `names.value.filter(Boolean)`. */
const sourceOf = (list) => {
  list = unwrap(list);
  while (list.type === "CallExpression" && SAME_ITEMS.has(nameOfMember(unwrap(list.callee)))) list = unwrap(unwrap(list.callee).object);
  return nameOfMember(list) === "value" ? unwrap(list.object) : list;
};

/** The state holds texts or numbers, which are their own key: mutableStateListOf<string>(), or mutableStateOf(["a", "b"]). */
const holdsPlain = (list, { file, state }) => {
  const source = sourceOf(list);
  const binding = source.type === "Identifier" ? file.resolve(source) : null;
  if (!state.makerOf(binding)) return false;
  const call = unwrap(binding.init);
  const { typeArguments, arguments: given } = /^mutable/.test(unwrap(call.callee).name) ? call : unwrap(unwrap(call.arguments.at(-1)).body);
  const type = typeArguments?.params[0];
  if (type) return PLAIN.has((type.elementType ?? type).type);
  const items = given[0]?.type === "ArrayExpression" ? given[0].elements : given;
  return items.length > 0 && items.every((item) => item?.type === "Literal");
};

const keyFor = (item, list, context) => {
  if (item?.type === "Identifier") return holdsPlain(list, context) ? item.name : `${item.name}.id`;
  const id = item?.type === "ObjectPattern" && item.properties.find((p) => p.type === "Property" && !p.computed && p.key.name === "id" && p.value.type === "Identifier");
  return id ? id.value.name : null;
};

/** `for (const post of posts) Post(post)` becomes `for (const post of posts) key(post.id, () => Post(post))`. */
export const wrapInKey = (scope, { ast, file, list, state }) => {
  const isLoop = scope.type === "ForOfStatement";
  const item = isLoop ? scope.left.declarations?.[0].id : scope.params[0];
  const id = keyFor(item, list, { file, state });
  const imported = addImport("key", { ast, file });
  if (!id || !imported || scope.async || scope.await || scope.type === "FunctionExpression") return [];

  let body = scope.body;
  if (isLoop && someInside(body, (node) => LEAVES.has(node.type))) return [];
  let end = ")";
  if (body.type === "BlockStatement") end = isLoop ? ");" : ")";
  else {
    body = unwrap(body.type === "ExpressionStatement" ? body.expression : body);
    if (body.type !== "CallExpression") return [];
  }
  return [{
    title: `Wrap the item in key(${id}, ...)`,
    edits: [...imported, { start: startOf(body), end: startOf(body), text: `key(${id}, () => ` }, { start: endOf(body), end: endOf(body), text: end }],
  }];
};
