import type { AsyncRule } from "./form-rules.ts";

/**
 * What schema libraries such as Zod, Valibot, and ArkType have in common, so a form takes any of them without knowing one.
 * Copied from the specification, as it asks for: https://standardschema.dev
 */
export interface StandardSchema<Input = unknown, Output = Input> {
  readonly "~standard": {
    readonly version: 1;
    readonly vendor: string;
    readonly validate: (value: unknown) => SchemaResult<Output> | Promise<SchemaResult<Output>>;
    readonly types?: { readonly input: Input; readonly output: Output } | undefined;
  };
}
export type SchemaResult<Output> = { readonly value: Output; readonly issues?: undefined } | { readonly issues: readonly SchemaIssue[] };
export interface SchemaIssue {
  readonly message: string;
  readonly path?: readonly (PropertyKey | { readonly key: PropertyKey })[] | undefined;
}

/** The first message for every path. What belongs to no field has the path "". */
export const messagesOf = (result: SchemaResult<unknown>): Record<string, string> => {
  const messages: Record<string, string> = {};
  for (const { message, path = [] } of result.issues ?? []) {
    messages[path.map((part) => String(typeof part === "object" ? part.key : part)).join(".")] ??= message;
  }
  return messages;
};

const DELAY = 400;

/** Asks a schema right away when it can answer, and like an async rule when it cannot. */
export class SchemaCheck {
  /** Asked once for the same values. */
  private asked: { schema: unknown; values: unknown; messages: Record<string, string> } | null = null;
  /** It gave a promise. */
  isSlow = false;

  messages(schema: StandardSchema | undefined, values: unknown): Record<string, string> {
    if (!schema || this.isSlow) return {};
    if (this.asked?.schema !== schema || this.asked.values !== values) {
      const result = schema["~standard"].validate(values);
      if (result instanceof Promise) {
        this.isSlow = true;
        result.catch(() => {});
        return {};
      }
      this.asked = { schema, values, messages: messagesOf(result) };
    }
    return this.asked.messages;
  }

  asRule(schema: StandardSchema, onMessages: (messages: Record<string, string>) => void): AsyncRule {
    return {
      delay: DELAY,
      check: async (values, { signal }) => {
        const result = await schema["~standard"].validate(values);
        if (!signal.aborted) onMessages(messagesOf(result));
        return null;
      },
    };
  }
}
