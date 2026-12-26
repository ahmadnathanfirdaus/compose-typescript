/** Sizes are in em of the browser's own text size: larger letters on the page do not reach the panel, those of the browser do. */
export const PANEL_CSS = `
:host { all: initial !important; color-scheme: light dark !important; }
:host([data-theme="light"]) { color-scheme: light !important; }
:host([data-theme="dark"]) { color-scheme: dark !important; }
* { box-sizing: border-box; }
[hidden] { display: none !important; }
dialog, .marks, .picking {
  --surface: #fff; --raised: #f5f5f7; --text: #1d1d20; --muted: #5c5c66; --line: #d9d9de; --field: #8a8a94; --accent: #0b6b50; --on-accent: #fff; --chosen: #d8efe6;
  --string: #7a3e00; --number: #0a4fa3; --error: #b3261e; --warning: #7a4d00; --often: #fdeccb;
  font: .8125em/1.5 system-ui, sans-serif; color: var(--text); text-align: start; direction: ltr;
}
@supports (color: light-dark(#000, #fff)) {
  dialog, .marks, .picking {
    --surface: light-dark(#fff, #1f1f23); --raised: light-dark(#f5f5f7, #2a2a30); --text: light-dark(#1d1d20, #ececf0); --muted: light-dark(#5c5c66, #adadb8);
    --line: light-dark(#d9d9de, #3d3d45); --field: light-dark(#8a8a94, #7d7d88); --accent: light-dark(#0b6b50, #7fd6b4); --on-accent: light-dark(#fff, #0c211a); --chosen: light-dark(#d8efe6, #1f4337);
    --string: light-dark(#7a3e00, #f0b98a); --number: light-dark(#0a4fa3, #9cc5ff); --error: light-dark(#b3261e, #ffb4ab); --warning: light-dark(#7a4d00, #f2c879); --often: light-dark(#fdeccb, #4a3714);
  }
}
::selection { background: var(--chosen); color: var(--text); }

dialog {
  position: fixed; z-index: 2147483647; margin: 0; padding: 0; max-width: none; max-height: none; overflow: hidden;
  background: var(--surface); border: 0 solid var(--line); box-shadow: 0 2px 16px rgb(0 0 0 / .18);
}
dialog:not([open]) { display: none; }
dialog::backdrop { background: none; }
dialog:focus { outline: none; }
dialog[data-dock="right"] { inset: 0 0 0 auto; width: min(var(--width), 100vw - 40px); height: 100%; border-left-width: 1px; }
dialog[data-dock="left"] { inset: 0 auto 0 0; width: min(var(--width), 100vw - 40px); height: 100%; border-right-width: 1px; }
dialog[data-dock="bottom"] { inset: auto 0 0 0; width: 100%; height: min(var(--height), 100vh - 40px); border-top-width: 1px; }
@supports (height: 1dvh) { dialog[data-dock="bottom"] { height: min(var(--height), 100dvh - 40px); } }
dialog.away { visibility: hidden; }
.grip { position: absolute; z-index: 2; touch-action: none; background: none; }
[data-dock="right"] .grip, [data-dock="left"] .grip { top: 0; bottom: 0; width: 8px; cursor: ew-resize; }
[data-dock="right"] .grip { left: 0; }
[data-dock="left"] .grip { right: 0; }
[data-dock="bottom"] .grip { left: 0; right: 0; top: 0; height: 8px; cursor: ns-resize; }
.grip:hover, .grip:focus-visible { background: var(--accent); outline: none; }
@media (pointer: coarse) { [data-dock="bottom"] .grip { height: 14px; } [data-dock="right"] .grip, [data-dock="left"] .grip { width: 14px; } }

.frame-of-panel { container: panel / inline-size; display: flex; flex-direction: column; height: 100%; }
.tools { display: flex; align-items: center; gap: 2px; padding: 6px 6px 0 10px; border-bottom: 1px solid var(--line); }
.tabs { display: flex; flex: 1; gap: 2px; min-width: 0; overflow-x: auto; scrollbar-width: none; }
.tabs button { padding: 0 10px; border-radius: 6px 6px 0 0; border-bottom: 2px solid transparent; color: var(--muted); }
.tabs button[aria-selected="true"] { color: var(--text); font-weight: 600; border-bottom-color: var(--accent); }

button { min-height: 28px; margin: 0; padding: 0 8px; font: inherit; color: inherit; background: none; border: 0; border-radius: 6px; cursor: pointer; white-space: nowrap; }
button:hover { background: var(--raised); }
button:active { background: var(--line); }
button:focus-visible, select:focus-visible, input:focus-visible, .tree:focus-visible, .scroll:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }
.square { display: grid; place-items: center; width: 28px; padding: 0; flex: none; }
.square[aria-pressed="true"] { background: var(--accent); color: var(--on-accent); }
.icon { width: 16px; height: 16px; flex: none; fill: none; stroke: currentColor; stroke-width: 1.4; stroke-linecap: round; stroke-linejoin: round; }
input, select { min-height: 28px; margin: 0; font: inherit; color: inherit; background: var(--surface); border: 1px solid var(--field); border-radius: 6px; }
input:not([type="checkbox"]) { min-width: 0; padding: 0 8px; }
input::placeholder { color: var(--muted); opacity: 1; }
input[aria-invalid="true"] { border-color: var(--error); outline-color: var(--error); }
select { padding: 0 4px; max-width: 100%; }
input[type="checkbox"] { width: 16px; height: 16px; min-height: 0; margin: 0; accent-color: var(--accent); }
.check { display: inline-flex; align-items: center; gap: 6px; min-height: 24px; cursor: pointer; }

.views, .view { display: flex; flex-direction: column; flex: 1; min-height: 0; }
.view[hidden] { display: none; }
.bar { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; padding: 6px 10px; border-bottom: 1px solid var(--line); }
.bar.inline { padding: 0 0 6px; border: 0; }
.bar input[type="search"] { flex: 1 1 8em; }
.space { flex: 1; }
.scroll { flex: 1; min-height: 0; overflow: auto; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: var(--field) transparent; }
.empty { max-width: 34em; margin: 0; padding: 16px 10px; color: var(--muted); }
.muted { color: var(--muted); }
p { margin: 0; }

.split { display: flex; flex-direction: column; flex: 1; min-height: 0; }
.tree { flex: 1 1 45%; min-height: 72px; overflow: auto; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: var(--field) transparent; }
.details { flex: 1 1 55%; min-height: 0; border-top: 1px solid var(--line); }
@container panel (min-width: 720px) {
  .split { flex-direction: row; }
  .details { border-top: 0; border-inline-start: 1px solid var(--line); }
}
.rows { position: relative; min-width: 100%; }
.row { position: absolute; left: 0; min-width: 100%; height: 24px; display: flex; align-items: center; gap: 6px; padding-inline-end: 10px; white-space: nowrap; cursor: default; }
.row:hover { background: var(--raised); }
.row[aria-selected="true"] { background: var(--chosen); }
.row.around .composable { color: var(--muted); font-weight: 400; }
.twist { display: grid; place-items: center; width: 16px; height: 24px; flex: none; margin-inline-end: -4px; color: var(--muted); }
[aria-expanded="true"] > .twist .arrow, button[aria-expanded="true"] > .arrow { transform: rotate(90deg); }
.composable { font-weight: 550; }
.key, .preview { font: .923em/1 ui-monospace, Menlo, Consolas, monospace; }
.key { color: var(--number); }
.preview { color: var(--string); }

.details { padding: 10px; display: grid; gap: 14px; align-content: start; grid-template-columns: minmax(0, 1fr); }
.chosen { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; }
h2 { margin: 0; font-size: 1.154em; font-weight: 650; overflow-wrap: anywhere; }
h2 .key { margin-inline-start: 8px; font-weight: 400; }
h3 { margin: 0 0 4px; font-size: 1em; font-weight: 650; }
dl { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 2px 12px; margin: 0; align-items: center; }
dt { color: var(--muted); }
dd { margin: 0; min-height: 24px; display: flex; align-items: center; overflow-wrap: anywhere; }
.where { margin-top: -8px; }
.selectable { user-select: text; }
.parents { display: flex; flex-wrap: wrap; align-items: center; margin: -6px 0 0 -6px; padding: 0; list-style: none; }
.parents li { display: flex; align-items: center; }
.parents li:not(:last-child)::after { content: "/"; color: var(--muted); }
.crumb { min-height: 24px; padding: 0 6px; }
.place { min-height: 24px; padding: 0 2px; font: .923em/1.5 ui-monospace, Menlo, Consolas, monospace; color: var(--accent); text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: .2em; text-align: start; white-space: normal; overflow-wrap: anywhere; }
.place:hover { background: none; text-decoration-thickness: 2px; }

.values, .log, .tokens { margin: 0; padding: 0; list-style: none; }
.values .values { padding-inline-start: 14px; }
.line { display: flex; align-items: center; flex-wrap: wrap; gap: 0 8px; min-height: 26px; }
.line .open { display: inline-flex; align-items: center; min-height: 24px; padding: 0 4px 0 0; }
span.open { padding-inline-start: 16px !important; }
.name { color: var(--text); font: .923em/1.5 ui-monospace, Menlo, Consolas, monospace; white-space: normal; overflow-wrap: anywhere; text-align: start; }
.value { font: .923em/1.5 ui-monospace, Menlo, Consolas, monospace; overflow-wrap: anywhere; min-width: 0; user-select: text; }
.value.text { color: var(--string); }
.value.number, .value.boolean { color: var(--number); }
.value.nothing, .value.function { color: var(--muted); }
.edit { min-height: 24px !important; padding: 0 6px !important; font: .923em/1.5 ui-monospace, Menlo, Consolas, monospace; max-width: 100%; }
.edit.string { color: var(--string); }
.edit.number { color: var(--number); text-align: start; }
.note { color: var(--muted); font-size: .923em; }
.line .place { margin-inline-start: auto; }

table { width: 100%; border-collapse: collapse; }
th, td { padding: 0 10px; text-align: start; font-weight: 400; vertical-align: middle; height: 28px; }
thead th { position: sticky; top: 0; z-index: 1; background: var(--surface); color: var(--muted); box-shadow: inset 0 -1px var(--line); }
thead button { min-height: 24px; padding: 0 4px; margin: 0 -4px; }
[aria-sort="descending"] button { color: var(--text); font-weight: 600; }
.number { text-align: end; font-variant-numeric: tabular-nums; width: 1%; white-space: nowrap; }
tbody tr:not(.why):hover { background: var(--raised); }
.who { display: flex; align-items: center; flex-wrap: wrap; gap: 0 8px; }
.who .open { display: inline-flex; align-items: center; gap: 2px; padding: 0 4px 0 0; margin-inline-start: -4px; font-weight: 550; white-space: normal; text-align: start; overflow-wrap: anywhere; }
.often { padding: 0 6px; border-radius: 4px; background: var(--often); color: var(--warning); font-variant-numeric: tabular-nums; }
.why td { padding: 2px 10px 12px 26px; }
.why ul { margin: 0 0 6px; padding: 0; list-style: none; }
.why li { display: grid; grid-template-columns: minmax(3.5em, max-content) minmax(0, 1fr); align-items: baseline; gap: 0 8px; }
.count { text-align: end; font-variant-numeric: tabular-nums; color: var(--muted); }
.advice { margin-bottom: 6px; padding: 6px 8px; border-radius: 6px; background: var(--often); }
.actions { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 10px; }
.actions button:not(.place) { border: 1px solid var(--field); margin-top: 6px; }

.entry { padding: 4px 10px; border-bottom: 1px solid var(--line); content-visibility: auto; contain-intrinsic-size: auto 52px; }
.head { display: flex; align-items: center; flex-wrap: wrap; gap: 0 8px; }
.head time { color: var(--muted); font-size: .923em; font-variant-numeric: tabular-nums; }
.head .place { margin-inline-start: auto; }
.level { display: grid; place-items: center; width: 18px; height: 18px; border-radius: 4px; font-size: .846em; font-weight: 700; background: var(--raised); color: var(--muted); }
.level-i .level { color: var(--number); }
.level-w .level { background: var(--often); color: var(--warning); }
.level-e .level { background: var(--error); color: var(--surface); }
.level-e .message { color: var(--error); }
.tag { min-height: 24px; padding: 0 4px; margin-inline-start: -4px; font-weight: 600; }
.message { white-space: pre-wrap; overflow-wrap: anywhere; user-select: text; }

.page { padding: 10px; }
.page section { margin-bottom: 18px; }
.page dl { gap: 4px 12px; }
.page section > .muted { margin-top: 8px; max-width: 60ch; }
.tokens li { display: grid; grid-template-columns: 16px minmax(0, 1fr) minmax(0, 1fr); gap: 8px; align-items: center; min-height: 24px; content-visibility: auto; contain-intrinsic-size: auto 24px; }
.tokens code { grid-column: 2; font: .923em/1.4 ui-monospace, Menlo, Consolas, monospace; overflow-wrap: anywhere; user-select: text; }
.swatch { grid-column: 1; grid-row: 1; width: 16px; height: 16px; border: 1px solid var(--field); border-radius: 4px; }

.marks { position: fixed; inset: 0; width: 100%; height: 100%; max-width: none; max-height: none; margin: 0; padding: 0; border: 0; background: none; overflow: hidden; pointer-events: none; z-index: 2147483646; }
.frame, .flash { position: absolute; top: 0; left: 0; }
.frame { outline: 2px solid var(--accent); outline-offset: -1px; background: rgb(11 107 80 / .14); }
.frame span { position: absolute; bottom: 100%; left: -1px; padding: 0 6px; background: var(--accent); color: var(--on-accent); font-weight: 600; white-space: nowrap; border-radius: 4px 4px 0 0; }
.frame.below span { bottom: auto; top: 100%; border-radius: 0 0 4px 4px; }
.flash { outline: 2px solid #c26a00; outline-offset: -2px; }
.picking { position: fixed; inset: 0; z-index: 2147483645; cursor: crosshair; outline: none; }
.hint { position: absolute; left: 50%; bottom: 16px; transform: translateX(-50%); max-width: calc(100vw - 24px); padding: 6px 12px; border-radius: 8px; background: var(--text); color: var(--surface); box-shadow: 0 2px 8px rgb(0 0 0 / .2); pointer-events: none; }
@media (forced-colors: active) { .row[aria-selected="true"], .square[aria-pressed="true"] { outline: 2px solid Highlight; outline-offset: -2px; } .tabs button[aria-selected="true"] { border-bottom-color: Highlight; } }
@media print { :host { display: none !important; } }
`;
