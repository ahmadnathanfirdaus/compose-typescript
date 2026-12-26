/**
 * Pieces of code in a text leave out their imports when these are clear. This adds them. A piece that shows imports has to show all
 * of them, because people copy it.
 */
export const withImports = (code: string, entryOf: ReadonlyMap<string, string>): string => {
  if (/^import /m.test(code)) return code;
  const plain = code.replace(/\/\/[^\n]*/g, "").replace(/"(?:\\.|[^"\\\n])*"/g, '""');
  const used = new Set(plain.match(/(?<![.\w])[A-Za-z]\w*/g) ?? []);
  const isOwn = (name: string) => new RegExp(`\\b(?:const|let|class|interface|type|function)\\s+${name}\\b|[({,]\\s*${name}\\s*(?::|\\)|,)|\\{ ${name} \\}`).test(plain);
  const imports = [...used].filter((name) => entryOf.has(name) && !isOwn(name)).map((name) => `import { ${name} } from "${entryOf.get(name)}";`);
  return `${imports.join("\n")}\n${code}\nexport {};\n`;
};
