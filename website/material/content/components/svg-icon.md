---
title: SvgIcon
description: Draws an icon from its path, in the color and the size of what is around it.
components: SvgIcon
looks: svgIcon
---
`SvgIcon` takes the path of any icon that is drawn on 24 by 24. `createSvgIcon` gives it a name, for a file with the icons of your app.

::example svg-icon/sizes

## Size and color

Alone, an icon is 24 px large. In a button, a chip, or a list, the component says the size. `fontSize` wins over both: "small" is 20 px, "large" 35 px, and "inherit" as large as the text.

`color` takes a color of the theme. "action" is for icons that can be pressed, and "disabled" for those that cannot. Without it, the icon has the color of the text around it.

## Icons with several shapes

Give it the content of an `<svg>` in place of a path, and a `viewBox` when it is not 24 by 24:

```ts
const Target = createSvgIcon(() => {
  Element("circle", { attrs: { cx: "10", cy: "10", r: "3" } });
  Element("path", { attrs: { d: "M10 0a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 18a8 8 0 1 1 0-16 8 8 0 0 1 0 16z" } });
});
Target({ viewBox: "0 0 20 20" });
```

There is no package of icons. Take paths from a set whose license you know.

## For screen readers

They skip an icon without a name. That is right next to words that say the same. `titleAccess` gives it a name when it is the only one that says something. In an `IconButton` the name belongs to the button, as `contentDescription`.

## Do and do not

do: Keep to one set of icons, so all of them have lines of the same weight.
not: Give a name to an icon next to the same word. It would be read twice.
not: Let an icon alone say something new. Most people know only a few of them.

## Colors and parts

These names work in `colors` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-everywhere).

::looks

## Options

::components
