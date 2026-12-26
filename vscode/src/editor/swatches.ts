import * as vscode from "vscode";
import { toHex, toOklch, toRgb, type Rgba } from "../colors/css-color.ts";
import { findColors } from "../colors/find-colors.ts";
import { isCode, LANGUAGES, rangeOf, readOrNull } from "./documents.ts";
import type { Projects } from "./projects.ts";
import type { Themes } from "./themes.ts";

const DELAY = 200;

/** The value for light pages on the left, and for dark ones on the right. */
const drawing = (light: Rgba, dark: Rgba): vscode.Uri => {
  const half = (color: Rgba, x: number): string => `<rect x="${x}" width="6" height="12" fill="${toHex({ ...color, alpha: 1 })}" fill-opacity="${color.alpha}"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12"><clipPath id="c"><rect width="12" height="12" rx="2.5"/></clipPath><g clip-path="url(#c)"><rect width="12" height="12" fill="#fff"/>${half(light, 0)}${half(dark, 6)}</g><rect x=".5" y=".5" width="11" height="11" rx="2" fill="none" stroke="#888" stroke-opacity=".8"/></svg>`;
  return vscode.Uri.parse(`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`);
};

/** A small picture of the color in front of `Colors.primary` and `theme.colors.ink`. */
export const createSwatches = (projects: Projects, themes: Themes): vscode.Disposable => {
  const type = vscode.window.createTextEditorDecorationType({ rangeBehavior: vscode.DecorationRangeBehavior.ClosedClosed });
  const timers = new Map<vscode.TextEditor, ReturnType<typeof setTimeout>>();

  const draw = async (editor: vscode.TextEditor): Promise<void> => {
    const { document } = editor;
    if (!isCode(document)) return;
    const project = await projects.of(document);
    const source = readOrNull(document);
    if (!project || !source) return;
    const { version } = document;
    const isOn = vscode.workspace.getConfiguration("editor", document).get("colorDecorators", true);
    const tokens = isOn ? await themes.tokensIn(document.uri, source) : [];
    const palette = tokens.length ? await themes.paletteOf(project) : null;
    if (document.version !== version) return;
    editor.setDecorations(type, tokens.flatMap(({ start, end, theme, color }) => {
      const value = palette?.colorOf(theme, color);
      return value ? [{ range: rangeOf(document, start, end), renderOptions: { before: { contentIconPath: drawing(value.light, value.dark), margin: "0 0.3em 0 0", height: "0.8em", width: "0.8em" } } }] : [];
    }));
  };
  const drawSoon = (editor: vscode.TextEditor): void => {
    clearTimeout(timers.get(editor));
    timers.set(editor, setTimeout(() => {
      timers.delete(editor);
      void draw(editor);
    }, DELAY));
  };
  const drawAll = (): void => vscode.window.visibleTextEditors.forEach((editor) => void draw(editor));

  const listeners = [
    vscode.window.onDidChangeVisibleTextEditors(drawAll),
    vscode.workspace.onDidChangeTextDocument(({ document }) => vscode.window.visibleTextEditors.filter((e) => e.document === document).forEach(drawSoon)),
    vscode.workspace.onDidChangeConfiguration((e) => { if (e.affectsConfiguration("editor.colorDecorators")) drawAll(); }),
    themes.onDidChange(drawAll), projects.onDidChange(drawAll),
  ];
  drawAll();
  return new vscode.Disposable(() => {
    timers.forEach((timer) => clearTimeout(timer));
    vscode.Disposable.from(...listeners, type).dispose();
  });
};

/** The color picker of the editor, for colors that are written out. A name of the theme has none, because picking would replace it with a value. */
export const createColorPicker = (projects: Projects): vscode.Disposable =>
  vscode.languages.registerColorProvider(LANGUAGES, {
    async provideDocumentColors(document) {
      const source = isCode(document) && (await projects.of(document)) ? readOrNull(document) : null;
      return (source ? findColors(source) : []).map(({ start, end, color }) =>
        new vscode.ColorInformation(rangeOf(document, start, end), new vscode.Color(color.red, color.green, color.blue, color.alpha)));
    },
    provideColorPresentations({ red, green, blue, alpha }, { document, range }) {
      const color = { red, green, blue, alpha };
      const written = document.getText(range);
      const own = /^rgb/i.test(written) ? toRgb : /^okl/i.test(written) ? toOklch : toHex;
      // What the file uses comes first, because that is what the picker writes.
      return [own, ...[toHex, toRgb, toOklch].filter((each) => each !== own)].map((write) => new vscode.ColorPresentation(write(color)));
    },
  });
