---
title: For everybody
description: What the components do for people who use a keyboard, a screen reader, large text, or strong contrast, and what is left to you.
---
## What the components do

- **Keyboard.** Everything works without a mouse. The page of a component has a table with the keys. Every gesture has a button that does the same.
- **Focus.** A line in the color of the text goes around what has the focus. It stays when you change the look.
- **Screen readers.** Components have the right element, a role, and a state. Those that show only an icon ask for a `contentDescription`.
- **Contrast.** Text has at least 4.5:1 on every surface, and the shape of a control 3:1. [Tokens](/tokens#contrast) shows the numbers.
- **More contrast.** For people who asked their device for it, quiet text and lines get stronger.
- **Contrast themes of Windows.** Keys get a line, and signs keep their shape.
- **Fingers.** On touch screens, a key reacts within 44 px, also when it looks smaller.
- **Less motion.** Nothing moves for people who asked for that.

## What is left to you

do: Write labels that make sense alone. "Delete the photo" is better than "Delete" ten times on a page.
do: Use one `h1` per page and the other headings in order.
do: Say in words what a color says.
do: Go through your page with the Tab key once.
not: Set a color for text without looking at the contrast.
not: Move the focus without a reason.
not: Take away the ring around the focus.

## What was not checked

Nobody has listened to the components with VoiceOver, TalkBack, or NVDA yet. The roles, names, and states are tested by programs. The framework has a [list of what still needs a person](framework:/docs/browsers).
