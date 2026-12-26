import { Announcement, Element, Icon, Modifier, mutableStateOf, remember, rememberCoroutineScope, type WithModifier } from "../../framework.ts";
import { rememberClipboard } from "../../device/index.ts";
import { textCss } from "../../building-blocks/index.ts";
import { IconButton } from "../button/button.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { Colors, Shapes, Typography } from "../theme/theme.ts";

/** `shape` is for the whole, and `textStyle` and `contentPadding` for the code. */
export interface CodeBlockLook extends Look<"container" | "content" | "border" | "label", "title" | "code" | "copy"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { codeBlock: CodeBlockLook }
}
export interface CodeBlockProps extends WithModifier, CodeBlockLook {
  code: string;
  /** Name of a file, or what it shows. */
  title?: string;
  /** Name for screen readers when there is no title. "Code" by default. */
  label?: string;
  /** Passed on to `highlight`, and written on the element as data-language. */
  language?: string;
  /**
   * Draws the code with colors, as elements whose text is the same. Compose UI brings no highlighter: they are large, and most sites
   * can do it in load().
   */
  highlight?: (code: string, language: string | undefined) => void;
  /** Long lines go on below instead of scrolling. */
  wrap?: boolean;
  /** Taller code scrolls. */
  maxHeight?: number;
  /** Names of the button before and after copying. "" for `copyLabel` leaves it out. */
  copyLabel?: string;
  copiedLabel?: string;
}

const COPY = ["M9 9h10v11H9z", "M15 9V4H5v11h4"];
const CHECK = "M5 12.5l4.5 4.5L19 7.5";
/** ms until the check mark goes away. */
const SHOWN = 2000;

/** Some lines of code with a button that copies them. The code can have the focus, so the arrow keys scroll it. */
export const CodeBlock = (props: CodeBlockProps): void => {
  const p = { ...props, ...lookFor("codeBlock", props) };
  const { code, title, language, highlight, wrap, colors = {}, parts = {}, copyLabel = "Copy code", copiedLabel = "Copied" } = p;
  const clipboard = rememberClipboard();
  const scope = rememberCoroutineScope();
  const copied = remember(() => mutableStateOf(false));
  const last = remember(() => ({ job: null as { cancel(): void } | null }));
  const copy = () => {
    last.job?.cancel();
    last.job = scope.launch(async (signal) => {
      copied.value = await clipboard.writeText(code);
      await new Promise((resolve) => setTimeout(resolve, SHOWN));
      if (!signal.aborted) copied.value = false;
    });
  };
  const Copy = () => IconButton({
    contentDescription: copied.value ? copiedLabel : copyLabel, size: "small", onClick: copy, colors: { content: colors.label ?? Colors.muted }, modifier: Modifier.css({ "flex-shrink": "0" }).overrideWith(parts.copy),
  }, () => Icon(copied.value ? CHECK : COPY, { size: 18 }));

  Element("figure", {
    modifier: Modifier.fillMaxWidth().margin(0).css({ position: "relative", "box-sizing": "border-box", overflow: "hidden" }).background(colors.container ?? Colors.surfaceContainer).color(colors.content ?? Colors.onSurface)
      .border(1, colors.border ?? Colors.outline).borderRadius(Shapes.small).overrideWith(lookModifier({ shape: p.shape })).overrideWith(p.modifier),
  }, () => {
    if (title) {
      Element("figcaption", {
        modifier: Modifier.css({ display: "flex", "align-items": "center", "justify-content": "space-between", gap: "8px", "border-bottom": `1px solid ${colors.border ?? Colors.outline}` })
          .css(textCss({ style: Typography.labelSmall })).color(colors.label ?? Colors.muted).padding({ vertical: 4 }).css({ "padding-inline": "14px 6px" }).heightIn({ min: 34 }).overrideWith(parts.title),
      }, () => {
        Element("span", { modifier: Modifier.css({ "min-width": "0", "overflow-wrap": "anywhere" }), text: title });
        if (copyLabel) Copy();
      });
    }
    Element("pre", {
      modifier: Modifier.margin(0).padding({ horizontal: 14, vertical: 12 }).css({ overflow: "auto", direction: "ltr", "text-align": "left", "tab-size": "2", "white-space": wrap ? "pre-wrap" : "pre", "overflow-wrap": wrap ? "anywhere" : "normal", ...(p.maxHeight && { "max-height": `${p.maxHeight}px` }) })
        .css({ "font-family": "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace", "font-size": "0.875rem", "line-height": "1.6" })
        // The button lies over the corner, and the first line ends before it.
        .then(!title && copyLabel ? Modifier.css({ "padding-right": "52px" }) : undefined)
        .focus((m) => m.css({ "outline-offset": "-2px" })).overrideWith(lookModifier({ textStyle: p.textStyle, contentPadding: p.contentPadding })).overrideWith(parts.code),
      attrs: { tabindex: 0, role: "group", "aria-label": title ?? p.label ?? "Code" },
    }, () => {
      const m = Modifier.css({ "font-family": "inherit" });
      const attrs = { translate: "no", "data-language": language } as const;
      if (highlight) Element("code", { modifier: m, attrs }, () => highlight(code, language));
      else Element("code", { modifier: m, attrs, text: code });
    });
    if (!title && copyLabel) Element("div", { modifier: Modifier.position("absolute").css({ top: "6px", right: "6px" }) }, Copy);
    Announcement(copied.value ? copiedLabel : "");
  });
};
