---
title: Basic text and fields
description: Text and fields without a look. They bring the element, the keyboard, and what screen readers need.
components: BasicText, BasicRichText, BasicTextField, BasicTextArea, BasicSecureTextField, BasicFieldLabel, BasicFieldMessage, BasicTextCounter, Form
---
Basic components bring the right element, the keyboard, and what screen readers need. The look is yours.

## Text

`BasicText("Hello")` writes `<span>Hello</span>` and nothing else. Options add only what they name:

```ts
BasicText("Opening hours", { as: "h2", style: { fontSize: "1.5rem", fontWeight: 600 }, maxLines: 2 });
```

`ProvideTextStyle` and `LocalContentColor` set the style and color for everything below them. Use `BasicRichText` for a paragraph with links or bold words.

## A field

::example basic-text/fields

`BasicTextField` is one `<input>`. Style it with `modifier`.

```ts
BasicTextField({ label: "City", value: city.value, onValueChange: (text) => (city.value = text) });
```

`label` is the name for screen readers. When people should see a label, use `rememberField`:

```ts
const field = rememberField({ label: "Email", error: emailError, supportingText: "For the receipt" });
BasicFieldLabel(field);
BasicTextField({ field, value, onValueChange });
BasicFieldMessage(field);
```

The label, the field, and the message are now connected, wherever you put them. An error marks the field as invalid and is read aloud. For a checkbox or another control, use `modifier: field.controlModifier`.

## Draw around the text

`decorationBox` gets the text as `field`. Put anything around it:

```ts
BasicTextField({
  label: "Price", value, onValueChange,
  modifier: Modifier.border(1, "#ccc").padding(12),
  decorationBox: (field) => Row(() => { BasicText("$"); field(); }),
});
```

- `modifier` styles the box, `inputModifier` the text inside it.
- A click anywhere in the box goes to the text. Buttons in it still work, and the keyboard of a phone stays open.
- The second argument tells whether the field has the focus, is enabled, and is invalid.
- The focus ring is drawn around the box. Change it with `Modifier.focusWithin((m) => ...)`.

## Longer texts and passwords

`BasicTextArea({ autoGrow: true, rows: 2, maxRows: 8 })` grows with the text. If a modifier adds padding or a border, pass both sides together as `verticalPadding`, so the rows are counted right.

`BasicSecureTextField` hides the characters. Its `decorationBox` also gets `isVisible` and `toggleVisibility` for a button that shows them.

## Forms

`Form` is a real `<form>`: Enter sends it, and the browser can fill it in. When it is sent with a wrong field, the first of them gets the focus. The guide about [forms](/docs/forms) has values, rules, and sending.

## Options

::components
