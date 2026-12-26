import { expect, it } from "vitest";
import { Element, flushSync, mutableStateOf, renderComposable } from "../src/framework.ts";

it("a select with groups shows its value, also when the options come later", () => {
  const box = document.createElement("div");
  const fruits = mutableStateOf(["apple", "mango"]);
  const app = renderComposable(box, () => Element("select", { value: "mango" }, () => {
    Element("optgroup", { attrs: { label: "Fruit" } }, () => {
      for (const name of fruits.value) Element("option", { attrs: { value: name }, text: name });
    });
  }));
  const select = box.querySelector("select")!;
  expect(select.value).toBe("mango");
  fruits.value = ["apple"];
  flushSync();
  fruits.value = ["apple", "banana", "mango"];
  flushSync();
  expect(select.value).toBe("mango");
  app.dispose();
});
