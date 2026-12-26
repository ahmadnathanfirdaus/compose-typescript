const COMMENT = /\/\/\s*compose-ignore\s+([\w-]+(?:\s*,\s*[\w-]+)*)/;

/** `// compose-ignore <rule>: reason`, at the end of the line or alone on the line above. */
export const readSilenced = (code) => {
  if (!code.includes("compose-ignore")) return () => false;
  const lines = code.split("\n");
  const names = (line, isAlone) => {
    const text = lines[line] ?? "";
    return isAlone && !/^\s*\/\//.test(text) ? [] : (COMMENT.exec(text)?.[1].split(/\s*,\s*/) ?? []);
  };
  return (rule, start) => {
    const line = code.slice(0, start).split("\n").length - 1;
    return names(line).includes(rule) || names(line - 1, true).includes(rule);
  };
};
