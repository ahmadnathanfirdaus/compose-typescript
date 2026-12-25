import { LocalRouter, type Router } from "../../router/router.ts";

/** Exact means this page with these query values. Otherwise pages below it count too: /friends/requests is in /friends. */
export const isCurrentHref = (router: Router, href: string, exact = false): boolean => {
  if (!href.startsWith("/") || href.startsWith("//")) return false;
  const [target, query] = href.split("#")[0].split("?");
  const { path } = router.match;
  if (exact) return path === target && [...new URLSearchParams(query)].every(([name, value]) => router.query(name) === value);
  return path === target || (target !== "/" && path.startsWith(`${target}/`));
};

/** true while the page of this link, or a page below it, is open. For marking the item of a menu. */
export const rememberIsCurrentPath = (href: string, exact = false): boolean => isCurrentHref(LocalRouter.current, href, exact);
