/** What Node and the web version of VS Code both have. Anything else would break one of them. */
declare const console: { error: (...values: unknown[]) => void };
declare const setTimeout: (run: () => void, delay: number) => { readonly timer: unique symbol };
declare const clearTimeout: (timer: ReturnType<typeof setTimeout> | undefined) => void;
declare class TextDecoder {
  decode(bytes: Uint8Array): string;
}
