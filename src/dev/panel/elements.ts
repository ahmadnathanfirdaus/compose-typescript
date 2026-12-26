type Child = Node | string | null | undefined | false;
type Listeners = { [K in keyof HTMLElementEventMap]?: (event: HTMLElementEventMap[K]) => void };
export interface Properties {
  [attribute: `aria-${string}` | `data-${string}`]: string | number | boolean | null | undefined;
  class?: string;
  id?: string;
  role?: string;
  type?: string;
  title?: string;
  href?: string;
  value?: string;
  tabindex?: number;
  placeholder?: string;
  hidden?: boolean;
  disabled?: boolean;
  spellcheck?: string;
  autocomplete?: string;
  inputmode?: string;
  popover?: string;
  colspan?: number;
  open?: boolean;
  scope?: string;
  on?: Listeners;
}

/** Plain elements, not composables: see the comment in panel.ts. */
export const el = <K extends keyof HTMLElementTagNameMap>(tag: K, { on, value, ...attributes }: Properties = {}, ...content: Child[]): HTMLElementTagNameMap[K] => {
  const element = document.createElement(tag);
  for (const [name, given] of Object.entries(attributes)) {
    // For aria-*, "false" says something. Any other attribute is there or not.
    if (given == null || (given === false && !name.startsWith("aria-"))) continue;
    element.setAttribute(name, given === true && !name.startsWith("aria-") ? "" : String(given));
  }
  element.append(...content.filter((child): child is Node | string => child != null && child !== false));
  // After the content, because a <select> only takes the value of an <option> that is there.
  if (value !== undefined) (element as unknown as HTMLInputElement).value = value;
  for (const [type, listener] of Object.entries(on ?? {})) element.addEventListener(type, listener as EventListener);
  return element;
};

export const button = (label: string, onClick: () => void, properties: Properties = {}, ...content: Child[]): HTMLButtonElement =>
  el("button", { type: "button", ...properties, on: { click: onClick } }, ...(content.length ? content : [label]));

const ICONS = {
  pick: "M7.5 14H4.5A1.5 1.5 0 0 1 3 12.5v-8A1.5 1.5 0 0 1 4.5 3h8A1.5 1.5 0 0 1 14 4.5v3M8.5 8.5l6 2-2.6 1.4L10.5 14.5z",
  right: "M4 3h8a1.5 1.5 0 0 1 1.5 1.5v7A1.5 1.5 0 0 1 12 13H4a1.5 1.5 0 0 1-1.5-1.5v-7A1.5 1.5 0 0 1 4 3zM9.5 3v10",
  left: "M4 3h8a1.5 1.5 0 0 1 1.5 1.5v7A1.5 1.5 0 0 1 12 13H4a1.5 1.5 0 0 1-1.5-1.5v-7A1.5 1.5 0 0 1 4 3zM6.5 3v10",
  bottom: "M4 3h8a1.5 1.5 0 0 1 1.5 1.5v7A1.5 1.5 0 0 1 12 13H4a1.5 1.5 0 0 1-1.5-1.5v-7A1.5 1.5 0 0 1 4 3zM2.5 9h11",
  close: "M4 4l8 8M12 4l-8 8",
  arrow: "M6 4l4 4-4 4",
  layers: "M8 2.5l5.5 3L8 8.5 2.5 5.5zM2.5 8.25L8 11.25l5.5-3M2.5 11L8 14l5.5-3",
} as const;

export const icon = (name: keyof typeof ICONS): SVGSVGElement => {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  for (const [key, value] of Object.entries({ viewBox: "0 0 16 16", "aria-hidden": "true", class: `icon ${name}` })) svg.setAttribute(key, value);
  const path = svg.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "path"));
  path.setAttribute("d", ICONS[name]);
  return svg;
};

const focusedIn = (parent: HTMLElement): Element | null => {
  const { activeElement } = parent.getRootNode() as ShadowRoot | Document;
  return activeElement && parent.contains(activeElement) ? activeElement : null;
};

/** Puts new content in place of the old, without taking the focus away from what is still there under the same `data-id`. */
export const refill = (parent: HTMLElement, ...content: Child[]): void => {
  const before = focusedIn(parent);
  const id = before?.getAttribute("data-id");
  const caret = before instanceof HTMLInputElement && before.type === "text" ? [before.selectionStart, before.selectionEnd] : null;
  parent.replaceChildren(...content.filter((child): child is Node | string => child != null && child !== false));
  if (!id) return;
  const after = parent.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`);
  after?.focus({ preventScroll: true });
  if (caret && after instanceof HTMLInputElement) after.setSelectionRange(caret[0], caret[1]);
};

/** Somebody has started to change a value here, so it must not be drawn again. */
export const isTyping = (parent: HTMLElement): boolean => {
  const field = focusedIn(parent);
  return field instanceof HTMLInputElement && field.type === "text" && field.value !== field.defaultValue;
};
