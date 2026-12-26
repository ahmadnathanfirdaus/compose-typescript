import { readFileSync } from "node:fs";
import { join } from "node:path";
import { checkComposables, RULES } from "./checks/index.js";

const NAME = "compose-typescript";
const { version } = JSON.parse(readFileSync(join(import.meta.dirname, "../package.json"), "utf8"));

/** Tree of a file -> what was found in it. All rules look at the file together, so it is read once. */
const checked = new WeakMap();
const checkOnce = ({ ast, text }) => {
  if (!checked.has(ast)) checked.set(ast, checkComposables(ast, text));
  return checked.get(ast);
};

/** The rules and their texts are those of the Vite plugin, in checks/. This only says them in the way of ESLint. */
const toEslint = ({ name, about }) => ({
  meta: {
    type: "problem",
    docs: { description: about, recommended: true, url: `https://ahmadnathanfirdaus.github.io/compose-typescript/docs/eslint#${name}` },
    schema: [],
    messages: { found: "{{message}} {{help}}" },
    hasSuggestions: true,
  },
  create: (context) => ({
    Program() {
      const { sourceCode } = context;
      for (const { rule, name: { start, end }, message, help, fixes } of checkOnce(sourceCode)) {
        if (rule !== name) continue;
        context.report({
          loc: { start: sourceCode.getLocFromIndex(start), end: sourceCode.getLocFromIndex(end) },
          messageId: "found",
          data: { message, help },
          suggest: fixes.map(({ title, edits }) => ({
            desc: title,
            fix: (fixer) => edits.map((edit) => fixer.replaceTextRange([edit.start, edit.end], edit.text)),
          })),
        });
      }
    },
  }),
});

const plugin = {
  meta: { name: NAME, version, namespace: NAME },
  rules: Object.fromEntries(RULES.map((rule) => [rule.name, toEslint(rule)])),
  configs: {},
};
/** The same files that the Vite plugin looks at. */
plugin.configs.recommended = {
  name: `${NAME}/recommended`,
  files: ["**/*.ts", "**/*.tsx"],
  plugins: { [NAME]: plugin },
  rules: Object.fromEntries(RULES.map(({ name }) => [`${NAME}/${name}`, "error"])),
};

export default plugin;
