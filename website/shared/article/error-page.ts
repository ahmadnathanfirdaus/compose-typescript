import { Modifier } from "compose-typescript";
import { Button, Text } from "compose-typescript/ui";
import { PageColumn } from "./article-page.ts";

export const ErrorPage = (retry: () => void) => {
  PageColumn({ title: "This page could not be loaded", description: "The connection may be gone. The page you came from is one step back." }, () => {
    Button({ onClick: retry, modifier: Modifier.css({ "align-self": "flex-start" }) }, () => Text("Try again"));
  });
};
