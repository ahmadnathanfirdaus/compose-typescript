import { describe, expect, it, vi } from "vitest";
import {
  BasicAvatarGroup, BasicBadgedBox, BasicRating, BasicText, BasicTextField, BasicToggleButton, BasicToggleButtonGroup, Element, StaggeredGrid, floatingLabel, mutableStateOf, ratingFill, renderToString,
  type BasicRatingProps, type Content,
} from "../src/framework.ts";
import { $, all, button, focused, pointer, press, show, useScreen, wait } from "./basic-overlay-behavior.ts";

describe("BasicRating", () => {
  useScreen();
  const value = mutableStateOf(0);
  const Stars = (more: Partial<BasicRatingProps> = {}): Content => () =>
    BasicRating({ label: "Food", value: value.value, onValueChange: (next) => { value.value = next; }, ...more }, ({ fill }) => BasicText(String(fill)));
  const inputs = () => all("input") as HTMLInputElement[];
  const marks = () => all("fieldset span").filter((x) => !x.children.length).map((x) => x.textContent).join(" ");

  it("is a picture with a name when it only shows something, to the half", () => {
    const { html } = renderToString(Stars({ value: 3.4, onValueChange: undefined }));
    expect(html).toMatch(/^<span role="img" aria-label="Food: 3.4 of 5">/);
    expect(html.match(/>([\d.]+)</g)!.join("")).toBe(">1<>1<>1<>0.5<>0<");
  });

  it("is a group of radio buttons when it can be given", () => {
    const { html } = renderToString(Stars({ value: 2, name: "food", required: true }));
    expect(html).toMatch(/^<fieldset aria-label="Food">/);
    expect(html.match(/<input [^>]*type="radio" name="food"[^>]*aria-label="\d of 5"/g)).toHaveLength(5);
    const named = renderToString(Stars({ heading: () => Element("legend", { text: "Food" }) })).html;
    expect(named).toMatch(/^<fieldset><legend>Food<\/legend>/);
  });

  it("changes with a press, and halves have a choice of their own", () => {
    value.value = 0;
    show(Stars({ step: 0.5 }));
    expect(inputs().map((x) => x.value)).toEqual(["0.5", "1", "1.5", "2", "2.5", "3", "3.5", "4", "4.5", "5"]);
    inputs()[4].click();
    expect(value.value).toBe(2.5);
    press(document.body, "Shift");
    expect(marks()).toBe("1 1 0.5 0 0");
  });

  it("can be taken back when it is clearable", () => {
    vi.useFakeTimers();
    value.value = 3;
    show(Stars({ clearable: true }));
    inputs()[2].click();
    wait(0);
    expect(value.value).toBe(0);
    expect(inputs().some((x) => x.checked)).toBe(false);
    inputs()[3].click();
    wait(0);
    expect(value.value).toBe(4);
    expect(press(inputs()[1], " ").defaultPrevented).toBe(false);
    expect(press(inputs()[3], " ").defaultPrevented).toBe(true);
    expect(value.value).toBe(0);
  });

  it("tells what the mouse is over, for a preview", () => {
    const onHoverChange = vi.fn();
    show(Stars({ onHoverChange }));
    pointer(all("label")[1], "move");
    pointer(all("label")[1], "move");
    pointer(all("label")[3], "move", { pointerType: "touch" });
    all("fieldset>div")[0].dispatchEvent(new PointerEvent("pointerleave"));
    expect(onHoverChange.mock.calls).toEqual([[2], [null]]);
    expect([ratingFill(3.4, 4, 0.5), ratingFill(3.3, 4, 0.1), ratingFill(2, 4), ratingFill(9, 4)]).toEqual([0.5, 0.3, 0, 1]);
  });
});

describe("BasicToggleButtonGroup", () => {
  useScreen();
  const chosen = mutableStateOf("left");
  const Group = (selection: "single" | "multiple"): Content => () => BasicToggleButtonGroup({ label: "Alignment", selection }, () => {
    for (const side of ["left", "center", "right"]) BasicToggleButton({ checked: chosen.value === side, onCheckedChange: (on) => { chosen.value = on ? side : ""; } }, () => BasicText(side));
  });

  it("one choice is a radio group, where the arrow keys choose and a second press changes nothing", () => {
    chosen.value = "left";
    show(Group("single"));
    expect([$("[aria-label=Alignment]").getAttribute("role"), all("[role=radio]").map((x) => x.getAttribute("aria-checked")).join(), all("[aria-pressed]").length]).toEqual(["radiogroup", "true,false,false", 0]);
    button("left").focus();
    press(document.activeElement!, "ArrowRight");
    expect([chosen.value, focused()]).toEqual(["center", "center"]);
    button("center").click();
    expect(chosen.value).toBe("center");
  });

  it("several choices are buttons that stay pressed, and can all be off", () => {
    chosen.value = "left";
    show(Group("multiple"));
    expect([$("[aria-label=Alignment]").getAttribute("role"), all("[aria-pressed]").map((x) => x.getAttribute("aria-pressed")).join()]).toEqual(["group", "true,false,false"]);
    button("left").focus();
    press(document.activeElement!, "ArrowRight");
    expect([chosen.value, focused()]).toEqual(["left", "center"]);
    button("left").click();
    expect(chosen.value).toBe("");
  });
});

describe("BasicAvatarGroup", () => {
  const texts = (count: number, max: number, total?: number) => {
    const { html } = renderToString(() => BasicAvatarGroup({ label: "Members", count, max, total, more: (rest) => BasicText(`+${rest}`) }, (i) => BasicText(String(i))));
    expect(html).toMatch(/^<ul [^>]*role="list" aria-label="Members">/);
    return [...html.matchAll(/>([+\d]+)</g)].map(([, text]) => text).join(" ");
  };
  it("shows as many as fit, and how many there are besides", () => {
    expect(texts(3, 4)).toBe("0 1 2");
    expect(texts(5, 4)).toBe("0 1 2 3 4");
    expect(texts(6, 4)).toBe("0 1 2 3 +2");
    expect(texts(3, 4, 40)).toBe("0 1 2 +37");
  });
});

describe("places that CSS finds alone", () => {
  it("BasicBadgedBox goes to every corner, and follows the reading direction", () => {
    const css = (p: Partial<Parameters<typeof BasicBadgedBox>[0]>) => renderToString(() => BasicBadgedBox({ badge: () => BasicText("3"), overlap: 4, ...p }, () => BasicText("a"))).css;
    expect(css({})).toMatch(/inset-block-end:calc\(100% - 4px\)[\s\S]*inset-inline-start:calc\(100% - 4px\)/);
    expect(css({ vertical: "bottom", horizontal: "start" })).toMatch(/inset-block-start:calc\(100% - 4px\)[\s\S]*inset-inline-end:calc\(100% - 4px\)/);
    expect(css({ grows: "center", overlap: "14%" })).toMatch(/inset-block-start:14%[\s\S]*inset-inline-end:14%/);
    // Or "99+" would be as narrow as the point that it is on.
    expect(css({ grows: "center" })).toContain("grid-template-columns:max-content");
  });

  it("StaggeredGrid is a list in CSS columns, also per screen width", () => {
    const { html, css } = renderToString(() => StaggeredGrid({ items: ["a", "b"], columns: { base: 1, md: 3 }, gap: 12, label: "Photos" }, (text, i) => BasicText(`${i}${text}`)));
    expect(html).toMatch(/<ul [^>]*role="list" aria-label="Photos"><li [^>]*><span[^>]*>0a<\/span><\/li><li [^>]*><span[^>]*>1b<\/span><\/li><\/ul>/);
    expect(css).toContain("column-count:1");
    expect(css).toMatch(/@media[^{]*\{[^{}]*\{column-count:3\}/);
    expect(renderToString(() => StaggeredGrid({ items: [], minColumnWidth: 200 }, () => {})).css).toContain("column-width:200px");
  });

  it("floatingLabel() does not take what a form sends along for a text", () => {
    expect(renderToString(() => Element("div", { modifier: floatingLabel() })).css).toContain("[data-k-float]:has(:is(input:not([type=hidden]),textarea):not(:placeholder-shown))");
  });
  it("floatingLabel() marks the box, and says when it has to be up", () => {
    const html = (isUp?: boolean) => renderToString(() => Element("div", { modifier: floatingLabel(isUp) }, () => BasicTextField({ label: "Name", value: "", onValueChange: () => {}, placeholder: " " }))).html;
    expect(html()).toContain('data-k-float=""');
    expect(html(true)).toContain('data-k-float="up"');
  });
});
