---
title: Words and languages
description: Which words the components bring, and how to give them yours once for the whole app.
---
Nobody but you knows the language of your app. So most components ask for their words, and TypeScript reports the ones that are missing.

For words that are used in many places, give them once around the layout:

```ts
const Words = (content: () => void) => {
  CompositionLocalProvider([
    LocalLoadingLabels.provides({ loading: "Memuat", failed: "Gagal dimuat.", retry: "Coba lagi" }),
    LocalSelectLabels.provides({ search: "Cari", empty: "Tidak ditemukan" }),
  ], content);
};
```

| Name | For | Without it |
|---|---|---|
| `LocalLoadingLabels` | `UiStateContent`, `InfiniteList`, tables | A message while you develop says what is missing |
| `LocalDataTableLabels`, from `compose-typescript` | `DataTable` | The same |
| `LocalDateLabels`, from `compose-typescript/date` | Date and time pickers | The same |
| `LocalSelectLabels` | `SearchableSelect`, `MultiSelect` | English |
| `LocalAvatarLabels` | `Avatar`, `AvatarGroup` | English |
| `LocalStepperLabels` | `Stepper` | English |
| `LocalTreeLabels` | `TreeView` | English |

The players, the QR scanner, `Breadcrumbs`, `NumberStepper`, `Rating`, and `CodeBlock` have English words too. Change them with their own options, such as `labels`, `moreLabel`, and `copyLabel`.

`labels` of a single component wins over the words around it.

## From your files

With [strings.json](framework:/docs/languages) the words follow the language of the page: `LocalLoadingLabels.provides({ loading: stringResource("loading"), ... })`.

## From right to left

"Start" and "end" in the names of options follow the reading direction. Set `dir="rtl"` on the page, and the components turn around.
