import type { Group } from "../../runtime/composer.ts";
import { peekState } from "../../runtime/state.ts";
import { boxOf } from "./page-marks.ts";
import { definitionFile, isShown, keyOf, nameOf, parentsOf, type Shown } from "./composables.ts";
import { button, el } from "./elements.ts";
import { placeLink } from "./place-link.ts";
import { pointsTo } from "./pointed-groups.ts";
import { localsAt, ownedBy, type Remembered } from "./remembered.ts";
import type { SourcePlaces } from "./source-places.ts";
import { sourceText } from "./source-text.ts";
import { valueLines, type ValueLine, type ValueViewOptions } from "./value-view.ts";

const isPlain = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && Object.getPrototypeOf(value) === Object.prototype;

/** With the names from the code. Arguments with names of their own stand next to each other. */
const argumentLines = (g: Group): ValueLine[] => {
  const { parameters } = g.fn ? sourceText(g.fn) : { parameters: [] };
  return g.args.flatMap((value, i): ValueLine[] => {
    const name = parameters[i];
    if (!name && isPlain(value)) return Object.entries(value).map(([part, partValue]) => ({ id: `arg.${part}`, name: part, value: partValue }));
    return [{ id: `arg${i}`, name: name ?? `argument ${i + 1}`, value }];
  });
};

const rememberedLine = (places: SourcePlaces) => {
  const line = ({ call, by, value, inside }: Remembered, index: number): ValueLine => {
    const found = places.call(call);
    // Without a variable, the function says most: rememberScope().
    const name = found?.variable ?? (by === "remember" ? "(no name)" : by);
    return { id: `${call}#${index}`, name, value, note: by === name ? null : by, link: placeLink(found?.place, { id: `place:${call}#${index}` }), inside: inside.map(line) };
  };
  return line;
};

const section = (title: string, content: HTMLElement, hint?: string | null): HTMLElement =>
  el("section", {}, el("h3", {}, title), content, hint ? el("p", { class: "muted" }, hint) : null);

export interface DetailOptions extends ValueViewOptions {
  places: SourcePlaces;
  shown: Shown;
  onChoose(g: Group): void;
}

/** Everything about one composable: where it is, what it was given, and what it remembers. */
export const composableDetails = (g: Group, options: DetailOptions): HTMLElement[] => {
  const { places, shown, onChoose } = options;
  const [key, box, defined] = [keyOf(g), boxOf(g), definitionFile(g)];
  const call = places.call(String(g.key));
  const definition = defined && g.fn?.name ? places.definition({ file: defined, name: g.fn.name }) : null;
  const parents = [...parentsOf(g)].filter((parent) => isShown(parent, shown === "all" ? "all" : "own", places)).reverse();
  const { remembered, effects, isCut } = ownedBy(g, places);
  const args = argumentLines(g);
  const locals = localsAt(g);

  const crumb = (parent: Group, index: number) =>
    el("li", {}, pointsTo(button(nameOf(parent), () => onChoose(parent), { class: "crumb", "data-id": `parent:${index}` }), () => parent));
  const row = (title: string, ...content: (HTMLElement | string | null)[]) => [el("dt", {}, title), el("dd", {}, ...content)];

  return [
    el("div", { class: "chosen" },
      el("h2", {}, nameOf(g), key !== null && el("span", { class: "key" }, `key=${key}`)),
      box && el("span", { class: "muted" }, `${Math.round(box.right - box.left)} × ${Math.round(box.bottom - box.top)} px`)),
    el("dl", { class: "where" },
      ...row("Called in", placeLink(call?.place, { isWhole: true, id: "called" }) ?? (call === undefined ? "…" : "unknown")),
      ...(definition ? row("Written in", placeLink(definition, { isWhole: true, id: "written" })) : [])),
    ...(parents.length ? [el("nav", { "aria-label": "Parents" }, el("ol", { class: "parents" }, ...parents.map(crumb)))] : []),
    section("Arguments", args.length ? valueLines(args, options) : el("p", { class: "muted" }, "None.")),
    section("State", remembered.length ? valueLines(remembered.map(rememberedLine(places)), options) : el("p", { class: "muted" }, "It remembers nothing."),
      isCut ? "Only the first 100 are shown." : null),
    ...(effects.length ? [section("Effects", valueLines(effects.map(({ call: at, name, keys }, i) => (
      { id: `effect${i}`, name, value: keys.length === 1 ? keys[0] : keys, note: keys.length === 1 ? "key" : "keys", link: placeLink(places.call(at)?.place, { id: `effect:${i}` }) })), options))] : []),
    ...(locals.length ? [section("CompositionLocals", valueLines(locals.map(({ local, holder, isRead, by }, i) => {
      const name = local.madeAt?.stack ? places.local(local.madeAt.stack) : null;
      const change = peekState(holder) ? (next: unknown) => void (holder.value = next) : undefined;
      return { id: `local${i}`, name: name ?? "(no name)", value: holder.value, change, note: isRead ? "read here" : `from ${nearestName(by)}` };
    }), options))] : []),
  ];
};

const nearestName = (g: Group): string => {
  const owner = [...parentsOf(g)].find((parent) => parent.fn?.name && parent.fn.name !== "CompositionLocalProvider");
  return owner ? nameOf(owner) : "the page";
};
