import { DisposableEffect } from "../runtime/effects.ts";

const own: { title: string }[] = [];
/** What `meta` of the page says. */
let fromMeta = "";

const show = (): void => { document.title = own.at(-1)?.title ?? fromMeta; };

/** Internal: the title that comes with a page. What the page itself found out since then stays. */
export const setMetaTitle = (title: string): void => {
  fromMeta = title;
  show();
};

/**
 * The title of the page once its data is there, for pages that load it in the browser: "Beach clean-up | Events". Until
 * then, and with null, it is the one from `meta`. Screen readers say it first, and it tells tabs and bookmarks apart.
 */
export const PageTitle = (title: string | null | undefined): void => {
  DisposableEffect(title, () => {
    if (!title) return;
    const entry = { title };
    own.push(entry);
    show();
    return () => {
      own.splice(own.indexOf(entry), 1);
      show();
    };
  });
};
