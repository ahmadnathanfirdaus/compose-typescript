---
title: Choices and sliders
description: Yes or no, one of several, and values on a scale.
components: Checkbox, TriStateCheckbox, Switch, RadioGroup, Select, Slider, RangeSlider, VerticalSlider
---
## Yes or no

Use a `Switch` for something that takes effect at once, and a `Checkbox` for something that is sent later with a form. A `TriStateCheckbox` stands for a group and shows a dash when only some of it is on.

::example choices/checkboxes

## One of several

A `RadioGroup` shows all choices, and a `Select` saves room. `Select` is the one of the browser, so phones show their own picker. For a list with content of your own, use [Autocomplete](/components/search) with `accepts: "select"`.

::example choices/one-of-several

## On a scale

`valueText` is shown and read aloud in place of the bare number.

::example choices/sliders

`RangeSlider` also has `onValueChangeFinished`, which runs once when the handle is let go. Use it for work that is too heavy for every step, such as asking a server.

## Options

::components
