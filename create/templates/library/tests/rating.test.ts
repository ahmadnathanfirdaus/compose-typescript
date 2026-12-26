import { BasicText, flushSync, mutableStateOf, renderToString } from "compose-typescript";
import { renderWithRouter } from "compose-typescript/testing";
import { expect, test } from "vitest";
import { Rating, type RatingProps, type StarState } from "../src/index.ts";

const Mark = ({ isOn }: StarState) => BasicText(isOn ? "x" : "-");
const show = (props: Partial<RatingProps> = {}) => {
  const value = mutableStateOf(2);
  const screen = renderWithRouter(() => {
    for (const label of ["First", "Second"]) Rating({ label, value: value.value, onValueChange: (next) => (value.value = next), ...props }, Mark);
  });
  const ratings = [...screen.container.querySelectorAll("fieldset")];
  return {
    value, screen,
    marks: () => ratings.map((rating) => rating.textContent),
    star: (rating: number, star: number) => ratings[rating].querySelectorAll("label")[star - 1],
  };
};

test("shows the value, and tells the app about another one", () => {
  const { value, screen, marks, star } = show();
  expect(marks()).toEqual(["xx---", "xx---"]);
  star(0, 4).click();
  flushSync();
  expect([value.value, marks()]).toEqual([4, ["xxxx-", "xxxx-"]]);
  screen.dispose();
});

test("the mouse shows what a click would give, in this rating alone", () => {
  const { screen, marks, star } = show();
  star(1, 5).dispatchEvent(new PointerEvent("pointerenter", { pointerType: "mouse" }));
  flushSync();
  expect(marks()).toEqual(["xx---", "xxxxx"]);
  star(1, 5).closest("fieldset")!.dispatchEvent(new PointerEvent("pointerleave"));
  flushSync();
  expect(marks()).toEqual(["xx---", "xx---"]);
  screen.dispose();
});

test("has names for screen readers, in the language of the app", () => {
  const { screen } = show({ max: 3, describe: (value) => `${value} Sterne` });
  expect([...screen.container.querySelectorAll("input")].slice(0, 3).map((input) => input.getAttribute("aria-label"))).toEqual(["1 Sterne", "2 Sterne", "3 Sterne"]);
  screen.dispose();
});

test("can be exported to HTML, and brings its colors", () => {
  const { html, css } = renderToString(() => Rating({ label: "Rating", value: 3, onValueChange: () => {} }));
  expect(html.match(/type="radio"/g)).toHaveLength(5);
  expect(css).toContain("--rating-colors-star:");
});
