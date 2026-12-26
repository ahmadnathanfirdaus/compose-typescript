---
title: Basic buttons and choices
description: Buttons, checkboxes, sliders, and tabs without a look. Draw them yourself, or take what the browser has.
components: BasicButton, BasicToggleButton, BasicToggleButtonGroup, BasicCheckbox, BasicTriStateCheckbox, BasicSwitch, BasicRadioGroup, BasicRadio, BasicRating, BasicSelect, BasicSlider, BasicRangeSlider, BasicTabs, BasicTabList, BasicTab, BasicTabPanel, BasicDisclosure, BasicAccordion, BasicTransferList, BasicTransferOptions, BasicTransferButton
---
Basic components bring the right HTML element, the keyboard, the focus, and what screen readers need. How they look is up to you.

## Native, or drawn by you

::example basic-choices/drawn

Without content you get the control of the browser. With content, yours takes its place. The native input stays, for the keyboard, forms, and screen readers.

```ts
BasicCheckbox({ checked, onCheckedChange });

BasicCheckbox({ checked, onCheckedChange, name: "agree" }, ({ isChecked }) => {
  Icon(isChecked ? CHECKED : EMPTY);
  BasicText("I agree");
});
```

- Text inside the content names the control. Without text, pass `contentDescription`.
- A click anywhere on the content works. Links inside keep working.
- `modifier` styles the whole control, and `inputModifier` the native input.
- The focus ring follows the corners of `modifier`.
- For small controls, add `touchTarget()`: a finger then has 44px, and nothing looks different.

`BasicSwitch`, `BasicTriStateCheckbox`, and `BasicRadio` work the same way. A `BasicRadio` belongs in a `BasicRadioGroup`.

## Buttons that belong together

`BasicToggleButtonGroup({ label: "Alignment", selection: "single" }, ...)` makes radio buttons of the `BasicToggleButton`s inside: the arrow keys choose, and one of them is always on. With `"multiple"` each is on or off by itself. Take that one as well when the only choice can be switched off again.

## A rating

```ts
const stars = remember(() => mutableStateOf(3.5));
BasicRating({
  label: "Food", value: stars.value, onValueChange: (next) => (stars.value = next), step: 0.5, clearable: true,
}, ({ fill }) => BasicText(fill === 1 ? "★" : fill ? "⯪" : "☆"));
```

`content` draws one mark, and `fill` goes from 0 to 1. The choices are radio buttons. Without `onValueChange` it only shows a value. For a preview under the mouse, keep what `onHoverChange` says, and draw `ratingFill(hovered, place, step)`.

## Select

```ts
BasicSelect({ value, onValueChange, options }, ({ label }) => { BasicText(label); Icon(ARROW); });
```

The list that opens is the one of the browser. Options can be in groups: `{ label: "Fruit", options: [...] }`.

## Sliders

Give `BasicSlider` any of `track`, `fill`, `thumb`, and `mark`. Each is put in its place, so you only draw it. Set `thumbSize` to the length of your thumb in px. For your own CSS, `--k-slider-start` and `--k-slider-end` go from 0 to 1.

`orientation: "vertical"` goes up. `BasicRangeSlider` has two thumbs, and its parts always have to be drawn.

## Tabs

::example basic-choices/tabs

`BasicTabs` adds nothing to the page. Put `BasicTabList` and `BasicTabPanel` anywhere inside.

- `activation: "manual"` waits for Enter, for panels that load slowly.
- `keep: "visited"` on a panel keeps what was typed there.

## Two lists

::example basic-choices/transfer

A press or Space marks an option, Shift marks everything from the last one, and Ctrl+A marks all of them. What has moved is read aloud, and the focus stays on the button. `value` holds the ids of the second list, in the order in which they were chosen.

`content` gets the numbers of both lists, and `checkAll` for a `BasicTriStateCheckbox` above them. `labels` holds the texts, which are in English by default, except for the names of the lists.

## Things that open

`BasicDisclosure` is a `<details>`: it works before JavaScript is there, and searching on the page finds its content. Put several in a `BasicAccordion` and one is open at a time.

The content slides open and closed. `animationSpec` says how, and `null` switches it off. What the browser opens by itself, to show a word that was searched for, is there at once. While it closes, the `<details>` keeps its `open` attribute, so in CSS of your own write `details[open]:not([data-k-closing])`. `Modifier.expanded()` knows about this.

## Buttons

`loading` ignores presses and keeps the focus. `loadingLabel` is announced. `onLongClick` is hard to discover, so offer the same action somewhere else too.

## High contrast

The contrast themes of Windows remove backgrounds. If your drawing is made of them, add `Modifier.css({ "forced-color-adjust": "none" })` to it, but not to text. Sliders do this by themselves.

## Options

::components
