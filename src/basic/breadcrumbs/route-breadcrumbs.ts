import type { Params } from "../../router/page.ts";
import { rememberRoute } from "../../router/router.ts";
import type { Breadcrumb } from "./basic-breadcrumbs.ts";

export interface BreadcrumbStep {
  /** The path up to here, e.g. "/shop/shoes". "/" is the start page. */
  path: string;
  /** Its last part, decoded: "shoes". "" for the start page. */
  segment: string;
  /** The parameters of the open page. */
  params: Params;
  isCurrent: boolean;
}

const decoded = (segment: string): string => {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
};

/**
 * One step for every part of the address, for sites whose addresses say where a page belongs:
 *
 *   const items = rememberRouteBreadcrumbs(({ path, segment, isCurrent }) => (isCurrent ? product.name : NAMES[path] ?? null));
 *
 * null leaves a step out: only the app knows whether there is a page at "/shop".
 */
export const rememberRouteBreadcrumbs = (labelOf: (step: BreadcrumbStep) => string | null | undefined): Breadcrumb[] => {
  const { path, params } = rememberRoute();
  const segments = path.split("/").filter(Boolean);
  const paths = ["/", ...segments.map((_, i) => `/${segments.slice(0, i + 1).join("/")}`)];
  return paths.flatMap((href, i) => {
    const isCurrent = i === paths.length - 1;
    const label = labelOf({ path: href, segment: decoded(segments[i - 1] ?? ""), params, isCurrent });
    return label ? [isCurrent ? { label } : { label, href }] : [];
  });
};
