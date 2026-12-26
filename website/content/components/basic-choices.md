---
title: Basic buttons and choices
description: Buttons, checkboxes, sliders, and tabs without a look. Draw them yourself, or take what the browser has.
components: BasicButton, BasicToggleButton, BasicCheckbox, BasicTriStateCheckbox, BasicSwitch, BasicRadioGroup, BasicRadio, BasicSelect, BasicSlider, BasicRangeSlider, BasicTabs, BasicTabList, BasicTab, BasicTabPanel, BasicDisclosure, BasicAccordion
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

## Things that open

`BasicDisclosure` is a `<details>`: it works before JavaScript is there, and searching on the page finds its content. Put several in a `BasicAccordion` and one is open at a time.

## Buttons

`loading` ignores presses and keeps the focus. `loadingLabel` is announced. `onLongClick` is hard to discover, so offer the same action somewhere else too.

## High contrast

The contrast themes of Windows remove backgrounds. If your drawing is made of them, add `Modifier.css({ "forced-color-adjust": "none" })` to it, but not to text. Sliders do this by themselves.

## Options

::components
