export type HostNode = object;

/** Handle to the real element, set once it exists. Always null during HTML export. */
export interface ElementRef<E extends Element = HTMLElement> {
  current: E | null;
}

/**
 * Behavior a modifier adds to the real element, e.g. an observer or a gesture. Runs after the element is on the page,
 * never during HTML export. `setup` runs again only when `key` changes; `read()` always gives the latest value.
 */
export interface Attachment<T = any> {
  /** Unique per kind of behavior; the last one with the same name wins. */
  name: string;
  key?: unknown;
  value: T;
  setup: (element: HTMLElement, read: () => T) => (() => void) | void;
}

export interface HostProps {
  attrs?: Record<string, string | number | boolean | null | undefined>;
  /** Atomic classes, already registered with their CSS declarations. */
  classes?: string[];
  style?: Record<string, string>;
  /** Text content. Must not be combined with children. */
  text?: string;
  /** Input value controlled by state. */
  value?: string;
  checked?: boolean;
  ref?: ElementRef<any>;
  on?: Record<string, ((event: any) => void) | undefined>;
  attachments?: Attachment[];
}

/** Render target. There are two: the browser DOM and an HTML string for export. */
export interface Host {
  /** false during export: effects do not run. */
  readonly interactive: boolean;
  create(tag: string, parent: HostNode): HostNode;
  update(node: HostNode, props: HostProps): void;
  place(parent: HostNode, children: HostNode[]): void;
}
