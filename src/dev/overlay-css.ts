/** The page and the overlay must not style each other, so nothing is inherited and every size starts from the browser's own. */
export const OVERLAY_CSS = `
:host { all: initial !important; direction: ltr !important; color-scheme: light dark !important; }
:host([data-theme="light"]) { color-scheme: light !important; }
:host([data-theme="dark"]) { color-scheme: dark !important; }
* { box-sizing: border-box; }
dialog, aside {
  --surface: #fff; --text: #1d1d20; --muted: #5c5c66; --line: #d9d9de; --code: #f5f5f7; --error: #b3261e; --marked: #fbe4e1;
  color: var(--text); background: var(--surface); border: 1px solid var(--line); border-radius: 8px;
  font: 1em/1.5 system-ui, sans-serif; text-align: start; overflow-wrap: anywhere;
}
@supports (color: light-dark(#000, #fff)) {
  dialog, aside {
    --surface: light-dark(#fff, #1f1f23); --text: light-dark(#1d1d20, #ececf0); --muted: light-dark(#5c5c66, #adadb8);
    --line: light-dark(#d9d9de, #44444c); --code: light-dark(#f5f5f7, #17171a); --error: light-dark(#b3261e, #ffb4ab); --marked: light-dark(#fbe4e1, #4c2521);
  }
}
dialog { width: min(46em, 100vw - 1.5em); max-width: none; max-height: calc(100vh - 1.5em); margin: 4vh auto auto; padding: 0; overflow: auto; overscroll-behavior: contain; }
@supports (height: 1dvh) { dialog { max-height: calc(100dvh - 1.5em); } }
@media (max-width: 40em) { dialog { margin-top: .75em; } }
dialog:not([open]), [hidden] { display: none !important; }
dialog:focus { outline: none; }
dialog::backdrop { background: rgb(0 0 0 / .45); }
.fallback { position: fixed; inset: 0; z-index: 2147483647; }
header { position: sticky; top: 0; display: flex; flex-wrap: wrap; align-items: center; gap: .25em .5em; padding: .5em .5em .5em 1em; background: var(--surface); border-bottom: 1px solid var(--line); }
h2 { flex: 1; margin: 0; font-size: .875em; font-weight: 600; color: var(--error); }
nav { display: flex; align-items: center; gap: .25em; font-size: .875em; color: var(--muted); font-variant-numeric: tabular-nums; }
.body { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1em; padding: 1em; }
p { margin: 0; }
.message { font-size: 1.25em; font-weight: 600; line-height: 1.35; white-space: pre-wrap; }
.muted { color: var(--muted); font-size: .875em; }
button { min-height: 2.25em; min-width: 2.25em; padding: 0 .75em; font: inherit; font-size: .875em; color: var(--text); background: none; border: 1px solid var(--line); border-radius: 6px; cursor: pointer; }
button:hover { background: var(--code); }
button:focus-visible, pre:focus-visible { outline: 2px solid var(--text); outline-offset: 2px; }
.place { justify-self: start; max-width: 100%; min-height: 1.75em; padding: 0; border: 0; text-align: start; text-decoration: underline; text-underline-offset: .2em; font-family: ui-monospace, Menlo, Consolas, monospace; }
.place:hover { background: none; text-decoration-thickness: 2px; }
figure { display: grid; gap: .25em; margin: 0; min-width: 0; }
pre { margin: 0; padding: .5em 0; overflow: auto; background: var(--code); border: 1px solid var(--line); border-radius: 6px; font: .8125em/1.6 ui-monospace, Menlo, Consolas, monospace; white-space: pre; overflow-wrap: normal; tab-size: 2; }
pre.stack { padding: .5em .75em; max-height: 16em; }
.lines { display: grid; width: max-content; min-width: 100%; }
.lines span { display: block; padding-inline: .75em; }
.marked { background: var(--marked); }
.caret { color: var(--error); }
.caret i { font-style: normal; }
.number { display: inline-block !important; padding: 0 1em 0 0 !important; color: var(--muted); text-align: end; user-select: none; }
.hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
aside { position: fixed; z-index: 2147483647; inset-inline-start: .75em; bottom: .75em; display: flex; align-items: center; gap: .25em; max-width: min(26em, 100vw - 1.5em); padding: .25em; box-shadow: 0 2px 8px rgb(0 0 0 / .15); }
aside button { border: 0; }
aside button:first-child { flex: 1; min-width: 0; overflow: hidden; text-align: start; text-overflow: ellipsis; white-space: nowrap; }
`;
