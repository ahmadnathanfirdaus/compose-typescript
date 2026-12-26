import { Element, Form, Modifier, key } from "compose-typescript";
import { Button, Dialog, IconButton, List, ListItemButton, ListItemText, SvgIcon, TextField, Typography } from "compose-typescript/material";
import { needsScript } from "../../../shared/article/code-block.ts";
import { placeOf, rememberSiteSearch } from "../../../shared/search/remember-site-search.ts";
import { Band } from "../theme.ts";

const MAGNIFIER = "M15.500 14h-.8l-.3-.3a6.500 6.500 0 1 0-.7.7l.3.3v.8l5 5 1.500-1.500zm-6 0a4.500 4.500 0 1 1 0-9 4.500 4.500 0 0 1 0 9z";

/** The button in the app bar, and the dialog with the field and the results. */
export const SearchDialog = () => {
  const { search, isOpen, go } = rememberSiteSearch();
  const { query } = search;
  const close = () => { isOpen.value = false; };
  const open = () => void search.open();

  // Two sizes of one button, so nothing moves when the page starts to run.
  IconButton({ contentDescription: "Search", color: "inherit", onClick: open, modifier: needsScript.md((m) => m.css({ display: "none" })) }, () => SvgIcon(MAGNIFIER));
  Button({
    color: "inherit", onClick: open, startIcon: () => SvgIcon(MAGNIFIER), colors: { container: `color-mix(in srgb, ${Band.content} 9%, ${Band.container})`, content: Band.content },
    modifier: needsScript.css({ display: "none", "text-transform": "none", "min-width": "9rem", "justify-content": "flex-start", "font-weight": "400" }).md((m) => m.css({ display: "inline-flex" })).lg((m) => m.css({ "min-width": "15rem" })),
  }, () => {
    Typography("Search");
    Element("kbd", { modifier: Modifier.css({ "margin-inline-start": "auto", font: "inherit", opacity: "0.8" }), text: "/" });
  });

  Dialog({
    open: isOpen.value, onDismissRequest: close, contentDescription: "Search the documentation", fullWidth: true, fullScreen: { xs: true, sm: false },
    modifier: Modifier.attr("data-site-search", "").sm((m) => m.css({ "align-self": "start", "margin-top": "72px", "max-height": "calc(100% - 144px)" })),
  }, () => {
    const hint = search.hint("Type a word, such as Button, palette, or elevation.");
    Form({
      label: "Search", onSubmit: () => { const [first] = search.results; if (first) go(first.entry); },
      modifier: Modifier.fillMaxWidth().padding(16).css({ display: "flex", gap: "8px", "align-items": "center", "flex-shrink": "0", "box-sizing": "border-box" }),
    }, () => {
      TextField({ label: "Search the documentation", size: "small", type: "search", autocomplete: "off", value: query.value, onValueChange: (text) => { query.value = text; }, modifier: Modifier.weight(1) });
      Button({ onClick: close, type: "button" }, () => Typography("Close"));
    });
    if (hint) return Typography(hint, { variant: "body2", color: "textSecondary", modifier: Modifier.padding({ horizontal: 16, bottom: 24 }).attr("role", "status") });
    List({ as: "div", contentDescription: "Results", disablePadding: true, modifier: Modifier.css({ "overflow-y": "auto", "min-height": "0" }).padding({ bottom: 8 }) }, () => {
      for (const { entry, excerpt } of search.results) key(entry.href, () => {
        const place = placeOf(entry);
        ListItemButton({ onClick: () => go(entry) }, () => {
          ListItemText(entry.heading || entry.page, {
            secondary: [place, excerpt].filter(Boolean).join(". "), parts: { secondary: Modifier.css({ display: "-webkit-box", "-webkit-line-clamp": "2", "-webkit-box-orient": "vertical", overflow: "hidden" }) },
          });
        });
      });
    });
  });
};
