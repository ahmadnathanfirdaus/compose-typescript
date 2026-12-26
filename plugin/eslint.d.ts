/** Written out, so that nobody needs the types of ESLint who does not use it. */
interface ComposeRule {
  meta: {
    type: "problem";
    docs: { description: string; recommended: boolean; url: string };
    schema: [];
    messages: { found: string };
    hasSuggestions: true;
  };
  create(context: any): { Program(): void };
}
export type ComposeRuleName =
  | "composable-in-callback" | "composable-at-top-level" | "loop-without-key" | "state-write-while-composing" | "lowercase-composable" | "async-composable";

interface ComposePlugin {
  meta: { name: string; version: string; namespace: string };
  rules: Record<ComposeRuleName, ComposeRule>;
  configs: {
    /** All rules as errors, for .ts and .tsx. The parser for TypeScript comes from typescript-eslint. */
    recommended: { name: string; files: string[]; plugins: Record<string, any>; rules: Record<`compose-typescript/${ComposeRuleName}`, "error"> };
  };
}

/**
 * The hints of the Vite plugin as rules for ESLint:
 *
 *   import compose from "compose-typescript/eslint";
 *   export default defineConfig(tseslint.configs.base, compose.configs.recommended);
 */
declare const compose: ComposePlugin;
export default compose;
