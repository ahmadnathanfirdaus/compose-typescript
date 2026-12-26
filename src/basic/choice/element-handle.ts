import type { Attachment } from "../../host/types.ts";
import { remember } from "../../runtime/remember.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";

interface ElementHandle<E extends HTMLElement> {
  current: E | null;
  modifier: ModifierChain;
}
/** Internal: the real element. Unlike `ref`, which has room for one, it leaves Modifier.ref() to the app. */
export const rememberElementHandle = <E extends HTMLElement>(): ElementHandle<E> => remember(() => {
  const attachment: Attachment = {
    name: "elementHandle", value: null,
    setup: (el) => {
      handle.current = el as E;
      return () => { handle.current = null; };
    },
  };
  const handle: ElementHandle<E> = { current: null, modifier: Modifier.attach(attachment) };
  return handle;
});
