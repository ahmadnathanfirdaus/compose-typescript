/**
 * HTML attributes per tag, so TypeScript checks Element("video", { attrs: { ... } }).
 * Tags without specific attributes still accept the global ones.
 */
type Value = string | number | boolean | null | undefined;
type Flag = boolean | null | undefined;
type Text = string | null | undefined;
type Num = number | string | null | undefined;

export interface GlobalAttributes {
  [custom: `data-${string}`]: Value;
  [aria: `aria-${string}`]: Value;
  id?: Text; title?: Text; lang?: Text; dir?: "ltr" | "rtl" | "auto"; role?: Text;
  hidden?: Flag; inert?: Flag; tabindex?: Num; accesskey?: Text; draggable?: "true" | "false";
  contenteditable?: "true" | "false" | "plaintext-only"; spellcheck?: "true" | "false"; translate?: "yes" | "no";
  popover?: "auto" | "manual"; slot?: Text; part?: Text; itemscope?: Flag; itemtype?: Text; itemprop?: Text;
}

type Loading = "lazy" | "eager";
type Priority = "high" | "low" | "auto" | null;
type Referrer = "no-referrer" | "origin" | "same-origin" | "strict-origin" | "strict-origin-when-cross-origin" | "unsafe-url";
interface Media {
  src?: Text; controls?: Flag; autoplay?: Flag; loop?: Flag; muted?: Flag;
  preload?: "none" | "metadata" | "auto"; crossorigin?: "anonymous" | "use-credentials";
}
interface Cell { colspan?: Num; rowspan?: Num; headers?: Text }
interface Submitter {
  formaction?: Text; formmethod?: "get" | "post" | "dialog"; formnovalidate?: Flag; formtarget?: Text;
  popovertarget?: Text; popovertargetaction?: "toggle" | "show" | "hide";
}
interface Control { name?: Text; disabled?: Flag; required?: Flag; form?: Text; autocomplete?: Text; autofocus?: Flag }

interface TagAttributes {
  a: { href?: Text; target?: Text; rel?: Text; download?: Text | true; hreflang?: Text; type?: Text; referrerpolicy?: Referrer };
  area: { alt?: Text; coords?: Text; shape?: "rect" | "circle" | "poly" | "default"; href?: Text; target?: Text; rel?: Text };
  audio: Media;
  blockquote: { cite?: Text };
  button: Submitter & { type?: "button" | "submit" | "reset"; name?: Text; value?: Text; disabled?: Flag; form?: Text; autofocus?: Flag };
  canvas: { width?: Num; height?: Num };
  col: { span?: Num };
  colgroup: { span?: Num };
  data: { value?: Text };
  del: { cite?: Text; datetime?: Text };
  details: { open?: Flag; name?: Text };
  dialog: { open?: Flag };
  embed: { src?: Text; type?: Text; width?: Num; height?: Num };
  fieldset: { disabled?: Flag; name?: Text; form?: Text };
  form: {
    action?: Text; method?: "get" | "post" | "dialog"; enctype?: Text; novalidate?: Flag; name?: Text; target?: Text; autocomplete?: "on" | "off";
  };
  iframe: {
    src?: Text; srcdoc?: Text; name?: Text; width?: Num; height?: Num; loading?: Loading; allow?: Text; allowfullscreen?: Flag;
    sandbox?: Text; referrerpolicy?: Referrer;
  };
  img: {
    src?: Text; alt?: Text; srcset?: Text; sizes?: Text; width?: Num; height?: Num; loading?: Loading; decoding?: "sync" | "async" | "auto";
    fetchpriority?: Priority; crossorigin?: "anonymous" | "use-credentials"; referrerpolicy?: Referrer; usemap?: Text;
  };
  input: Control & Submitter & {
    type?: Text; value?: Text; checked?: Flag; placeholder?: Text; min?: Num; max?: Num; step?: Num; minlength?: Num; maxlength?: Num;
    pattern?: Text; readonly?: Flag; multiple?: Flag; accept?: Text; capture?: Text; list?: Text; size?: Num; src?: Text; alt?: Text;
    inputmode?: "none" | "text" | "decimal" | "numeric" | "tel" | "search" | "email" | "url"; enterkeyhint?: Text;
  };
  ins: { cite?: Text; datetime?: Text };
  label: { for?: Text };
  li: { value?: Num };
  map: { name?: Text };
  meter: { value?: Num; min?: Num; max?: Num; low?: Num; high?: Num; optimum?: Num };
  object: { data?: Text; type?: Text; width?: Num; height?: Num; name?: Text };
  ol: { reversed?: Flag; start?: Num; type?: "1" | "a" | "A" | "i" | "I" };
  optgroup: { label?: Text; disabled?: Flag };
  option: { value?: Text; label?: Text; disabled?: Flag; selected?: Flag };
  output: { for?: Text; form?: Text; name?: Text };
  progress: { value?: Num; max?: Num };
  q: { cite?: Text };
  select: Control & { multiple?: Flag; size?: Num };
  source: { src?: Text; srcset?: Text; sizes?: Text; media?: Text; type?: Text; width?: Num; height?: Num };
  td: Cell;
  textarea: Control & { rows?: Num; cols?: Num; placeholder?: Text; readonly?: Flag; minlength?: Num; maxlength?: Num; wrap?: "hard" | "soft" };
  th: Cell & { scope?: "col" | "row" | "colgroup" | "rowgroup"; abbr?: Text };
  time: { datetime?: Text };
  track: { src?: Text; kind?: "subtitles" | "captions" | "descriptions" | "chapters" | "metadata"; srclang?: Text; label?: Text; default?: Flag };
  video: Media & { poster?: Text; width?: Num; height?: Num; playsinline?: Flag };
}

/** Known HTML or SVG tag names. */
export type TagName = keyof HTMLElementTagNameMap | keyof SVGElementTagNameMap;

export type ElementOf<T extends TagName> =
  T extends keyof HTMLElementTagNameMap ? HTMLElementTagNameMap[T]
  : T extends keyof SVGElementTagNameMap ? SVGElementTagNameMap[T]
  : Element;

/** SVG has hundreds of attributes, so names are left open for SVG tags. */
export type AttributesOf<T extends TagName> = GlobalAttributes & (
  T extends keyof TagAttributes ? TagAttributes[T]
  : T extends keyof HTMLElementTagNameMap ? {}
  : Record<string, Value>
);

export type EventsOf<T extends TagName> = {
  [E in keyof HTMLElementEventMap]?: (event: HTMLElementEventMap[E] & { readonly currentTarget: ElementOf<T> }) => void;
};
