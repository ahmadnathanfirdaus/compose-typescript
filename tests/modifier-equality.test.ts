import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AnchoredDraggableState, Box, BringIntoViewRequester, FocusRequester, Modifier, MutableInteractionSource, ScrollState, anchoredDraggable, basicMarquee,
  combinedClickable, drawBehind, draggable, draggable2D, flushSync, focusGroup, focusProperties, mutableStateOf, nestedScroll, onFocusChanged,
  onGloballyPositioned, onKeyEvent, onPreviewKeyEvent, onSizeChanged, renderComposable, selectable, selectableGroup, toggleable, transformable,
  triStateToggleable, type Composition,
} from "../src/framework.ts";

let app: Composition | undefined;
afterEach(() => app?.dispose());

const [f, g] = [() => {}, () => {}];
const [focus, view, scroll, source] = [new FocusRequester(), new BringIntoViewRequester(), new ScrollState(), new MutableInteractionSource()];
const anchored = new AnchoredDraggableState({ initialValue: "a", anchors: { a: 0, b: 9 } });
const layer = () => ({ alpha: 1 });

/** Each builds a new chain from the same callback. */
const chains: Record<string, (callback: () => void) => typeof Modifier> = {
  clickable: (c) => Modifier.clickable(c, { interactionSource: source }),
  combinedClickable: (c) => combinedClickable({ onClick: f, onLongClick: c, onDoubleClick: f }),
  toggleable: (c) => toggleable({ value: true, onValueChange: c }),
  triStateToggleable: (c) => triStateToggleable({ state: "on", onClick: c }),
  selectable: (c) => selectable({ selected: true, onClick: c }),
  draggable: (c) => draggable({ orientation: "horizontal", onDelta: c }),
  draggable2D: (c) => draggable2D({ onDelta: f, onDragStopped: c }),
  transformable: (c) => transformable({ onTransform: c }),
  nestedScroll: (c) => nestedScroll({ onPostScroll: c }),
  onSizeChanged: (c) => onSizeChanged(c),
  onGloballyPositioned: (c) => onGloballyPositioned(c),
  onFocusChanged: (c) => onFocusChanged(c),
  onKeyEvent: (c) => onKeyEvent(c),
  onPreviewKeyEvent: (c) => onPreviewKeyEvent(c),
  drawBehind: (c) => drawBehind(c),
  graphicsLayer: (c) => Modifier.graphicsLayer(c === f ? layer : () => ({ alpha: 1 })),
};

describe("chains built from the same callbacks", () => {
  it.each(Object.entries(chains))("%s", (_name, build) => {
    expect(build(f).equals(build(f))).toBe(true);
    expect(build(f).equals(build(g))).toBe(false);
  });

  it("without a callback, or with an object that is the same", () => {
    const build = () => Modifier.focusRequester(focus).bringIntoViewRequester(view).verticalScroll(scroll).then(focusProperties({ next: focus }))
      .then(focusGroup({ wrap: false })).then(selectableGroup({ label: "x" })).then(basicMarquee({ velocity: 9 }))
      .then(anchoredDraggable(anchored, { orientation: "vertical" }));
    expect(build().equals(build())).toBe(true);
  });

  it("differ when an option differs", () => {
    expect(toggleable({ value: true, onValueChange: f }).equals(toggleable({ value: false, onValueChange: f }))).toBe(false);
    expect(draggable({ orientation: "horizontal", onDelta: f }).equals(draggable({ orientation: "horizontal", onDelta: f, reverseDirection: true }))).toBe(false);
  });

  it("stay equal while an animation moves on, and a skipped element still follows", async () => {
    const [x, other] = [mutableStateOf(0), mutableStateOf(0)];
    const follow = () => ({ translationX: x.value });
    const before = Modifier.graphicsLayer(follow);
    const inner = vi.fn();
    const Inner = (p: { modifier: typeof Modifier }) => {
      inner();
      Box(p);
    };
    const box = document.createElement("div");
    app = renderComposable(box, () => {
      void other.value;
      Inner({ modifier: Modifier.graphicsLayer(follow) });
    });
    x.value = 5;
    expect(before.equals(Modifier.graphicsLayer(follow))).toBe(true);
    other.value = 1;
    flushSync();
    await Promise.resolve();
    expect(inner).toHaveBeenCalledOnce();
    expect((box.firstElementChild as HTMLElement).style.transform).toBe("translate(5px,0px)");
  });
});

it("the callback of the last run is used, also by handlers shared between chains", () => {
  const [mode, log] = [mutableStateOf("a"), [] as string[]];
  const box = document.createElement("div");
  app = renderComposable(box, () => {
    const now = mode.value;
    Box({ modifier: Modifier.clickable(() => log.push(`plain ${now}`)) });
    Box({ modifier: combinedClickable({ onClick: () => log.push(`combined ${now}`) }) });
    Box({ modifier: toggleable({ value: now === "a", onValueChange: (v) => log.push(`toggle ${v}`) }) });
  });
  const clickAll = () => { for (const el of [...box.children] as HTMLElement[]) el.click(); };
  clickAll();
  mode.value = "b";
  flushSync();
  clickAll();
  expect(log).toEqual(["plain a", "combined a", "toggle false", "plain b", "combined b", "toggle true"]);
});
