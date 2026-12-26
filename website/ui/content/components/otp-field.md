---
title: Code field
description: A code of a few digits from a message, which can be pasted as a whole.
components: OtpField
looks: otpField
---
A code from a message, a mail, or an app. It is one text field, so pasting works, and phones offer the code from the message.

::example otp-field/code

- `onComplete` runs when every place is filled. Check the code there, so nobody has to press a button.
- `accepts: "letters"` takes letters too, as capitals.
- `masked` shows dots, for a PIN.
- `groups: [3, 3]` puts a sign in the middle.

## Keyboard

| Key | What it does |
|---|---|
| Digits | Fill the next place |
| Backspace | Deletes the last one |
| Left, right | Move between the places |

## Do and do not

do: Offer a way to get a new code next to it.
do: Say what is wrong in `error`, and leave the code there.
not: Use it for a password. That is a [SecureTextField](/components/text-field).

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
