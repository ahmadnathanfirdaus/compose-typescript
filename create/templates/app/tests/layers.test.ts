import { expect, test } from "vitest";

const sources = import.meta.glob<string>("../src/**/*.ts", { query: "?raw", import: "default", eager: true });
const importsOf = (file: string) => [...sources[file].matchAll(/from "([^"]+)"/g)].map(([, from]) => from);
/** What the files of a layer import and should not know about. */
const forbidden = (layer: string, isForbidden: (from: string) => boolean) =>
  Object.keys(sources).filter((file) => file.startsWith(`../src/${layer}/`)).flatMap((file) => importsOf(file).filter(isForbidden).map((from) => `${file} imports ${from}`));

test("domain imports nothing from outside", () => {
  expect(forbidden("domain", (from) => !from.startsWith("./"))).toEqual([]);
});

test("data does not know the pages", () => {
  expect(forbidden("data", (from) => /\/(presentation|di)\//.test(from))).toEqual([]);
});

test("presentation does not know where data comes from", () => {
  expect(forbidden("presentation", (from) => /\/data\//.test(from))).toEqual([]);
});
