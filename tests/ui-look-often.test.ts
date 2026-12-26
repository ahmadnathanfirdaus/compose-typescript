import { afterEach, describe, expect, it } from "vitest";
import { CompositionLocalProvider, LocalRouter, Modifier, renderComposable, renderToString, type Composition, type ModifierChain, type TreeNode } from "../src/framework.ts";
import {
  Avatar, AvatarGroup, Breadcrumbs, CodeBlock, ComposeUiTheme, EmptyState, Kbd, NumberStepper, OtpField, Rating, Stepper, Text, Timeline, TreeView, type ComponentName,
} from "../src/ui/index.ts";

let app: Composition | undefined;
afterEach(() => app?.dispose());
const none = () => {};
/** Links ask where people are. */
const router = { match: { path: "/shop/shoes", locale: "en", params: {} }, hasLazyPages: false, href: (path: string) => path, query: () => null } as unknown as typeof LocalRouter.current;
const onPage = (content: () => void) => () => CompositionLocalProvider([LocalRouter.provides(router)], content);
const show = (content: () => void): HTMLElement => {
  const box = document.createElement("div");
  app = renderComposable(box, onPage(content));
  return box;
};
const rulesOf = (content: () => void): string[] => renderToString(onPage(content)).css.split(/(?=@layer k\.)/).filter((rule) => rule.includes("{") && !rule.startsWith("@layer k.reset.theme") && !rule.includes("box-sizing:border-box}"));

type Look = Record<string, unknown>;
interface Case {
  name: ComponentName;
  draw: (look: Look) => void;
  colors: string[];
  parts: string[];
  without?: ("shape" | "contentPadding")[];
}
const crumbs = [{ label: "Home", href: "/" }, { label: "Shop", href: "/shop" }, { label: "Shoes" }];
const steps = [{ label: "Cart" }, { label: "Address", description: "Where to" }, { label: "Gift", status: "error" as const }, { label: "Payment" }];
const nodes: TreeNode[] = [{ id: "a", label: "Folder", children: [{ id: "b", label: "File" }] }, { id: "c", label: "Other" }];
const icon = () => Text("*");
const FIELD = ["container", "content", "border", "label", "message"];

const CASES: Record<string, Case> = {
  Avatar: { name: "avatar", draw: (p) => Avatar({ name: "Ana Putri", status: "away", ...p }), colors: ["container", "content", "border"], parts: ["initials", "status"], without: ["contentPadding"] },
  "Avatar with a picture": { name: "avatar", draw: (p) => Avatar({ name: "Ana", src: "/a.jpg", status: "busy", ...p }), colors: ["container", "content", "border"], parts: ["picture", "status"], without: ["contentPadding"] },
  "Avatar without a name": { name: "avatar", draw: (p) => Avatar({ name: "", status: "busy", ...p }), colors: ["container", "content", "border"], parts: ["icon"], without: ["contentPadding"] },
  AvatarGroup: { name: "avatarGroup", draw: (p) => AvatarGroup({ label: "Team", avatars: ["A", "B", "C", "D"].map((name) => ({ name })), max: 2, ...p }), colors: ["container", "content", "border"], parts: ["more"] },
  Breadcrumbs: { name: "breadcrumbs", draw: (p) => Breadcrumbs({ items: crumbs, ...p }), colors: ["content", "link", "icon"], parts: ["current"] },
  Stepper: { name: "stepper", draw: (p) => Stepper({ label: "Order", steps, current: 1, onStepClick: none, ...p }), colors: ["current", "currentContent", "done", "doneContent", "error", "content", "border", "line", "label"], parts: ["description", "summary"] },
  "Stepper that is vertical": { name: "stepper", draw: (p) => Stepper({ label: "Order", steps, current: 1, onStepClick: none, orientation: "vertical", ...p }), colors: ["current", "currentContent", "done", "doneContent", "error", "content", "border", "line", "label"], parts: ["description"] },
  NumberStepper: { name: "numberStepper", draw: (p) => NumberStepper({ label: "Guests", value: 2, onValueChange: none, min: 0, max: 9, supportingText: "Help", suffix: "kg", ...p }), colors: [...FIELD, "key", "edge", "icon"], parts: ["field", "input", "label", "message", "suffix", "decrease", "increase"] },
  OtpField: { name: "otpField", draw: (p) => OtpField({ label: "Code", value: "12", onValueChange: none, groups: [3, 3], supportingText: "Help", ...p }), colors: [...FIELD, "icon"], parts: ["field", "separator", "label", "message"] },
  TreeView: { name: "treeView", draw: (p) => TreeView({ label: "Files", nodes, selected: ["c"], onSelectedChange: none, ...p }), colors: ["container", "content", "icon", "selected", "selectedContent"], parts: [] },
  EmptyState: { name: "emptyState", draw: (p) => EmptyState({ title: "Nothing", text: "Yet", icon, actions: icon, ...p }), colors: ["container", "content", "label", "icon", "iconContainer"], parts: ["icon", "title", "text", "actions"] },
  Rating: { name: "rating", draw: (p) => Rating({ label: "Food", value: 2, onValueChange: none, ...p }), colors: ["selected", "border", "label"], parts: ["label"], without: ["shape", "contentPadding"] },
  Timeline: { name: "timeline", draw: (p) => Timeline({ label: "Delivery", items: [{ title: "Ordered", time: "2 May" }, { title: "Sent", icon }], ...p }), colors: ["content", "label", "mark", "icon", "line"], parts: ["line", "time"] },
  Kbd: { name: "kbd", draw: (p) => Kbd("K", p), colors: ["container", "content", "border"], parts: ["key"] },
  CodeBlock: { name: "codeBlock", draw: (p) => CodeBlock({ code: "a", title: "a.ts", ...p }), colors: ["container", "content", "border", "label"], parts: ["title", "code", "copy"] },
};
const colorAt = (i: number) => `rgb(${i + 1} 2 3)`;

describe.each(Object.entries(CASES))("the look of %s", (_, { name, draw, colors, parts, without = [] }) => {
  const changes = (): Look => ({
    ...(!without.includes("shape") && { shape: 3 }), ...(!without.includes("contentPadding") && { contentPadding: 5 }), textStyle: { fontSize: "21px" },
    colors: Object.fromEntries(colors.map((color, i) => [color, colorAt(i)])),
  });
  const expectChanges = (css: string) => {
    if (!without.includes("shape")) expect(css).toMatch(/border-radius:3px/);
    if (!without.includes("contentPadding")) expect(css).toMatch(/padding(-top|-left)?:5px/);
    expect(css).toContain("font-size:21px");
    colors.forEach((color, i) => expect(css, color).toContain(colorAt(i)));
  };

  it("can be changed, on the component and in a theme around it", () => {
    expectChanges(rulesOf(() => draw(changes())).join(""));
    expectChanges(rulesOf(() => ComposeUiTheme({ components: { [name]: changes() } }, () => draw({}))).join(""));
  });

  it("listens to the component before the theme", () => {
    const css = rulesOf(() => ComposeUiTheme({ components: { [name]: { colors: { [colors[0]]: "rgb(9 9 9)" }, textStyle: { fontSize: "33px" } } } },
      () => draw({ colors: { [colors[0]]: "rgb(8 8 8)" } }))).join("");
    expect(css).toContain("rgb(8 8 8)");
    expect(css).not.toContain("rgb(9 9 9)");
    expect(css).toContain("font-size:33px");
  });

  it("lets people reach every part, in every state", () => {
    const own = (id: string): ModifierChain => Modifier.attr("data-own", id).background("rgb(7 7 7)").color("rgb(6 6 6)");
    const content = () => draw({ parts: Object.fromEntries(parts.map((part) => [part, own(part)])) });
    const rules = rulesOf(content);
    const box = show(content);
    for (const part of parts) {
      const el = box.querySelector(`[data-own=${part}]`);
      expect(el, part).not.toBeNull();
      const mine = [...el!.classList].flatMap((c) => rules.filter((rule) => rule.includes(`.${c}:`) || rule.includes(`.${c}{`)));
      expect(mine.filter((rule) => !rule.startsWith("@layer k.base") && /[{;](background|color):/.test(rule)), part).toEqual([]);
      expect(mine.filter((rule) => /\{background:/.test(rule)).length, part).toBe(1);
    }
  });

  it("puts the modifier on one element, and that is the outermost one", () => {
    const box = show(() => draw({ modifier: Modifier.attr("data-outer", "").alpha(0.25) }));
    expect([...box.querySelectorAll("[data-outer]")]).toEqual([box.firstElementChild]);
  });

  it("keeps its names, roles, and elements", () => {
    const plain = (content: () => void) => show(content).innerHTML.replace(/ (class|style)="[^"]*"/g, "").replace(/(field|radio)-\d+/g, "$1");
    expect(plain(() => draw({ ...changes(), parts: Object.fromEntries(parts.map((part) => [part, Modifier.padding(1)])) }))).toBe(plain(() => draw({})));
  });

  it("takes every color from the theme", () => {
    const fixed = rulesOf(() => draw({})).filter((rule) => /#[\da-f]{3,8}\b|\b(rgba?|hsla?|white|black|gray|red|orange)\b[^-]/i.test(rule.replace(/^@layer k\.\w+/, "")));
    expect(fixed.filter((rule) => !rule.includes("forced-colors") && !/mask/.test(rule))).toEqual([]);
  });
});

describe("only what can be pressed has a side", () => {
  const css = (content: () => void) => rulesOf(content).join("");
  it("a group of people, unless the rest can be opened", () => {
    const group = { label: "Team", avatars: ["A", "B", "C", "D"].map((name) => ({ name })), max: 2 };
    expect(css(() => AvatarGroup(group))).not.toContain("--key-up");
    expect(css(() => AvatarGroup({ ...group, onMoreClick: none }))).toContain("--key-up");
  });
  it("steps that can be opened", () => {
    expect(css(() => Stepper({ label: "Order", steps, current: 1 }))).not.toContain("--thumb-up");
    expect(css(() => Stepper({ label: "Order", steps, current: 1, onStepClick: none }))).toContain("--thumb-up");
  });
  it("a picture of a key has none", () => expect(css(() => Kbd("Ctrl+K"))).not.toMatch(/--key-up|box-shadow/));
});
