import { CompositionLocalProvider, Modifier } from "compose-typescript";
import { LocalSite, type Site } from "../site.ts";
import { Text } from "../text.ts";
import { PageColumn } from "./article-page.ts";

/** Also shown when the layout itself has failed, so it brings the site along. */
export const ErrorPage = (site: Site, retry: () => void) => CompositionLocalProvider([LocalSite.provides(site)], () => Failed(retry));

const Failed = (retry: () => void) => {
  const { SmallButton } = LocalSite.current;
  PageColumn({ title: "This page could not be loaded", description: "The connection may be gone. The page you came from is one step back." }, () => {
    SmallButton({ onClick: retry, modifier: Modifier.css({ "align-self": "flex-start" }) }, () => Text("Try again"));
  });
};
