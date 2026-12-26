import { spawn } from "node:child_process";
import * as vscode from "vscode";

/**
 * Connects the editor to the language server of TypeScript 7, in the place of the built-in extension. Only what the tests look at:
 * colors, hovers, and renaming. This is how the extension for TypeScript 7 does it too, with a client library in between.
 */
export const startTypeScript7 = async (tsc: string): Promise<vscode.Disposable> => {
  const root = vscode.workspace.workspaceFolders![0].uri;
  const server = spawn(process.execPath, [tsc, "--lsp", "--stdio"], { cwd: root.fsPath, env: { ...process.env, ELECTRON_RUN_AS_NODE: "1" }, stdio: ["pipe", "pipe", "ignore"] });
  const waiting = new Map<number, (message: any) => void>();
  let [received, last] = [Buffer.alloc(0), 0];
  const send = (message: object): void => {
    const text = JSON.stringify({ jsonrpc: "2.0", ...message });
    server.stdin.write(`Content-Length: ${Buffer.byteLength(text)}\r\n\r\n${text}`);
  };
  server.stdout.on("data", (part: Buffer) => {
    received = Buffer.concat([received, part]);
    for (;;) {
      const head = received.indexOf("\r\n\r\n");
      const size = head < 0 ? Infinity : Number(/Content-Length: (\d+)/i.exec(received.subarray(0, head).toString())![1]);
      if (received.length < head + 4 + size) return;
      const message = JSON.parse(received.subarray(head + 4, head + 4 + size).toString());
      received = received.subarray(head + 4 + size);
      if (message.id === undefined) continue;
      if (message.method) send({ id: message.id, result: message.method === "workspace/configuration" ? message.params.items.map(() => null) : null });
      else waiting.get(message.id)?.(message);
    }
  });
  const ask = (method: string, params: object): Promise<any> => new Promise((resolve, reject) => {
    waiting.set(++last, ({ result, error }) => (error ? reject(new Error(error.message)) : resolve(result)));
    send({ id: last, method, params });
  });

  const names = ["namespace", "class", "enum", "interface", "type", "parameter", "variable", "property", "function", "method", "enumMember", "typeParameter"];
  const { capabilities } = await ask("initialize", {
    processId: process.pid, rootUri: root.toString(),
    capabilities: { textDocument: {
      hover: { contentFormat: ["markdown"] }, rename: {},
      semanticTokens: { requests: { range: true, full: true }, tokenTypes: names, tokenModifiers: ["declaration", "readonly", "async", "defaultLibrary", "local"], formats: ["relative"] },
    } },
  });
  send({ method: "initialized", params: {} });

  const versions = new Map<string, number>();
  const tell = ({ uri, version, languageId, getText }: vscode.TextDocument): { uri: string } => {
    const key = uri.toString();
    const known = versions.get(key);
    if (known === undefined) send({ method: "textDocument/didOpen", params: { textDocument: { uri: key, languageId, version, text: getText() } } });
    else if (known !== version) send({ method: "textDocument/didChange", params: { textDocument: { uri: key, version }, contentChanges: [{ text: getText() }] } });
    versions.set(key, version);
    return { uri: key };
  };
  const { legend } = capabilities.semanticTokensProvider;
  const types = new vscode.SemanticTokensLegend(legend.tokenTypes, legend.tokenModifiers);
  const plain = ({ line, character }: vscode.Position) => ({ line, character });
  const colors = ({ data }: { data: number[] }) => new vscode.SemanticTokens(new Uint32Array(data));
  return vscode.Disposable.from(
    vscode.languages.registerDocumentSemanticTokensProvider("typescript", {
      provideDocumentSemanticTokens: async (document) => colors(await ask("textDocument/semanticTokens/full", { textDocument: tell(document) })),
    }, types),
    vscode.languages.registerDocumentRangeSemanticTokensProvider("typescript", {
      provideDocumentRangeSemanticTokens: async (document, range) => colors(await ask("textDocument/semanticTokens/range", { textDocument: tell(document), range: { start: plain(range.start), end: plain(range.end) } })),
    }, types),
    vscode.languages.registerHoverProvider("typescript", {
      provideHover: async (document, position) => {
        const found = await ask("textDocument/hover", { textDocument: tell(document), position });
        return found && new vscode.Hover(new vscode.MarkdownString(found.contents.value));
      },
    }),
    vscode.languages.registerRenameProvider("typescript", {
      provideRenameEdits: async (document, position, newName) => {
        const found = await ask("textDocument/rename", { textDocument: tell(document), position, newName });
        const edit = new vscode.WorkspaceEdit();
        const changes = found?.changes ? Object.entries<any[]>(found.changes) : (found?.documentChanges ?? []).map((c: any) => [c.textDocument.uri, c.edits]);
        for (const [uri, edits] of changes) edit.set(vscode.Uri.parse(uri), edits.map((e: any) => new vscode.TextEdit(new vscode.Range(e.range.start.line, e.range.start.character, e.range.end.line, e.range.end.character), e.newText)));
        return edit;
      },
    }),
    new vscode.Disposable(() => server.kill()),
  );
};
