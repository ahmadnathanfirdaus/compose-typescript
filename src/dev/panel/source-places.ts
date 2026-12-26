/** Asks the dev server where things are in the source. See plugin/dev-panel.js. */
import type { ErrorPlace } from "../error-details.ts";

export type Place = Pick<ErrorPlace, "file" | "line" | "column" | "name">;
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
interface Answers {
  files?: Record<string, SourceFile>;
  calls: (CallPlace | null)[];
  definitions: (Place | null)[];
  stacks: (Place | null)[];
  locals: (string | null)[];
}
const ASK = `${import.meta.env.BASE_URL}__compose-typescript/inspect`;
const post = async (question: object): Promise<Answers | null> => {
  try {
    const response = await fetch(ASK, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(question) });
    return response.ok ? ((await response.json()) as Answers) : null;
  } catch {
    return null; // the server is gone; what is known stays
  }
};

type Kind = "calls" | "definitions" | "stacks" | "locals";
/** Questions of one moment go out together, and the answers are kept. */
const createQuestions = <Q, A>(kind: Kind, idOf: (question: Q) => string, onAnswer: () => void) => {
  const answers = new Map<string, A | null>();
  const waiting = new Map<string, Q>();
  const send = async (): Promise<void> => {
    const asked = [...waiting];
    const found = await post({ [kind]: asked.map(([, question]) => question) });
    asked.forEach(([id], i) => {
      waiting.delete(id);
      answers.set(id, (found?.[kind][i] as A | null | undefined) ?? null);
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
  call(key: string): CallPlace | null | undefined;
  definition(definition: { file: string; name: string }): Place | null | undefined;
  stack(stack: string): Place | null | undefined;
  local(stack: string): string | null | undefined;
  loadFiles(): Promise<void>;
  /** After an edit, lines are somewhere else. */
  forget(): void;
}

export const createSourcePlaces = (onAnswer: () => void): SourcePlaces => {
  let files: Record<string, SourceFile> = {};
  const unknown = new Set<string>();
  let isLoading: Promise<void> | null = null;
  const loadFiles = (): Promise<void> =>
    (isLoading ??= post({ files: true }).then((answer) => {
      isLoading = null;
      if (!answer?.files) return;
      files = answer.files;
      onAnswer();
    }));

  const calls = createQuestions<string, CallPlace>("calls", (key) => key, onAnswer);
  const definitions = createQuestions<{ file: string; name: string }, Place>("definitions", ({ file, name }) => `${file}:${name}`, onAnswer);
  const stacks = createQuestions<string, Place>("stacks", (stack) => stack, onAnswer);
  const locals = createQuestions<string, string>("locals", (stack) => stack, onAnswer);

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
    call: calls.find,
    definition: definitions.find,
    stack: stacks.find,
    local: locals.find,
    loadFiles,
    forget() {
      for (const questions of [calls, definitions, stacks]) questions.forget();
      unknown.clear();
    },
  };
};
