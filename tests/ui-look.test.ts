import { afterEach, describe, expect, it } from "vitest";
import { Modifier, renderComposable, renderToString, type Composition } from "../src/framework.ts";
import { Button, ComposeUiTheme, IconButton, Shapes, Text } from "../src/ui/index.ts";

let app: Composition | undefined;
afterEach(() => app?.dispose());
const button = (content: () => void): HTMLElement => {
  const box = document.createElement("div");
  app = renderComposable(box, content);
  return box.querySelector("button")!;
};
const cssOf = (content: () => void): string => renderToString(content).css;
const classesOf = (m: typeof Modifier) => new Set(m.toProps().classes);

describe("Modifier.overrideWith()", () => {
  const look = Modifier.background("white").padding({ horizontal: 8 }).hover((m) => m.background("gray").color("blue")).md((m) => m.padding(20));

  it("what is given counts in every state and on every screen", () => {
    const result = classesOf(look.overrideWith(Modifier.background("red").padding(4)));
    expect(result).toEqual(classesOf(Modifier.background("red").padding(4).hover((m) => m.color("blue"))));
  });

  it("a state that is given too is kept", () => {
    const own = Modifier.background("red").hover((m) => m.background("orange"));
    expect(classesOf(look.overrideWith(own))).toEqual(classesOf(Modifier.padding({ horizontal: 8 }).then(own).hover((m) => m.color("blue")).md((m) => m.padding(20))));
  });

  it("a short property takes the long ones away", () => {
    expect(classesOf(Modifier.css({ "flex-shrink": "0" }).overrideWith(Modifier.css({ flex: "1" })))).toEqual(classesOf(Modifier.css({ flex: "1" })));
    expect(classesOf(Modifier.css({ "border-top-color": "red" }).overrideWith(Modifier.css({ border: "0" })))).toEqual(classesOf(Modifier.css({ border: "0" })));
  });

  it("the later one wins between a short property and a part of it, wherever the rules are on the page", () => {
    const css = cssOf(() => Text("a", { modifier: Modifier.background("red").css({ "background-color": "blue", "border-top-color": "tan" }) }));
    const selector = (rule: string) => new RegExp(`@layer k\\.base\\{(\\S+?)\\{${rule}\\}`).exec(css)![1];
    expect([selector("background:red"), selector("background-color:blue"), selector("border-top-color:tan")].map((s) => s.split(".").length - 1)).toEqual([1, 2, 3]);
    expect(classesOf(Modifier.css({ "background-color": "blue" }).background("red"))).toEqual(classesOf(Modifier.background("red")));
    expect(classesOf(Modifier.css({ "border-radius": "3px" }).border(1, "red"))).toEqual(classesOf(Modifier.border(1, "red").borderRadius(3)));
  });

  it("leaves properties alone that only sound alike", () => {
    for (const [given, stays] of [["border", "border-radius"], ["border", "border-top-left-radius"], ["border", "border-collapse"], ["overflow", "overflow-wrap"], ["color", "color-scheme"], ["flex", "flex-direction"], ["outline", "outline-offset"]]) {
      const [own, look] = [Modifier.css({ [given]: "inherit" }), Modifier.css({ [stays]: "inherit" }).hover((m) => m.css({ [stays]: "initial" }))];
      expect(classesOf(look.overrideWith(own)), stays).toEqual(classesOf(look.then(own)));
    }
  });
});

describe("changing a component of Compose UI", () => {
  const plain = () => Button({}, () => Text("Save"));

  it("takes corners, text, spacing, and colors", () => {
    const css = cssOf(() => Button({ shape: 3, textStyle: { fontSize: "21px" }, contentPadding: 5, colors: { container: "teal", content: "ivory", edge: "navy" } }, () => Text("Save")));
    for (const part of ["border-radius:3px", "font-size:21px", "padding-left:5px", "background:teal", "color:ivory", "0 var(--key-up) 0 navy"]) expect(css).toContain(part);
  });

  it("another container brings a side and a text color that fit", () => {
    const css = cssOf(() => Button({ colors: { container: "teal" } }, () => Text("Save")));
    expect(css).toContain("0 var(--key-up) 0 light-dark(color(from teal xyz ");
    expect(css).toContain("color:color(from teal xyz ");
  });

  it("a theme around it can set one look for all, and what the component says itself wins", () => {
    const css = (own = {}) => cssOf(() => ComposeUiTheme({ components: { button: { shape: 0, colors: { edge: "red", content: "white" } } } }, () => Button(own, () => Text("Save"))));
    expect(css()).toContain("border-radius:0");
    expect(css({ shape: 7 })).toContain("border-radius:7px");
    expect(css({ colors: { content: "yellow" } })).toMatch(/color:yellow[\s\S]*var\(--key-up\) 0 red|var\(--key-up\) 0 red[\s\S]*color:yellow/);
  });

  it("looks for one kind of component leave the others alone, and add up", () => {
    const css = cssOf(() => ComposeUiTheme({ components: { button: { shape: 1 } } }, () => ComposeUiTheme({ components: { iconButton: { shape: 2 }, button: { textStyle: { fontSize: "9px" } } } }, () => {
      plain();
      IconButton({ contentDescription: "More" }, () => Text("+"));
    })));
    for (const part of ["border-radius:1px", "border-radius:2px", "font-size:9px"]) expect(css).toContain(part);
  });

  it("a key follows the background of its modifier, and has no side without one", () => {
    const css = (modifier: typeof Modifier) => cssOf(() => Button({ variant: "tonal", modifier }, () => Text("Save")));
    // Giving the background again resets the parts of it, which are at their defaults anyway.
    const rules = (text: string) => text.split("@layer ").filter((rule) => !rule.includes("background-clip")).sort();
    expect(rules(css(Modifier.background("teal")))).toEqual(rules(cssOf(() => Button({ variant: "tonal", colors: { container: "teal" } }, () => Text("Save")))));
    expect(css(Modifier.background("transparent"))).toContain("0 var(--key-up) 0 transparent");
    expect(css(Modifier.background("linear-gradient(red, blue)"))).toContain("var(--ui-colors-primaryEdge)");
  });

  it("a part inside can be reached", () => {
    const spinner = button(() => Button({ loading: true, parts: { spinner: Modifier.id("own") } }, () => Text("Save"))).querySelector("#own");
    expect(spinner?.getAttribute("data-k-motion")).toBe("spin");
  });

  it("only what can be pressed has a side", () => {
    expect(cssOf(plain)).toContain("var(--key-up)");
    expect(cssOf(() => Button({ variant: "text", shape: Shapes.none }, () => Text("Cancel")))).not.toContain("0 var(--key-up) 0");
  });
});
