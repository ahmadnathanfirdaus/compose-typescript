---
title: Composables
description: An interface is made of functions that call other functions. This page explains when they run again, and how the compiler finds them.
---
A composable is a function that puts something on the page, or calls others that do. It returns nothing.

```ts
import { Column } from "compose-typescript";
import { Text } from "compose-typescript/ui";

const Greeting = (name: string) => {
  Text(`Hello, ${name}`);
};

export const Welcome = () => {
  Column(() => {
    Greeting("Ayu");
    Greeting("Budi");
  });
};
```

There are no templates and no components to register. An `if` is an `if`, a loop is a loop, and an argument is an argument.

## Running again

A composable that reads state runs again when that state changes. Nothing else does.

```ts
const Counter = () => {
  const count = remember(() => mutableStateOf(0));
  Button({ onClick: () => count.value++ }, () => Text("Add one"));
  Text(`Pressed ${count.value} times`);
};
```

Pressing the button changes `count.value`. `Counter` read it, so `Counter` runs again. `Button` is called again too, but its arguments are the same as before, so it is skipped. Only the text on the page changes. This is called recomposition, as in Compose.

A composable is skipped when all of its arguments are equal to those of the last run and no state that it read has changed. Equal means the same value. Plain objects such as `{ onClick }` are compared by what is in them, two levels deep, and modifiers by their content.

> Composables can run often and in an order that you do not control. Do not change anything outside of them while they run. Use an [effect](/docs/state#effects) or an event handler for that.

## What the compiler does

Compose has a compiler plugin. Here a Vite plugin does its work, after TypeScript has been removed from the code. It changes two things.

- Every call of a composable gets a key that stands for its place in the code. That is how `remember` finds its value again.
- Functions that you pass along keep their identity while the values they use are the same. Without that, `onClick` above would be a new function on every run, and `Button` could never be skipped.

Because of the keys, the rules of hooks do not apply: `remember` may be inside an `if` or a loop.

## How it finds composables

It goes by the name, because the types are gone by then.

| Name | Meaning |
|---|---|
| `Greeting(...)` | A capital letter: a composable that shows something |
| `rememberScrollState()` | Starts with `remember`: a composable that returns a value |
| `animateFloatAsState(...)` | Ends in `AsState`: also returns a value |
| `retain`, `produceState`, `updateTransition` | Names from Compose that return a value and do not fit the rules above |

The code on these pages is colored by the same rule. What is green and bold, the compiler treats as a composable.

## Limits of the compiler

It reads one file at a time and does not know types. These are the consequences:

- A composable that returns a value has to be named `rememberSomething`. With a capital letter alone, a call can be skipped, and then gives back the value of the last run.
- Call composables directly by their name. `Tabs.Item()` and `list[0]()` run, but get no key of their own. Assign them to a name first: `const Item = Tabs.Item; Item();`.
- A normal function with a capital letter is treated as a composable when it is called without `new`. Functions of JavaScript such as `Number()` and `String()` are known and left alone.
- A function that uses `this`, or a variable that is assigned again (`let`, or the counter of a `for` loop), does not keep its identity. The code is still right, but what receives that function is not skipped. Prefer `const`.
- Only `.ts` and `.tsx` files of your project are changed. Files in `node_modules` are not.

## In a loop

Items in a loop are told apart by their position. When the order can change, wrap each one in `key()`, so that what a row remembers follows the item. Mark someone as here, then turn the list around:

::example concepts/keys

## Skipped by mistake

A composable is skipped when its arguments are the same object. If you change something inside a plain object, nobody notices:

```ts
const cart = { items: ["rice"] };
cart.items.push("salt"); // no composable runs again
```

Keep things that change in state. `mutableStateListOf()`, `mutableStateMapOf()`, and `mutableStateSetOf()` behave like an array, a `Map`, and a `Set`, and tell their readers.

## While you develop

Editing the inside of a composable shows at once and keeps the state. A `remember` whose text you changed starts over. The page loads anew when you change something else, such as a class, a constant, `meta`, or `load`.
