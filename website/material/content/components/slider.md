---
title: Slider
description: A rough value on a scale, or a part of a scale with two ends. With marks, words, and the value on the thumb.
components: Slider
looks: slider
---
A `Slider` is for a value where the exact number matters little, such as the volume. For an exact one, take a [NumberField](/components/number-field).

::example slider/one

- `valueLabelDisplay` shows the value on the thumb: "auto" while people are on it, and "on" always.
- `valueText` is what stands there and what screen readers say: "30%".
- `marks: true` draws a dot at every step, up to 50 of them. A list puts the dots where you want them, with words. The words are centered below their dot, so leave some room at both ends.

## Two values

With `value: { start, end }` there are two thumbs. Each needs a name for screen readers: `startLabel` and `endLabel`.

::example slider/two

`minDistance` keeps the two apart.

## Heavy work

`onValueChange` runs at every step. `onValueChangeFinished` runs once, when people let go or use a key. Ask a server there:

```ts
const Volume = (volume: MutableState<number>, save: (value: number) => void) => {
  Slider({ label: "Volume", value: volume.value, onValueChange: (next) => (volume.value = next), onValueChangeFinished: save });
};
```

`orientation: "vertical"` needs a height from what is around it, or from `modifier`.

## Keyboard

| Key | What it does |
|---|---|
| Arrow keys | One step |
| Page Up, Page Down | A larger step |
| Home, End | The start and the end of the scale |
| Tab | Goes from one thumb to the other |

## Do and do not

do: Show the value, on the thumb or next to the slider.
do: Give words to the ends of a scale that has no numbers: "Off" and "Bright".
not: Ask for a price or a year of birth with a slider. An exact value is hard to hit with a finger.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
