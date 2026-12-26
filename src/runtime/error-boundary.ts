import type { Host, HostNode } from "../host/types.ts";
import { compose, composeUnlessSame, currentGroup, dispose, emit, nearestNode, slotGroup, takeChild, type Content, type Group } from "./composer.ts";
import { logHandled, tell, type Catcher, type ErrorHandler } from "./failures.ts";
import { sameKeys } from "./remember.ts";

export interface ErrorBoundaryProps {
  /** Shown in place of the content. `retry` composes the content again from scratch. */
  fallback: (error: unknown, retry: () => void) => void;
  /** Called once per error, e.g. to count them. Everything also reaches onError of createApp(). */
  onError?: ErrorHandler;
  /** The content is tried again when one of these changes, e.g. the id of what it shows. */
  resetKeys?: readonly unknown[];
}

/** Stands before a fallback in HTML from the server, so the browser takes over the fallback and not the content. */
const MARK = { tag: "template", attribute: "data-error-boundary" };
/** What the browser host can do on top while it takes over finished HTML. */
interface HydratingHost extends Host {
  isNext?(parent: HostNode, tag: string, attribute: string, value: string): boolean;
  stopHydrating?(parent: HostNode): void;
}

/** The same text on the server and in the browser. What went wrong may be private, so it is only in the log. */
const serverFailure = () => new Error("The server could not show this part.");

class Boundary implements Catcher {
  failure: { error: unknown } | null = null;
  private isRetrying = false;
  private content: Group | null = null;
  props!: ErrorBoundaryProps;
  body!: Content;
  /** The HTML from the server has the fallback, and this is the browser taking it over. */
  private isFromServer = false;

  /** Tells the marks in the HTML apart. */
  private readonly id: string;

  constructor(private readonly group: Group, readonly catchesEffects: boolean) {
    this.id = catchesEffects ? String(group.root.nextId++) : "";
  }

  get onError(): ErrorHandler | undefined {
    return this.props.onError;
  }

  readonly retry = (): void => {
    if (!this.failure || this.group.disposed) return;
    this.isRetrying = true;
    this.group.notify();
  };

  take(error: unknown): void {
    this.failure = { error };
    if (this.content) dispose(this.content);
    this.content = null;
    this.group.children = [];
    this.group.root.markPlacement(this.group);
  }

  update(props: ErrorBoundaryProps, body: Content): void {
    if (this.failure && !sameKeys([...(this.props.resetKeys ?? [])], [...(props.resetKeys ?? [])])) this.isRetrying = true;
    this.props = props;
    this.body = body;
  }

  readonly run = (): void => {
    const { group } = this;
    const { root } = group;
    const host = root.host as HydratingHost;
    if (!this.failure && !this.content && host.isNext?.(nearestNode(group), MARK.tag, MARK.attribute, this.id)) {
      this.failure = { error: serverFailure() };
      this.isFromServer = true;
      // Often it only fails on the server, where there is no window.
      root.afterCommit(this.retry);
    }
    if (!this.failure || this.isRetrying) {
      if (this.isRetrying) host.stopHydrating?.(nearestNode(group));
      this.isRetrying = false;
      const firstId = root.nextId;
      this.content = takeChild(group, "content", true);
      try {
        composeUnlessSame(this.content, this.body, []);
        this.failure = null;
        this.isFromServer = false;
        return;
      } catch (error) {
        // A page that cannot be made fails the build, and is answered with status 500.
        if (!host.interactive && !this.catchesEffects) throw error;
        tell(group, error, "compose", true, this.onError);
        logHandled(error);
        this.isFromServer = false;
        this.take(error);
        // The browser takes over the fallback without trying the content first, so it has to count from here too.
        if (!host.interactive) root.nextId = firstId;
        host.stopHydrating?.(nearestNode(group));
      }
    }
    this.showFallback(host);
  };

  private showFallback({ interactive }: Host): void {
    if (!interactive || this.isFromServer) emit(MARK.tag, { attrs: { [MARK.attribute]: this.id } });
    const error = interactive ? this.failure!.error : serverFailure();
    composeUnlessSame(takeChild(this.group, "fallback", true), this.props.fallback, [error, this.retry]);
  }
}

const place = (props: ErrorBoundaryProps, content: Content, catchesEffects: boolean): void => {
  const parent = currentGroup("ErrorBoundary");
  const slot = slotGroup("boundary");
  const g = takeChild(parent, "boundary", false);
  // ReusableContent may have cleared the slot. Then this is new content, whatever happened to the one before.
  const boundary = (slot.slot ??= new Boundary(g, catchesEffects)) as Boundary;
  boundary.update(props, content);
  // On the server only a boundary of the app's own code steps in, see run().
  g.catcher = catchesEffects || g.root.host.interactive ? boundary : null;
  compose(g, boundary.run, []);
};

/**
 * Keeps a part that fails from taking the page with it: when something below throws, the fallback is shown in its place,
 * and the rest of the page goes on.
 *
 *   ErrorBoundary({ fallback: (error, retry) => Button({ onClick: retry }, () => Text("Try again")) }, () => Comments(postId));
 *
 * Catches errors while composing and in effects, also after an `await` in LaunchedEffect. Errors in event handlers are
 * reported, but leave the page as it is. The innermost boundary steps in; when its fallback fails too, the next one does.
 */
export const ErrorBoundary = (props: ErrorBoundaryProps, content: Content): void => place(props, content, true);

/**
 * For the error screen of the app. A page that is complete stays when only an effect fails, and on the server the error
 * goes on to the build or to the answer for the request.
 */
export const AppErrorBoundary = (props: ErrorBoundaryProps, content: Content): void => place(props, content, false);
