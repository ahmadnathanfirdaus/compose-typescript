---
title: Gestures and transitions
description: How values are animated without running composables on every frame, and how to listen to fingers.
---
## Animate a value

The `animate...AsState` functions follow a target. When the target changes halfway, the value turns around from where it is, at the speed that it has.

::example animation/spring

The important part is where the value is read. Inside `graphicsLayer(() => ...)` or `animatedStyle(() => ...)`, only the element is written. Read in the composable itself, the value would run it again on every frame.

| Function | Animates |
|---|---|
| `animateFloatAsState`, `animateIntAsState`, `animateDpAsState` | numbers |
| `animateColorAsState` | any CSS color, also from the theme |
| `animateValueAsState` | anything else, with a converter that turns it into numbers and back |
| `updateTransition` | several values with one state |
| `rememberInfiniteTransition` | values that never stop |
| `Animatable` | a value that you move from an event handler or an effect |

`spring()` is the default. It has no fixed length, and it keeps its speed when the target moves. `tween(300)` takes 300 ms along a curve. `keyframes()` passes through values on the way.

## Come, go, and change

`ExpandableContent`, `AnimatedVisibility`, `AnimatedContent`, and `Crossfade` animate whole parts of the page. They have a [page with examples](/components/animation). `animateContentSize()` is a modifier that eases to a new size.

## Between pages

Put `PageTransition` around the page in the layout. For elements that move from one page to the next, put a `SharedTransitionLayout` around it.

```ts src/main.ts
import { PageTransition, SharedTransitionLayout, createApp } from "compose-typescript";

export default createApp({
  pages: import.meta.glob("./pages/**/*.ts"),
  layout: (page) => SharedTransitionLayout(() => PageTransition({ transition: "fade" }, page)),
});
```

Then give the photo in the list and the photo on its page the same key:

```ts
const Photo = (id: number, src: string) => {
  Image({ src, contentDescription: "", modifier: Modifier.then(sharedElement({ key: `photo-${id}` })) });
};
```

The new page can be used at once. The old one is only a picture that leaves.

## Less motion

Many people turn animations off in the settings of their device, some because motion makes them ill. The framework follows that setting: values jump to their target, and only short fades remain. You do not have to ask for it.

## Gestures

Gestures are modifiers that you add with `then()`.

```ts
const Knob = () => {
  const x = remember(() => mutableStateOf(0));
  Box({
    modifier: Modifier.size(56).background(Colors.primary).borderRadius(Shapes.full)
      .graphicsLayer(() => ({ translationX: x.value }))
      .then(draggable({ orientation: "horizontal", onDelta: (delta) => { x.value += delta; } })),
  });
};
```

| Modifier | For |
|---|---|
| `clickable()`, `combinedClickable()` | a click; a double click and a long press |
| `draggable()`, `draggable2D()` | dragging along one line, or anywhere |
| `anchoredDraggable()` | dragging that ends at one of a few places |
| `transformable()` | pinching, turning, and moving, also with a trackpad |
| `nestedScroll()` | reacting to scrolling before or after the content does |
| `dragAndDropSource()`, `dragAndDropTarget()` | dragging one thing onto another |
| `pointerInput()` | everything else |

> A gesture cannot be made with a keyboard, and not everyone can make it with a finger. Always offer a button that does the same. The ready-made ones bring it: [reordering](/components/gestures), and [pulling](ui:/components/pull-to-refresh) and [swiping](ui:/components/swipe-to-dismiss) in Compose UI.

`draggable()` with one direction leaves the other one to the page. So a list still scrolls when a finger starts on something that can be moved sideways.
