import { flushSync, renderComposable, renderToString, type Composition } from "../src/framework.ts";
import { restoreBrowser } from "../src/device/testing.ts";

let app: Composition | undefined;
let box: HTMLElement | undefined;

/** Lets promises and recomposition finish. */
export const settle = async (): Promise<void> => {
  await new Promise((resolve) => setTimeout(resolve, 0));
  flushSync();
};
export const nextFrame = async (): Promise<void> => {
  await new Promise((resolve) => requestAnimationFrame(resolve));
  await settle();
};
/** Shows content and waits until it has read the browser. */
export const show = async (content: () => void): Promise<HTMLElement> => {
  box = document.createElement("div");
  document.body.append(box);
  app = renderComposable(box, content);
  await settle();
  return box;
};
export const leave = (): void => {
  app?.dispose();
  box?.remove();
  app = box = undefined;
};
export const cleanUp = (): void => {
  leave();
  restoreBrowser();
};
/** Runs a hook as in the HTML export, and gives back what a page would read then. */
export const duringExport = <S, T>(hook: () => S, read: (state: S) => T): T => {
  let result!: T;
  renderToString(() => {
    result = read(hook());
  });
  return result;
};
