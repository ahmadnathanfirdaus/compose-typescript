---
title: Basic steps, trees, and people
description: Where people are in a site or an order, things inside of things, and pictures of people, all without a look.
components: BasicBreadcrumbs, BasicStepper, BasicStepHeader, BasicTreeView, BasicAvatar, BasicAvatarGroup, BasicBadgedBox
---
For the ready ones, see [Breadcrumbs](ui:/components/breadcrumbs), [Stepper](ui:/components/stepper), [TreeView](ui:/components/tree-view), and [Avatar](ui:/components/avatar) of Compose UI.

## A tree

::example basic-structure/files

The content draws one row, wherever it is in the tree. The arrow keys, Home, End, and typing a name move through it, and `*` opens everything next to a branch.

Only the rows near the screen are on the page, so thousands of them are fine. `labels` are read aloud while something loads, is renamed, or is moved.

## Steps

::example basic-structure/steps

They are an ordered list. A step that can be opened is a button, and the others are text. `navigation` says which ones: `"back"`, `"free"`, or `"none"`.

With `hasOwnHeaders`, the content fills the whole list item, and `BasicStepHeader` is the name of the step wherever you put it. It is the button, or text where the step cannot be opened:

```ts
BasicStepper({ label: "Order", steps: [{ label: "Cart" }, { label: "Address" }], current: 1, hasOwnHeaders: true, labels: { done: "done", error: "needs correcting", optional: "optional" } }, ({ label }, { isCurrent }) => {
  BasicStepHeader({}, () => BasicText(label));
  if (isCurrent) BasicText("Where should it go?", { as: "p" });
});
```

`clickable: false` makes text of a header, also where the step could be opened.

## Breadcrumbs

`BasicBreadcrumbs` stays on one line. When there is not enough room, the steps in the middle go into `more`. They stay on the page for search engines. `rememberRouteBreadcrumbs()` makes the steps from the address.

## People

`BasicAvatar` lays a picture over something that stands in for it. That is on the page from the start, so there is never an empty place or a broken picture.

```ts
BasicAvatar({ src: "/ana.jpg", contentDescription: "Ana Putri" }, ({ hasPicture }) => {
  if (!hasPicture) BasicText(initialsOf("Ana Putri"));
});
```

`BasicAvatarGroup({ label: "Members", count: 12, max: 4, more: (rest) => ... }, (index) => ...)` is a list of people that says how many more there are.

`BasicBadgedBox` puts something small on a corner, such as a number on a picture. `overlap` says how far it lies over it, and `grows: "center"` keeps its middle in place, whatever the number is.

## Options

::components
