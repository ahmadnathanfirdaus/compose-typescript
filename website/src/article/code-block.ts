import {
  Element, Modifier, Row, key, mutableStateOf, remember, rememberCoroutineScope, type ModifierChain,
} from "compose-typescript";
import { Button, Colors, Text } from "compose-typescript/ui";
import { rememberClipboard } from "compose-typescript/device";
import { plainCode, type Token, type TokenKind } from "../content/highlight.ts";
import { Type, codeColor } from "../theme/theme.ts";

const LOOKS: Record<Exclude<TokenKind, "">, ModifierChain> = {
  composable: Modifier.color(codeColor("composable")).css({ "font-weight": "600" }),
  string: Modifier.color(codeColor("string")),
  number: Modifier.color(codeColor("number")),
  keyword: Modifier.color(codeColor("keyword")),
  comment: Modifier.color(codeColor("comment")).css({ "font-style": "italic" }),
};

/** Colored code without a frame. Everything in it can be selected and copied by hand as well. */
export const Code = (tokens: readonly Token[], label: string) => {
  Element("pre", {
    // Long lines scroll sideways, also with the arrow keys, which needs a place for the focus.
    attrs: { tabindex: 0, role: "group", "aria-label": label },
    modifier: Modifier.fillMaxWidth().horizontalScroll().margin(0).padding({ horizontal: 16, vertical: 14 }).color(codeColor("text"))
      .css({ "font-family": Type.code.fontFamily, "font-size": Type.code.fontSize, "line-height": String(Type.code.lineHeight), "tab-size": "2" })
      .focus((m) => m.css({ "outline-offset": "-2px" })),
  }, () => {
    Element("code", { modifier: Modifier.css({ font: "inherit" }) }, () => {
      tokens.forEach(([kind, text], i) => key(i, () => Element("span", { modifier: kind ? LOOKS[kind] : Modifier, text })));
    });
  });
};

const DONE_MS = 2000;

/** Buttons that cannot do anything without JavaScript are hidden by a <noscript> style in index.html. */
export const needsScript: ModifierChain = Modifier.attr("data-needs-script", "");

export const CopyButton = (text: () => string, what: string) => {
  const clipboard = rememberClipboard();
  const scope = rememberCoroutineScope();
  const state = remember(() => mutableStateOf<"ready" | "copied" | "failed">("ready"));
  const copy = () => scope.launch(async (signal) => {
    state.value = (await clipboard.writeText(text())) ? "copied" : "failed";
    await new Promise((done) => setTimeout(done, DONE_MS));
    if (!signal.aborted) state.value = "ready";
  });
  Button({ variant: "text", size: "small", onClick: copy, modifier: needsScript.color(Colors.muted).attrs({ "aria-label": `Copy ${what}` }).css({ "min-width": "4.75rem" }) }, () => {
    Text({ ready: "Copy", copied: "Copied", failed: "Not copied" }[state.value], { style: Type.small, fontWeight: 500 });
  });
  Element("span", { attrs: { role: "status" }, modifier: hiddenText, text: state.value === "copied" ? "Copied" : "" });
};
export const hiddenText: ModifierChain = Modifier.css({
  position: "absolute", width: "1px", height: "1px", overflow: "hidden", "clip-path": "inset(50%)", "white-space": "nowrap",
});

export const codeFrame: ModifierChain = Modifier.fillMaxWidth().background(codeColor("background")).border(1, Colors.outline).borderRadius(8).css({ overflow: "clip", position: "relative" });

/** The line above a piece of code: the name of its file, and the button that copies it. */
export const CodeHeader = (title: string, tokens: readonly Token[], what: string) => {
  Row({
    modifier: Modifier.fillMaxWidth().padding({ left: 16, right: 4 }).heightIn({ min: 44 }).css({ "border-bottom": `1px solid ${Colors.outline}`, "justify-content": "space-between", gap: "12px" }),
    verticalAlignment: "center",
  }, () => {
    Text(title, { fontFamily: Type.code.fontFamily, fontSize: "0.8125rem", color: Colors.muted });
    CopyButton(() => plainCode(tokens), what);
  });
};

const NAMES: Record<string, string> = { ts: "TypeScript", bash: "Terminal", json: "JSON", html: "HTML", text: "Text" };

export const CodeBlock = (p: { tokens: readonly Token[]; language: string; title?: string }) => {
  const name = p.title ?? NAMES[p.language] ?? p.language;
  Element("figure", { modifier: codeFrame }, () => {
    CodeHeader(name, p.tokens, p.title ?? "this code");
    Code(p.tokens, name);
  });
};
