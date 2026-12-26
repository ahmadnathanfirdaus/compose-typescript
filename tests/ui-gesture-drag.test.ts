import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  Box, Column, DroppedFiles, DropTargetState, DroppedText, Element as Html, Modifier, ReorderableColumn, ReorderableGrid, Row, dragAndDropSource,
  dragAndDropTarget, dragKind, flushSync, moveItem, mutableStateOf, rememberReorderGroup, renderComposable, renderToString, type Composition,
  type DropEvent, type ReorderTransfer, type ReorderableItemScope,
} from "../src/framework.ts";
import { Text } from "../src/ui/index.ts";
import { nearestInDirection } from "../src/foundation/gesture/drag/direction.ts";
import { edgeSpeed } from "../src/foundation/gesture/drag/scroll-speed.ts";
import { columnsOf, nearestCell, nearestSlot, placesAfterMove, placesAround } from "../src/foundation/gesture/reorder/reorder-geometry.ts";

let app: Composition | undefined;
const { animate } = Element.prototype;
/** What is below the pointer. */
let below: Element | null = null;
beforeEach(() => {
  vi.useFakeTimers();
  Element.prototype.animate = undefined!;
  below = null;
  document.elementFromPoint = () => below;
});
afterEach(() => {
  app?.dispose();
  app = undefined;
  Element.prototype.animate = animate;
  vi.advanceTimersByTime(10_000);
  vi.useRealTimers();
  vi.restoreAllMocks();
});
const mount = (content: () => void) => {
  const box = document.createElement("div");
  document.body.replaceChildren(box);
  app = renderComposable(box, content);
  return box;
};
const pointer = (el: Element, type: string, x = 0, y = 0, pointerType = "mouse") => {
  const e = new PointerEvent(`pointer${type}`, { bubbles: true, cancelable: true, isPrimary: true, pointerId: 1, pointerType, button: 0, clientX: x, clientY: y });
  el.dispatchEvent(e);
  return e;
};
const press = (el: Element, key: string) => {
  const e = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
  el.dispatchEvent(e);
  flushSync();
  return e;
};
const byTag = (tag: string) => document.querySelector<HTMLElement>(`[data-testid=${tag}]`)!;
const placeAt = (el: Element, x: number, y: number, width: number, height: number) => {
  el.getBoundingClientRect = () => ({ left: x, top: y, width, height, right: x + width, bottom: y + height, x, y }) as DOMRect;
  Object.defineProperties(el, {
    offsetLeft: { value: x, configurable: true }, offsetTop: { value: y, configurable: true },
    offsetWidth: { value: width, configurable: true }, offsetHeight: { value: height, configurable: true },
  });
};
const spoken = () => {
  vi.advanceTimersByTime(60);
  return [...document.querySelectorAll("[role=status]")].map((s) => s.textContent).join("");
};
const preview = () => document.querySelector("body > [popover]");

describe("arithmetic", () => {
  it("scrolls faster toward an edge, and not at all in the middle", () => {
    expect([edgeSpeed(500, 0, 1000), edgeSpeed(100, 0, 1000)]).toEqual([0, 0]);
    expect(edgeSpeed(20, 0, 1000)).toBeLessThan(0);
    expect(edgeSpeed(990, 0, 1000)).toBeGreaterThan(edgeSpeed(960, 0, 1000));
    expect(edgeSpeed(5000, 0, 1000)).toBe(edgeSpeed(1000, 0, 1000));
    expect([edgeSpeed(20, 0, 40), edgeSpeed(5, 0, 0)]).toEqual([0, 0]);
  });

  it("goes to the nearest box straight ahead", () => {
    const box = (x: number, y: number) => ({ x, y, width: 10, height: 10 });
    const boxes = [box(100, 0), box(50, 60), box(0, 100), box(-50, 0)];
    expect((["right", "down", "left", "up"] as const).map((d) => nearestInDirection(box(0, 0), boxes, d))).toEqual([0, 2, 3, -1]);
  });

  it("moves items, and knows where each one is shown meanwhile", () => {
    expect([moveItem(["a", "b", "c", "d"], 0, 2), moveItem(["a", "b", "c"], 2, 0)]).toEqual([["b", "c", "a", "d"], ["c", "a", "b"]]);
    expect(placesAfterMove(4, 0, 2)).toEqual([2, 0, 1, 3]);
    expect(placesAround(2, 1)).toEqual([0, 2, 1]);
  });

  it("finds a slot among items of different sizes, whichever slot it has now", () => {
    // Slots start at 0, 110, 320, and 370.
    const slotAt = (start: number) => nearestSlot([100, 200, 40], 10, start);
    expect([-80, 50, 60, 200, 220, 344, 346, 900].map(slotAt)).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
    expect(nearestSlot([], 10, 500)).toBe(0);
  });

  it("finds the cell below the pointer, and counts columns", () => {
    const cells = [0, 1, 2, 3, 4].map((i) => ({ x: (i % 3) * 100, y: Math.floor(i / 3) * 100, width: 90, height: 90 }));
    expect([nearestCell(cells, { x: 150, y: 20 }), nearestCell(cells, { x: 230, y: 180 }), nearestCell([], { x: 0, y: 0 })]).toEqual([1, 4, -1]);
    expect([columnsOf(cells), columnsOf(cells.slice(0, 2)), columnsOf([])]).toEqual([3, 2, 1]);
  });
});

interface Photo { id: number }
const PhotoDrag = dragKind<Photo>("photo");
const SongDrag = dragKind<string>("song");

describe("drag and drop", () => {
  const announcements = {
    instructions: "Space picks it up", pickedUp: (label: string, n: number) => `${label} up, ${n}`, over: (label: string, target: string) => `${label} above ${target}`,
    dropped: (label: string, target: string) => `${label} in ${target}`, cancelled: (label: string) => `${label} back`,
  };
  const setup = (result?: boolean) => {
    const drops: [unknown, DropEvent["kind"]][] = [];
    const [songs, ended, click] = [vi.fn(), vi.fn(), vi.fn()];
    const state = new DropTargetState();
    mount(() => Row(() => {
      Box({ modifier: Modifier.testTag("photo").clickable(click).then(dragAndDropSource({ kind: PhotoDrag, data: { id: 7 }, label: "Beach", announcements, onDragEnded: ended })) }, () => Text("Beach"));
      Box({ modifier: Modifier.testTag("album").then(dragAndDropTarget({ accepts: [PhotoDrag, DroppedFiles], label: "Holiday", state, onDrop: (data, { kind }) => { drops.push([data, kind]); return result; } })) }, () => Text("inside"));
      Box({ modifier: Modifier.testTag("songs").then(dragAndDropTarget({ accepts: SongDrag, onDrop: songs })) });
    }));
    placeAt(byTag("photo"), 0, 0, 50, 50);
    placeAt(byTag("album"), 200, 0, 100, 100);
    placeAt(byTag("songs"), 400, 0, 100, 100);
    return { drops, songs, ended, click, state, photo: byTag("photo"), album: byTag("album") };
  };

  it("drops data of a kind that the target accepts, with a mouse", () => {
    const { drops, ended, state, photo, album, click } = setup();
    pointer(photo, "down", 10, 10);
    pointer(photo, "move", 12, 10);
    expect(preview()).toBeNull();
    pointer(photo, "move", 60, 10);
    expect([preview() !== null, state.isPossible, state.isOver]).toEqual([true, true, false]);
    below = album.firstElementChild;
    pointer(photo, "move", 220, 30);
    expect(state.isOver).toBe(true);
    pointer(photo, "up", 220, 30);
    photo.click();
    expect(drops).toEqual([[{ id: 7 }, PhotoDrag]]);
    expect([ended.mock.calls, click.mock.calls.length, preview(), state.isPossible, state.isOver]).toEqual([[[true]], 0, null, false, false]);
    expect(spoken()).toBe("Beach in Holiday");
  });

  it("ignores targets of another kind, and can be refused or cancelled", () => {
    const { songs, ended, photo, album, state } = setup(false);
    pointer(photo, "down");
    below = byTag("songs");
    pointer(photo, "move", 420, 10);
    pointer(photo, "up", 420, 10);
    expect([songs.mock.calls.length, ended.mock.calls]).toEqual([0, [[false]]]);
    pointer(photo, "down");
    below = album;
    pointer(photo, "move", 220, 10);
    pointer(photo, "up", 220, 10);
    expect(ended.mock.calls.length).toBe(2);
    expect(spoken()).toBe("Beach back");
    pointer(photo, "down");
    pointer(photo, "move", 220, 10);
    expect(press(photo, "Escape").defaultPrevented).toBe(true);
    expect([ended.mock.calls.length, state.isOver, preview()]).toEqual([3, false, null]);
  });

  it("lets a finger scroll, unless it was held still first", () => {
    const { photo } = setup();
    const touchmove = () => {
      const e = new Event("touchmove", { bubbles: true, cancelable: true });
      photo.dispatchEvent(e);
      return e.defaultPrevented;
    };
    pointer(photo, "down", 0, 0, "touch");
    pointer(photo, "move", 0, 30, "touch");
    vi.advanceTimersByTime(1000);
    expect([preview(), touchmove()]).toEqual([null, false]);
    pointer(photo, "up", 0, 30, "touch");
    pointer(photo, "down", 0, 0, "touch");
    vi.advanceTimersByTime(400);
    expect([preview() !== null, touchmove()]).toEqual([true, true]);
    pointer(photo, "cancel", 0, 0, "touch");
    expect(preview()).toBeNull();
  });

  it("works from the keyboard, and says what happens", () => {
    const { drops, photo, state } = setup();
    photo.focus();
    expect(photo.getAttribute("aria-description")).toBe("Space picks it up");
    press(photo, " ");
    expect(spoken()).toBe("Beach up, 1");
    press(photo, "ArrowRight");
    expect([state.isOver, spoken()]).toEqual([true, "Beach above Holiday"]);
    press(photo, " ");
    expect([drops.length, spoken()]).toEqual([1, "Beach in Holiday"]);
    press(photo, " ");
    photo.blur();
    expect([preview(), state.isPossible]).toEqual([null, false]);
  });

  it("takes files from outside, and never lets a near miss replace the page", () => {
    const { drops, album, state } = setup();
    const file = new File(["x"], "a.jpg");
    const drag = (el: Element | Window, type: string, types = ["Files"]) => {
      const e = new Event(type, { bubbles: true, cancelable: true });
      Object.assign(e, { dataTransfer: { types, files: [file], dropEffect: "", getData: () => "" }, clientX: 210, clientY: 10, relatedTarget: null });
      el.dispatchEvent(e);
      return e;
    };
    drag(document.body, "dragenter");
    expect(state.isPossible).toBe(true);
    expect(drag(album, "dragover").defaultPrevented).toBe(true);
    drag(album, "drop");
    expect([drops, state.isPossible]).toEqual([[[[file], DroppedFiles]], false]);
    expect(drag(document.body, "drop").defaultPrevented).toBe(true);
    drag(document.body, "dragenter", ["text/plain"]);
    expect([state.isPossible, drag(album, "dragover", ["text/plain"]).defaultPrevented]).toEqual([false, false]);
    drag(window, "dragleave");
  });

  it("can hand text to other windows, and still gives its own data to targets here", () => {
    const [onDrop, setData] = [vi.fn(), vi.fn()];
    mount(() => Row(() => {
      Box({ modifier: Modifier.testTag("link").then(dragAndDropSource({ kind: SongDrag, data: "song", label: "Song", external: { url: "https://example.com/a" } })) });
      Box({ modifier: Modifier.testTag("target").then(dragAndDropTarget({ accepts: [SongDrag, DroppedText], onDrop: (data, { isFromOutside }) => onDrop(data, isFromOutside) })) });
    }));
    const drag = (tag: string, type: string) => {
      const e = new Event(type, { bubbles: true, cancelable: true });
      byTag(tag).dispatchEvent(Object.assign(e, { dataTransfer: { types: ["text/plain"], setData, dropEffect: "move", getData: () => "x" }, clientX: 0, clientY: 0 }));
    };
    expect(byTag("link").getAttribute("draggable")).toBe("true");
    drag("link", "dragstart");
    expect(setData.mock.calls).toEqual([["text/uri-list", "https://example.com/a"], ["text/plain", "https://example.com/a"]]);
    drag("target", "dragover");
    drag("target", "drop");
    drag("link", "dragend");
    expect(onDrop.mock.calls).toEqual([["song", false]]);
  });
});

describe("reordering", () => {
  const labels = {
    instructions: "Space, then arrows", pickedUp: (item: string, at: number, count: number) => `${item} up ${at}/${count}`,
    moved: (item: string, at: number, count: number, list: string) => `${item} ${at}/${count} ${list}`,
    dropped: (item: string, at: number, _count: number, list: string) => `${item} down ${at} ${list}`, cancelled: (item: string) => `${item} back`,
  };
  const cell = (id: string) => [...document.querySelectorAll<HTMLElement>("li")].find((li) => li.textContent!.startsWith(id))!;
  const order = (ids: string) => [...ids].map((id) => cell(id).style.order).join("");
  /** Rows of 50 px without gaps, from the top left corner of their list. */
  const layOut = (list: Element, x = 0) => {
    placeAt(list, x, 0, 100, 400);
    [...list.children].forEach((li, i) => placeAt(li, x, i * 50, 100, 50));
  };
  const setup = (dragFrom?: "handle") => {
    const items = mutableStateOf(["a", "b", "c", "d"]);
    const onMove = vi.fn((from: number, to: number) => { items.value = moveItem(items.value, from, to); });
    const scopes: Record<string, ReorderableItemScope> = {};
    const box = mount(() => ReorderableColumn({ label: "Songs", items: items.value, itemKey: (i) => i, onMove, labels, dragFrom }, (item, scope) => {
      scopes[item] = scope;
      Text(scope.isDragging ? `${item}!` : item);
      if (dragFrom) Html("span", { modifier: scope.dragHandle(`Move ${item}`) });
    }));
    layOut(box.querySelector("ul")!);
    return { items, onMove, scopes, list: box.querySelector("ul")! };
  };

  it("makes room while dragging, and tells the app once at the end", () => {
    const { items, onMove, scopes } = setup();
    pointer(cell("a"), "down", 10, 10);
    pointer(cell("a"), "move", 10, 60);
    flushSync();
    expect([order("abcd"), scopes.a.isDragging, onMove.mock.calls.length]).toEqual(["1023", true, 0]);
    pointer(cell("a"), "move", 10, 120);
    expect(order("abcd")).toBe("2013");
    pointer(cell("a"), "up", 10, 120);
    expect(onMove.mock.calls).toEqual([[0, 2]]);
    expect([items.value.join(""), order("abcd"), preview(), cell("a").getAttribute("data-k-held")]).toEqual(["bcad", "", null, null]);
  });

  it("puts everything back on Escape", () => {
    const { items, onMove } = setup();
    pointer(cell("d"), "down", 10, 160);
    pointer(cell("d"), "move", 10, 20);
    expect(order("abcd")).toBe("1230");
    press(cell("d"), "Escape");
    expect([items.value.join(""), order("abcd"), onMove.mock.calls.length, spoken()]).toEqual(["abcd", "", 0, "d back"]);
  });

  it("works from the keyboard and keeps the focus", () => {
    const { items } = setup();
    cell("b").focus();
    press(cell("b"), " ");
    expect([spoken(), cell("b").getAttribute("data-k-held")]).toEqual(["b up 2/4", "keyboard"]);
    press(cell("b"), "ArrowDown");
    expect([order("abcd"), spoken()]).toEqual(["0213", "b 3/4 Songs"]);
    press(cell("b"), "End");
    press(cell("b"), "ArrowDown");
    press(cell("b"), " ");
    expect([items.value.join(""), document.activeElement === cell("b"), spoken()]).toEqual(["acdb", true, "b down 4 Songs"]);
    press(cell("b"), " ");
    press(cell("b"), "Home");
    cell("b").blur();
    expect([items.value.join(""), spoken()]).toEqual(["acdb", "b back"]);
  });

  it("only drags from the handle when there is one, and also moves without dragging", () => {
    const { items, scopes, onMove } = setup("handle");
    pointer(cell("a"), "down", 10, 10);
    pointer(cell("a"), "move", 10, 120);
    pointer(cell("a"), "up", 10, 120);
    expect([onMove.mock.calls.length, cell("a").hasAttribute("tabindex")]).toEqual([0, false]);
    const handle = cell("a").querySelector<HTMLElement>("[role=button]")!;
    expect([handle.getAttribute("aria-label"), handle.getAttribute("aria-description")]).toEqual(["Move a", "Space, then arrows"]);
    // A finger does not have to hold a handle first.
    pointer(handle, "down", 10, 10, "touch");
    pointer(handle, "move", 10, 60, "touch");
    pointer(handle, "up", 10, 60, "touch");
    expect(items.value.join("")).toBe("bacd");
    scopes.a.moveTo(99);
    expect(items.value.join("")).toBe("bcda");
  });

  it("works without dragging: press the handle, then the item whose place it takes", () => {
    const { items, onMove } = setup("handle");
    const handle = (id: string) => cell(id).querySelector<HTMLElement>("[role=button]")!;
    const click = (el: Element) => {
      el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
      flushSync();
    };
    click(handle("a"));
    expect([spoken(), cell("a").getAttribute("data-k-held")]).toEqual(["a up 1/4", "keyboard"]);
    click(cell("c"));
    expect([items.value.join(""), spoken()]).toEqual(["bcad", "a down 3 Songs"]);
    click(handle("a"));
    press(handle("a"), "Home");
    press(handle("a"), "Enter");
    expect(items.value.join("")).toBe("abcd");
    click(handle("d"));
    click(document.body);
    expect([items.value.join(""), spoken(), onMove.mock.calls.length]).toEqual(["abcd", "d back", 2]);
  });

  it("copes with a list that changes while something is held", () => {
    const { items, onMove } = setup();
    cell("c").focus();
    press(cell("c"), " ");
    items.value = ["x", "a", "b", "c", "d"];
    flushSync();
    press(cell("c"), "ArrowUp");
    press(cell("c"), " ");
    expect(onMove.mock.calls).toEqual([[3, 1]]);
    cell("d").focus();
    press(cell("d"), " ");
    items.value = ["a", "b"];
    flushSync();
    expect(onMove).toHaveBeenCalledOnce();
  });

  it("moves in all directions in a grid", () => {
    const items = mutableStateOf([..."abcde"]);
    const box = mount(() => ReorderableGrid({ label: "Photos", columns: 3, items: items.value, itemKey: (i) => i, onMove: (from, to) => { items.value = moveItem(items.value, from, to); } }, (i) => Text(i)));
    const list = box.querySelector("ul")!;
    const lay = () => {
      placeAt(list, 0, 0, 300, 200);
      [...list.children].forEach((li, i) => placeAt(li, (i % 3) * 100, Math.floor(i / 3) * 100, 100, 100));
    };
    lay();
    cell("a").focus();
    press(cell("a"), " ");
    press(cell("a"), "ArrowDown");
    press(cell("a"), "ArrowRight");
    press(cell("a"), " ");
    expect(items.value.join("")).toBe("bcdea");
    lay();
    pointer(cell("a"), "down", 150, 150);
    pointer(cell("a"), "move", 150, 50);
    pointer(cell("a"), "up", 150, 50);
    expect(items.value.join("")).toBe("bacde");
  });

  it("moves items to another list of the same group", () => {
    const board = mutableStateOf<Record<string, string[]>>({ todo: ["a", "b"], done: ["x"] });
    const transfers: ReorderTransfer<string>[] = [];
    const box = mount(() => {
      const group = rememberReorderGroup<string>((t) => {
        transfers.push(t);
        const next = { ...board.value, [t.from.list]: board.value[t.from.list].filter((i) => i !== t.item) };
        next[t.to.list] = [...next[t.to.list].slice(0, t.to.index), t.item, ...next[t.to.list].slice(t.to.index)];
        board.value = next;
      });
      Row(() => {
        for (const id of ["todo", "done"]) Column(() => ReorderableColumn({ label: id, listId: id, group, items: board.value[id], itemKey: (i) => i, onMove: () => {}, labels }, (i) => Text(i)));
      });
    });
    const [todo, done] = box.querySelectorAll("ul");
    layOut(todo);
    layOut(done, 200);
    pointer(cell("a"), "down", 10, 10);
    pointer(cell("a"), "move", 210, 80);
    // Room for it, and none left where it came from.
    expect([done.children.length, done.lastElementChild!.getAttribute("aria-hidden"), cell("a").getAttribute("data-k-held")]).toEqual([2, "true", "away"]);
    expect([...done.children].map((li) => (li as HTMLElement).style.order)).toEqual(["0", "1"]);
    pointer(cell("a"), "up", 210, 80);
    expect(transfers).toEqual([{ item: "a", from: { list: "todo", index: 0 }, to: { list: "done", index: 1 } }]);
    expect([todo.textContent, done.textContent]).toEqual(["b", "xa"]);

    layOut(todo);
    layOut(done, 200);
    cell("x").focus();
    press(cell("x"), " ");
    press(cell("x"), "ArrowLeft");
    expect(spoken()).toBe("x 1/2 todo");
    press(cell("x"), " ");
    expect([todo.textContent, done.textContent, document.activeElement === cell("x")]).toEqual(["xb", "a", true]);
  });

  it("exports a plain list", () => {
    const { html } = renderToString(() => ReorderableColumn({ label: "Songs", items: ["a"], itemKey: (i) => i, onMove: () => {} }, (i) => Text(i)));
    expect(html).toMatch(/^<ul[^>]*aria-label="Songs"[^>]*><li[^>]*tabindex="0"[^>]*><span[^>]*>a<\/span><\/li><\/ul>$/);
  });
});
