import { describe, expect, it } from "vitest";
import {
  BasicAvatar, BasicBreadcrumbs, BasicNumberStepper, BasicOtpField, BasicStepper, BasicTreeView, CompositionLocalProvider, Element, LocalRouter, renderComposable, renderToString, treeCheck, treeToggle,
  type Content, type TreeLabels,
} from "../src/framework.ts";

const nothing = () => {};
const text = (t: string) => Element("span", { text: t });
const router = { match: { path: "/a/b", locale: "en", params: {} }, hasLazyPages: false, href: (path: string) => path, query: () => null } as unknown as typeof LocalRouter.current;
const words: TreeLabels = { rename: String, loading: "", loaded: String, failed: String, cut: String, moved: String };
const components: Record<string, Content> = {
  BasicAvatar: () => BasicAvatar({ contentDescription: "Ana", src: "/a.jpg" }, () => text("A")),
  BasicBreadcrumbs: () => BasicBreadcrumbs({ items: [{ label: "Home", href: "/" }, { label: "A", href: "/a" }, { label: "B" }], label: "Way", separator: () => text(">"), more: () => text("...") }, ({ label }) => text(label)),
  BasicStepper: () => BasicStepper({ steps: [{ label: "A" }, { label: "B" }, { label: "C" }], current: 1, label: "Order", onStepClick: nothing, labels: { done: "done", error: "wrong", optional: "optional" } }, ({ label }) => text(label)),
  BasicNumberStepper: () => BasicNumberStepper({ value: 1, onValueChange: nothing, decreaseLabel: "Less", increaseLabel: "More", name: "n" }, ({ direction }) => text(direction)),
  BasicOtpField: () => BasicOtpField({ value: "12", onValueChange: nothing, label: "Code", groups: [3, 3], separator: () => text("-") }, ({ character }) => text(character)),
  BasicTreeView: () => BasicTreeView({ nodes: [{ id: "a", label: "A", children: [] }, { id: "b", label: "B" }], label: "Files", labels: words, checked: [], onMove: nothing }, ({ label }) => {
    Element("span", { modifier: treeToggle });
    Element("span", { modifier: treeCheck });
    text(label);
  }),
};
const onPage = (content: Content) => () => CompositionLocalProvider([LocalRouter.provides(router)], content);

/** Contrast themes take every color away, and what is chosen has to be seen there without a look as well. */
const cssOf = (content: Content) => renderToString(content).css.slice(renderToString(nothing).css.length).split(/(?=@layer k\.)/).filter((rule) => !rule.includes("forced-colors")).join("");
const LOOK = /(?:^|[{;])(color|background[\w-]*|border[\w-]*|box-shadow|text-shadow|padding[\w-]*|margin[\w-]*|gap|font[\w-]*|letter-spacing|line-height|animation[\w-]*|transition[\w-]*|opacity):([^;}]+)/g;
/** The field of a code lies see-through over what is drawn, and a picture has the corners of its place. */
const ALLOWED = /^(0|none|0px|-1px|inherit|transparent|text|max\(1rem,16px\)|50%|var\(--k-link,revert\))$/;

describe.each(Object.entries(components))("%s", (_, content) => {
  it("has no look", () => {
    expect([...cssOf(onPage(content)).matchAll(LOOK)].filter(([, , value]) => !ALLOWED.test(value)).map(([, property, value]) => `${property}:${value}`)).toEqual([]);
  });
  it("is taken over from exported HTML without changes", () => {
    const box = document.createElement("div");
    document.body.replaceChildren(box);
    const App = () => Element("main", {}, onPage(content));
    box.innerHTML = renderToString(App).html;
    const kept = [...box.querySelectorAll("*")];
    const app = renderComposable(box, App);
    expect([box.querySelectorAll("*").length, kept.every((el) => box.contains(el))]).toEqual([kept.length, true]);
    app.dispose();
  });
});
