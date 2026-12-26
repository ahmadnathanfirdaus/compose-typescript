---
title: Versions
description: What may change in which version, and how long old names stay.
---
Both packages, `compose-typescript` and `create-compose-typescript`, always have the same version. What changed is in the [list of changes](https://github.com/ahmadnathanfirdaus/compose-typescript/blob/main/CHANGELOG.md).

## Before 1.0

| Version | What may change |
|---|---|
| `0.2.x` to the next `0.2.x` | Repairs, and new things that nobody has to use. Your code goes on working |
| `0.2` to `0.3` | Names and behavior may change. There is a page that lists all of it, and a command where a computer can do it |

`"compose-typescript": "^0.2.0"` in `package.json` only takes the first kind.

An old name stays for one more version like `0.3`. Editors strike it through and say what to use instead. In the dev server, a wrong use says so in the console.

## What counts as public

Everything you can import from `compose-typescript` and the other entries in its `package.json`. These may change at any time:

- the class names and `data-k-` attributes in the HTML, and the order of elements inside a component
- files you only reach with a path into the package, such as `compose-typescript/src/...`
- how Compose UI looks in details, such as a shade or a pixel. Larger changes to the look only come with a version like `0.3`

Do not write tests that compare the HTML of a component with a copy. Find things by their role and their words, as people do.

## Repairs

Only the newest version gets repairs. Report a mistake in the [issues](https://github.com/ahmadnathanfirdaus/compose-typescript/issues), if possible with a small example.

## What it needs

Vite 8 and Node 22.12, or newer. When a version like `0.3` needs more, the list of changes says so. [Browsers and limits](/docs/browsers) says which browsers work.
