import { afterEach, describe, expect, it } from "vitest";
import { flushSync, initialsOf, numberOfName, renderComposable, type Composition } from "../src/framework.ts";
import { Avatar, AvatarGroup, type AvatarGroupProps, type AvatarProps } from "../src/ui/index.ts";

let app: Composition | undefined;
afterEach(() => app?.dispose());
const show = (content: () => void): HTMLElement => {
  const box = document.createElement("div");
  app = renderComposable(box, content);
  return box;
};

describe("initialsOf()", () => {
  it.each([
    ["Ana Maria Putri", "AP"], ["budi", "B"], ["Jean-Luc Picard", "JP"], ["élodie Ünal", "ÉÜ"], ["e\u0301lodie", "É"], ["Нина Петрова", "НП"], ["Dr. (Ani) Wijaya", "DW"], ["(Ani)", "A"],
    ["budi.santoso@x.com", "BS"], ["O'Brien", "O"], ["3 Idiots", "3I"],
    ["山田 太郎", "山"], ["王小明", "王"], ["김민준", "김"], ["محمد علي", "م\u200Cع"], ["เอก ชัย", "อชั"], ["कृष्ण शर्मा", "कृश"], ["क्षितिज", "क्षि"], ["ნინო ბერიძე", "ნბ"],
    ["🌟 Budi", "B"], ["👩‍👩‍👧", "👩‍👩‍👧"], ["🇮🇩", "🇮🇩"], ["", ""], ["  ", ""], ["--", ""],
  ])("%s is %s", (name, initials) => expect(initialsOf(name)).toBe(initials));
  it("one letter for small circles", () => expect(initialsOf("Ana Putri", 1)).toBe("A"));
  it("the number of a name does not change", () => {
    expect(numberOfName(" ana PUTRI", 12)).toBe(numberOfName("Ana Putri", 12));
    const names = Array.from({ length: 1200 }, (_, i) => `Person ${i}`);
    const counts = names.reduce((all, name) => { all[numberOfName(name, 12)]++; return all; }, Array<number>(12).fill(0));
    expect(Math.min(...counts)).toBeGreaterThan(60);
  });
});

describe("Avatar", () => {
  const draw = (p: AvatarProps) => show(() => Avatar(p)).firstElementChild!;

  it("is one picture with a name and a status", () => {
    const avatar = draw({ name: "Ana Putri", status: "busy" });
    expect([avatar.getAttribute("role"), avatar.getAttribute("aria-label"), avatar.textContent]).toEqual(["img", "Ana Putri, busy", "AP"]);
  });
  it("says nothing next to the name, but for the status", () => {
    expect(draw({ name: "Ana", decorative: true }).getAttribute("aria-hidden")).toBe("true");
    app!.dispose();
    expect(draw({ name: "Ana", decorative: true, status: "away", labels: { away: "abwesend" } }).getAttribute("aria-label")).toBe("abwesend");
  });
  it("shows the initials until the picture is there, and again when it fails", () => {
    const avatar = draw({ name: "Ana Putri", src: "/a.jpg" });
    const picture = avatar.querySelector("img")!;
    expect([avatar.textContent, picture.alt]).toEqual(["AP", ""]);
    picture.dispatchEvent(new Event("load"));
    flushSync();
    expect(avatar.textContent).toBe("");
    picture.dispatchEvent(new Event("error"));
    flushSync();
    expect([avatar.textContent, avatar.querySelector("img")]).toEqual(["AP", null]);
  });
  it("shows a person without a name", () => expect(draw({ name: "" }).querySelector("svg")).not.toBeNull());
});

describe("AvatarGroup", () => {
  const people = (count: number) => Array.from({ length: count }, (_, i) => ({ name: `Person ${i + 1}` }));
  const draw = (p: Partial<AvatarGroupProps>) => [...show(() => AvatarGroup({ label: "Team", avatars: people(6), ...p })).querySelectorAll("li")];

  it("names those that are not shown", () => {
    const items = draw({ max: 4 });
    expect(items.length).toBe(5);
    expect(items[4].textContent).toBe("+22 more: Person 5, Person 6");
  });
  it("shows the last one instead of a +1", () => expect(draw({ max: 5 }).length).toBe(6));
  it("knows how many there are when it does not have all of them", () => {
    expect(draw({ max: 5, total: 40 })[5].textContent).toBe("+3535 more: Person 6, ...");
  });
  it("can open the rest", () => {
    let pressed = 0;
    const button = draw({ max: 2, onMoreClick: () => { pressed++; } })[2].querySelector("button")!;
    button.click();
    expect([pressed, button.getAttribute("aria-label")]).toEqual([1, "4 more: Person 3, Person 4, Person 5, Person 6"]);
  });
});
