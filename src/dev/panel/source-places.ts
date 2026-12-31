/** Asks the dev server where things are in the source. See plugin/dev-panel.js. */
import type { ErrorPlace } from "../error-details.ts";

export type Place = Pick<ErrorPlace, "file" | "line" | "column" | "name">;
/** `text`: the whole line. */
export type StackPlace = Place & { text: string };
export interface CallPlace {
  place: Place | null;
  /** What the result is called: `open` in `const open = remember(...)`. */
  variable: string | null;
}
export interface SourceFile {
  file: string;
  name: string;
  origin: "app" | "framework" | "package";
}
/** A page file, from the name that the app's glob gave it, such as "./pages/blog/[slug].ts". */
export interface PageFile {
  file: string;
  name: string;
}
interface Answers {
  files?: Record<string, SourceFile>;
  pages?: (PageFile | null)[];
  calls: (CallPlace | null)[];
  definitions: (Place | null)[];
  stacks: (StackPlace | null)[];
  locals: (string | null)[];
  chains: Place[][];
}
const ASK = `${import.meta.env.BASE_URL}__compose-typescript/inspect`;
export interface Questions {
  files?: boolean;
  /** Page files, as the app's glob names them, such as "./pages/blog/[slug].ts". */
  pages?: string[];
  calls?: string[];
  definitions?: { file: string; name: string }[];
  stacks?: string[];
  locals?: string[];
  /** Stacks as well, but with every line of the app in them. */
  chains?: string[];
}
/** One question, without keeping the answer. */
export const askServer = async (question: Questions): Promise<Answers | null> => {
  try {
    const response = await fetch(ASK, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(question) });
    return response.ok ? ((await response.json()) as Answers) : null;
  } catch {
    return null; // the server is gone; what is known stays
  }
};

type Kind = "calls" | "definitions" | "stacks" | "locals" | "chains" | "pages";
/** Questions of one moment go out together, and the answers are kept. */
const createQuestions = <Q, A>(kind: Kind, idOf: (question: Q) => string, onAnswer: () => void) => {
  const answers = new Map<string, A | null>();
  const waiting = new Map<string, Q>();
  const send = async (): Promise<void> => {
    const asked = [...waiting];
    const found = await askServer({ [kind]: asked.map(([, question]) => question) });
    asked.forEach(([id], i) => {
      waiting.delete(id);
      answers.set(id, (found?.[kind]?.[i] as A | null | undefined) ?? null);
    });
    onAnswer();
  };
  return {
    /** Undefined while the answer is on its way. */
    find(question: Q): A | null | undefined {
      const id = idOf(question);
      if (answers.has(id)) return answers.get(id);
      if (!waiting.size) setTimeout(() => void send(), 10);
      waiting.set(id, question);
      return undefined;
    },
    forget: () => answers.clear(),
  };
};

export interface SourcePlaces {
  /** By the first part of the keys. */
  file(key: string | null | undefined): SourceFile | undefined;
  /** Where a page file is, from the name that the app's glob gave it. Undefined while the answer is on its way. */
  page(file: string): PageFile | null | undefined;
  call(key: string): CallPlace | null | undefined;
  definition(definition: { file: string; name: string }): Place | null | undefined;
  stack(stack: string): Place | null | undefined;
  local(stack: string): string | null | undefined;
  /** The lines of the app in a stack, the innermost first. */
  chain(stack: string): Place[] | null | undefined;
  loadFiles(): Promise<void>;
  /** After an edit, lines are somewhere else. */
  forget(): void;
}

export const createSourcePlaces = (onAnswer: () => void): SourcePlaces => {
  let files: Record<string, SourceFile> = {};
  const unknown = new Set<string>();
  let isLoading: Promise<void> | null = null;
  const loadFiles = (): Promise<void> =>
    (isLoading ??= askServer({ files: true }).then((answer) => {
      isLoading = null;
      if (!answer?.files) return;
      files = answer.files;
      onAnswer();
    }));

  const calls = createQuestions<string, CallPlace>("calls", (key) => key, onAnswer);
  const definitions = createQuestions<{ file: string; name: string }, Place>("definitions", ({ file, name }) => `${file}:${name}`, onAnswer);
  const stacks = createQuestions<string, Place>("stacks", (stack) => stack, onAnswer);
  const locals = createQuestions<string, string>("locals", (stack) => stack, onAnswer);

  const chains = createQuestions<string, Place[]>("chains", (stack) => stack, onAnswer);
  const pages = createQuestions<string, (PageFile | null)[]>("pages", (file) => file, onAnswer);

  return {
    file(key) {
      if (!key) return undefined;
      const known = files[key];
      // A page that was just opened brings files along. Each is asked for once, or a strange key would ask without end.
      if (!known && !unknown.has(key)) {
        unknown.add(key);
        void loadFiles();
      }
      return known;
    },
    page: (file) => pages.find(file)?.[0],
    call: calls.find,
    definition: definitions.find,
    stack: stacks.find,
    local: locals.find,
    chain: chains.find,
    loadFiles,
    forget() {
      for (const questions of [calls, definitions, stacks, chains, pages]) questions.forget();
      unknown.clear();
    },
  };
};
