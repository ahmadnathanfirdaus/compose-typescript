import type { LoggedError, Replacement } from "./error-log.ts";

export interface ErrorPlace {
  /** The whole path, for the editor. */
  file: string;
  line: number;
  column: number;
  /** "src/pages/index.ts:9:5" */
  name: string;
  code: { line: number; text: string }[];
  /** How many characters stand before the error in its line of `code`. */
  caret: number;
}
/** The answer of plugin/error-overlay.js. */
export interface ErrorDetails {
  title: string;
  name: string;
  message: string;
  cause: string | null;
  stack: string;
  help: string | null;
  handledBy: Replacement;
  during: string;
  place: ErrorPlace | null;
  /** The installed package that threw it. */
  package: string | null;
  /** Outermost first. */
  composables: string[];
}

const { BASE_URL } = import.meta.env;
const TIMEOUT_MS = 3000;

/** Good enough when the server does not answer. */
const withoutServer = ({ name, message, cause, stack, handledBy, during, composables }: LoggedError): ErrorDetails => ({
  title: "Error", name, message, cause, stack, handledBy, during, help: null, place: null, package: null, composables: [...composables].reverse(),
});

/** Asks the dev server where an error comes from. It has the source maps and the files. */
export const fetchDetails = async (entry: LoggedError): Promise<ErrorDetails> => {
  const { name, message, stack, isError, cause, during, composables, handledBy } = entry;
  const path = location.pathname.startsWith(BASE_URL) ? `/${location.pathname.slice(BASE_URL.length)}` : location.pathname;
  try {
    const response = await fetch(`${BASE_URL}__compose-typescript/error`, {
      method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(TIMEOUT_MS),
      body: JSON.stringify({ name, message, stack, isError, cause, during, composables, handledBy, page: path + location.search }),
    });
    return response.ok ? ((await response.json()) as ErrorDetails) : withoutServer(entry);
  } catch {
    return withoutServer(entry);
  }
};

export const openInEditor = ({ file, line, column }: ErrorPlace): void => {
  void fetch(`${BASE_URL}__open-in-editor?file=${encodeURIComponent(`${file}:${line}:${column}`)}`).catch(() => {});
};
