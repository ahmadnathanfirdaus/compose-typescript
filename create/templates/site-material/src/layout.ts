import { Modifier, type Content } from "compose-typescript";
import { AppBar, Button, Container, CssBaseline, Link, Stack, Toolbar, Typography } from "compose-typescript/material";

const Header = (name: string) => {
  AppBar({ position: "sticky" }, () => {
    Toolbar(() => {
      Typography({ variant: "h6", as: "span", modifier: Modifier.weight(1) }, () => {
        Link({ href: "/", color: "inherit", underline: "none" }, () => Typography(name));
      });
      Stack({ as: "nav", direction: "row", modifier: Modifier.semantics("Main") }, () => {
        Button({ href: "/notes", color: "inherit" }, () => Typography("Notes"));
        Button({ href: "/about", color: "inherit" }, () => Typography("About"));
      });
    });
  });
};

/** Stays while the page inside it changes. */
export const SiteLayout = (name: string, page: Content) => {
  CssBaseline();
  Header(name);
  Container({ as: "main", maxWidth: "md", modifier: Modifier.padding({ vertical: 40 }) }, () => {
    Stack({ spacing: 2.5, alignItems: "flex-start" }, page);
  });
};
