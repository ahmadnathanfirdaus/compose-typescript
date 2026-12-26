import type { Parameter } from "../catalog/catalog.ts";
import { declaredBy, isFunction, nameOfKey, type Node, type Source } from "./tree.ts";

/** The function that a composable of this file is, or undefined. */
export const functionNamed = ({ ast }: Source, name: string): Node | undefined => {
  for (const each of ast.body as Node[]) {
    const statement = /^Export(Named|Default)Declaration$/.test(each.type) ? each.declaration : each;
    if (!statement || !declaredBy(statement).includes(name)) continue;
    if (statement.type === "FunctionDeclaration") return statement;
    const init = statement.declarations?.find((d: Node) => d.id.name === name)?.init;
    return isFunction(init) ? init : undefined;
  }
  return undefined;
};

const nameOfType = (type: Node | undefined): string | null => (type?.type === "TSTypeReference" && type.typeName.type === "Identifier" ? type.typeName.name : null);

/** The properties of a type that is written in this file: name -> is it needed. Null when it comes from somewhere else. */
const propertiesOf = (source: Source, type: Node | undefined, depth = 0): Map<string, boolean> | null => {
  if (!type || depth > 4) return null;
  const members = (nodes: Node[]) => new Map(nodes.filter((m) => m.key).map((m) => [nameOfKey(m) ?? "", !m.optional]));
  if (type.type === "TSTypeLiteral") return members(type.members);
  if (type.type === "TSIntersectionType") {
    const parts = type.types.map((t: Node) => propertiesOf(source, t, depth + 1));
    return parts.some(Boolean) ? new Map(parts.flatMap((p: Map<string, boolean> | null) => [...(p ?? [])])) : null;
  }
  const name = nameOfType(type);
  // The two types that say "takes a modifier" in the framework.
  if (name === "WithModifier" || name === "WithTag") return new Map([["modifier", false]]);
  const found = (source.ast.body as Node[]).map((s) => (s.type === "ExportNamedDeclaration" ? s.declaration : s)).find((s) => s?.id?.name === name && name);
  if (found?.type === "TSTypeAliasDeclaration") return propertiesOf(source, found.typeAnnotation, depth + 1);
  if (found?.type !== "TSInterfaceDeclaration") return null;
  const inherited = (found.extends ?? []).flatMap((e: Node) => {
    const base = e.expression ?? e;
    return base.type === "Identifier" ? [...(propertiesOf(source, { type: "TSTypeReference", start: 0, end: 0, typeName: base }, depth + 1) ?? [])] : [];
  });
  return new Map([...inherited, ...members(found.body.body)]);
};

/** How a composable of this file is called, as far as the file itself says it. */
export const parametersOf = (source: Source, fn: Node): Parameter[] =>
  fn.params.map((param: Node): Parameter => {
    const pattern = param.type === "AssignmentPattern" ? param.left : param;
    const type: Node | undefined = pattern.typeAnnotation?.typeAnnotation;
    const optional = param.type === "AssignmentPattern" || pattern.optional ? { optional: true } : {};
    const isContent = nameOfType(type) === "Content" || (type?.type === "TSFunctionType" && !(type.params ?? type.parameters ?? []).length && /^(content|children)$/.test(pattern.name ?? ""));
    if (isContent) return { kind: "content", ...optional };
    const properties = propertiesOf(source, type);
    if (pattern.type !== "ObjectPattern" && !properties) return { kind: "value", text: pattern.name ?? "undefined", ...optional };
    const taken = pattern.type === "ObjectPattern" ? pattern.properties.map((p: Node) => (p.type === "Property" ? nameOfKey(p) : "")) : [];
    const required = [...(properties ?? [])].filter(([, isNeeded]) => isNeeded).map(([name]) => `${name}: ${name}`).join(", ");
    return {
      kind: "options", ...optional, ...(required && { required }),
      ...((taken.includes("modifier") || properties?.has("modifier")) && { modifier: true }),
    };
  });
