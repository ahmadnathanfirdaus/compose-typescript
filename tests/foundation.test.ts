import { afterEach, describe, expect, it, vi } from "vitest";
import {
  Box, Image, Modifier, flushSync, mutableStateOf, renderComposable, renderToString, widgetCss, type Composition,
} from "../src/framework.ts";
import { Colors, Text, ComposeUiTheme } from "../src/ui/index.ts";
import { StyleRegistry, setRegistry } from "../src/style/css-registry.ts";

let app: Composition | undefined;
afterEach(() => app?.dispose());
const mount = (content: () => void) => {
  const box = document.createElement("div");
  app = renderComposable(box, content);
  return box;
};

describe("attachments", () => {
  it("start once, read the latest value, restart on a new key, and stop with the element", () => {
    const [value, key, shown] = [mutableStateOf("a"), mutableStateOf(1), mutableStateOf(true)];
    const log: string[] = [];
    let read!: () => string;
    mount(() => {
      if (!shown.value) return;
      Box({
        modifier: Modifier.attach({
          name: "test", key: key.value, value: value.value,
          setup: (el, latest) => {
            read = latest;
            log.push(`start ${el.isConnected || el.localName}`);
            return () => log.push("stop");
          },
        }),
      });
    });
    expect(log).toEqual(["start div"]);
    value.value = "b";
    flushSync();
    expect([read(), log.length]).toEqual(["b", 1]);
    key.value = 2;
    flushSync();
    expect(log).toEqual(["start div", "stop", "start div"]);
    shown.value = false;
    flushSync();
    expect(log.at(-1)).toBe("stop");
    expect(log.length).toBe(4);
  });

  it("stop when the modifier goes away, and never run during export", () => {
    const on = mutableStateOf(true);
    const stop = vi.fn();
    const attached = () => Modifier.attach({ name: "x", value: null, setup: () => stop });
    mount(() => Box({ modifier: on.value ? attached() : Modifier }));
    on.value = false;
    flushSync();
    expect(stop).toHaveBeenCalledOnce();
    const setup = vi.fn();
    renderToString(() => Box({ modifier: Modifier.attach({ name: "x", value: null, setup }) }));
    expect(setup).not.toHaveBeenCalled();
  });

  it("combine with then(), where the last one of a name wins", () => {
    const setup = () => {};
    const chain = Modifier.attach({ name: "a", value: 1, setup }).then(Modifier.attach({ name: "a", value: 2, setup }).attach({ name: "b", value: 3, setup }));
    expect(chain.toProps().attachments!.map((a) => a.value)).toEqual([2, 3]);
    expect(chain.equals(Modifier.attach({ name: "a", value: 2, setup }).attach({ name: "b", value: 3, setup }))).toBe(true);
    expect(chain.equals(Modifier.attach({ name: "a", value: 2, setup }))).toBe(false);
  });
});

describe("widgetCss", () => {
  const useCss = widgetCss("demo", ["@keyframes k-demo{to{opacity:0}}"]);

  it("is part of the export only when used, once", () => {
    const { css } = renderToString(() => { useCss(); useCss(); });
    expect(css.split("k-demo").length).toBe(2);
    expect(renderToString(() => Text("x")).css).not.toContain("k-demo");
  });
  it("is not added again when the exported page already has it", () => {
    const { css } = renderToString(() => useCss());
    const insertRule = vi.fn();
    const previous = setRegistry(new StyleRegistry({ cssRules: [], insertRule } as unknown as CSSStyleSheet, css));
    useCss();
    setRegistry(previous);
    expect(insertRule).not.toHaveBeenCalled();
  });
});

describe("ComposeUiTheme", () => {
  it("changes only what is given, and recomputes the colors that follow from it", () => {
    const { html } = renderToString(() => ComposeUiTheme({ colors: { primary: { light: "#a00", dark: "#f88" } }, corners: { medium: 2 } }, () =>
      Text("x", { color: Colors.primary })));
    expect(html).toMatch(/^<div class="[^"]+"[^>]*><span/);
    expect(html).toContain("--ui-colors-primary:light-dark(#a00,#f88)");
    expect(html).toContain("--ui-colors-primaryContainer:light-dark(oklch(from var(--ui-colors-primary)");
    expect(html).toContain("--ui-corners-medium:2px");
    expect(html).not.toContain("--ui-fonts-body");
    expect(html).not.toContain("--ui-colors-surface:");
  });
});

it("Box also stacks what sits in a wrapper without a box of its own", () => {
  const { html, css } = renderToString(() => Box(() => {
    Text("below");
    ComposeUiTheme({ corners: { medium: 4 } }, () => Text("above"));
    Image({ src: "/a.jpg", contentDescription: "", sources: [{ srcSet: "/a.avif", type: "image/avif" }] });
  }));
  // A menu can be written inside a button that lets the pointer through while nobody points at its row.
  expect(css).toContain("dialog,[popover]{pointer-events:auto}");
  expect(css).toContain(".k-box>[data-k-through]>*{grid-area:stack}".replace(".k-box>", ".k-box>*,.k-box>"));
  expect(html.match(/data-k-through/g)).toHaveLength(2);
});
