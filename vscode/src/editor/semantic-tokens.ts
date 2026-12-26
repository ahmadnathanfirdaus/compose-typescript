import * as vscode from "vscode";
import { findSpots, guessSpots, type Spot } from "../code/analysis.ts";
import { isCode, LANGUAGES, rangeOf, readOrNull } from "./documents.ts";
import type { Projects } from "./projects.ts";

/** Everything that the language service of TypeScript may say, and the one type of our own. */
const TYPES = [
  "composable", "namespace", "class", "enum", "interface", "struct", "typeParameter", "type", "parameter", "variable", "property", "enumMember", "decorator", "event",
  "function", "method", "macro", "label", "comment", "string", "keyword", "number", "regexp", "operator",
];
const MODIFIERS = ["declaration", "definition", "readonly", "static", "deprecated", "abstract", "async", "modification", "documentation", "defaultLibrary", "local"];
const LEGEND = new vscode.SemanticTokensLegend(TYPES, MODIFIERS);
const DECLARATION = 1 << MODIFIERS.indexOf("declaration");

/** How long the color of composables waits for the other colors, so that both show up at once when a file opens. */
const PATIENCE = 300;
/** For this word the editor keeps the colors it has, which move along with the text, and asks again. That is better than losing them for a moment. */
const BUSY = "busy";
/** The editor asks right after it shows a file, when it asks at all. */
const TIME_TO_ASK = 1500;

interface Token {
  line: number;
  character: number;
  length: number;
  type: number;
  modifiers: number;
}

/** Translates the tokens of somebody else to our legend. */
const translate = (data: Uint32Array, legend: vscode.SemanticTokensLegend): Token[] => {
  const types = legend.tokenTypes.map((name) => TYPES.indexOf(name));
  const modifiers = legend.tokenModifiers.map((name) => MODIFIERS.indexOf(name));
  const tokens: Token[] = [];
  let [line, character] = [0, 0];
  for (let i = 0; i < data.length; i += 5) {
    character = data[i] ? data[i + 1] : character + data[i + 1];
    line += data[i];
    const type = types[data[i + 3]];
    if (type === undefined || type < 0) continue;
    let set = 0;
    modifiers.forEach((own, bit) => { if (own >= 0 && data[i + 4] & (1 << bit)) set |= 1 << own; });
    tokens.push({ line, character, length: data[i + 2], type, modifiers: set });
  }
  return tokens;
};
const encode = (tokens: Token[]): vscode.SemanticTokens => {
  const data = new Uint32Array(tokens.length * 5);
  let [line, character] = [0, 0];
  tokens.forEach((token, i) => {
    data.set([token.line - line, token.line === line ? token.character - character : token.character, token.length, token.type, token.modifiers], i * 5);
    ({ line, character } = token);
  });
  return new vscode.SemanticTokens(data);
};
/** Ours win. Right after a change TypeScript may answer for the text of before, so tokens can also lie across each other. */
const merge = (own: Token[], others: Token[]): Token[] => {
  const byLine = Map.groupBy(own, ({ line }) => line);
  const isFree = ({ line, character, length }: Token): boolean => !byLine.get(line)?.some((o) => o.character < character + length && character < o.character + o.length);
  return [...own, ...others.filter(isFree)].sort((a, b) => a.line - b.line || a.character - b.character);
};

/**
 * Some themes switch these colors off for every language, and "Light High Contrast" is one of them. The editor does not say so. It just never
 * asks, so composables get their color in another way in every file that nobody asked about.
 */
const createSubstitute = (projects: Projects) => {
  const type = vscode.window.createTextEditorDecorationType({ color: new vscode.ThemeColor("composeTypescript.composable") });
  let asked = new WeakSet<vscode.TextDocument>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const draw = async (editor: vscode.TextEditor): Promise<void> => {
    const { document } = editor;
    if (asked.has(document)) return editor.setDecorations(type, []);
    if (!isCode(document) || !(await projects.of(document))) return;
    const source = readOrNull(document);
    // With wrong syntax the ranges of before stay, and move along with the text.
    if (source) editor.setDecorations(type, findSpots(source).map(({ start, length }) => rangeOf(document, start, start + length)));
  };
  const drawSoon = (delay: number): void => {
    clearTimeout(timer);
    timer = setTimeout(() => vscode.window.visibleTextEditors.forEach((editor) => void draw(editor)), delay);
  };
  const listeners = [
    vscode.window.onDidChangeVisibleTextEditors(() => drawSoon(TIME_TO_ASK)),
    vscode.window.onDidChangeActiveColorTheme(() => {
      asked = new WeakSet();
      drawSoon(TIME_TO_ASK);
    }),
    vscode.workspace.onDidChangeTextDocument(({ document }) => { if (!asked.has(document) && isCode(document)) drawSoon(200); }),
  ];
  drawSoon(TIME_TO_ASK);
  return {
    isAsked: (document: vscode.TextDocument): void => {
      if (asked.has(document)) return;
      asked.add(document);
      vscode.window.visibleTextEditors.filter((editor) => editor.document === document).forEach((editor) => editor.setDecorations(type, []));
    },
    dispose: () => {
      clearTimeout(timer);
      vscode.Disposable.from(...listeners, type).dispose();
    },
  };
};

/**
 * Gives composables a color of their own.
 *
 * The editor takes the colors of a file from one provider only, and the one of TypeScript knows about parameters, properties, and
 * types. So this one asks for those and adds ours. It does so through commands of the editor, which work the same whether
 * the old server or TypeScript 7 answers.
 */
export const createComposableColors = (projects: Projects): vscode.Disposable => {
  const changed = new vscode.EventEmitter<void>();
  /** Colors that came too late, for the version of the file they are about. */
  const late = new WeakMap<vscode.TextDocument, { version: number; tokens: Token[] }>();
  /** Files that have had the colors of TypeScript once. */
  const complete = new WeakSet<vscode.TextDocument>();
  const substitute = createSubstitute(projects);
  let registration: vscode.Disposable | undefined;
  let registered = 0;

  const askOthers = async (document: vscode.TextDocument): Promise<Token[]> => {
    const all = new vscode.Range(0, 0, document.lineCount, 0);
    const [legend, tokens] = await Promise.all([
      vscode.commands.executeCommand<vscode.SemanticTokensLegend | undefined>("vscode.provideDocumentRangeSemanticTokensLegend", document.uri, all),
      vscode.commands.executeCommand<vscode.SemanticTokens | undefined>("vscode.provideDocumentRangeSemanticTokens", document.uri, all),
    ]);
    return legend && tokens ? translate(tokens.data, legend) : [];
  };

  /** The editor asks the provider that was registered last. When TypeScript 7 starts after us, we go behind it again. */
  const stayInFront = async (document: vscode.TextDocument): Promise<void> => {
    if (registered > 5) return;
    const legend = await vscode.commands.executeCommand<vscode.SemanticTokensLegend | undefined>("vscode.provideDocumentSemanticTokensLegend", document.uri);
    if (legend && !legend.tokenTypes.includes("composable")) register();
  };

  const toToken = (document: vscode.TextDocument, { start, length, isDeclaration }: Spot): Token => {
    const { line, character } = document.positionAt(start);
    return { line, character, length, type: 0, modifiers: isDeclaration ? DECLARATION : 0 };
  };

  const provider: vscode.DocumentSemanticTokensProvider = {
    onDidChangeSemanticTokens: changed.event,
    async provideDocumentSemanticTokens(document, cancellation) {
      if (!isCode(document) || !(await projects.of(document))) return null;
      substitute.isAsked(document);
      const { version } = document;
      const source = readOrNull(document);
      const own = (source ? findSpots(source) : guessSpots(document.getText())).map((spot) => toToken(document, spot));
      const known = late.get(document);
      void stayInFront(document);
      if (known?.version === version) {
        late.delete(document); // the next time they may be others
        if (known.tokens.length) complete.add(document);
        return encode(merge(own, known.tokens));
      }

      let isWaiting = true;
      const asked = askOthers(document).catch((): Token[] => []).then((tokens) => {
        if (!isWaiting && document.version === version) {
          late.set(document, { version, tokens });
          changed.fire();
        }
        return tokens;
      });
      const others = await Promise.race([asked, new Promise<null>((resolve) => setTimeout(() => resolve(null), PATIENCE))]);
      isWaiting = false;
      if (cancellation.isCancellationRequested) return null;
      if (document.version !== version) throw new Error(BUSY);
      if (!others && complete.has(document)) throw new Error(BUSY);
      if (others?.length) complete.add(document);
      return encode(merge(own, others ?? []));
    },
  };
  const register = (): void => {
    const before = registration;
    registered++;
    registration = vscode.languages.registerDocumentSemanticTokensProvider(LANGUAGES.map((language) => ({ language })), provider, LEGEND);
    before?.dispose();
  };
  register();

  const listener = projects.onDidChange(() => changed.fire());
  return new vscode.Disposable(() => {
    registration?.dispose();
    listener.dispose();
    substitute.dispose();
    changed.dispose();
  });
};
