# The framework

Everything here is from `compose-typescript`, unless an import says otherwise.

## State and effects

| Need | Use |
|---|---|
| A value | `remember(() => mutableStateOf(0))` |
| A list, map, set | `mutableStateListOf()`, `mutableStateMapOf()`, `mutableStateSetOf()`, used like the plain ones |
| Start over when an input changes | `remember(id, () => mutableStateOf(""))`, keys first |
| Follow from other state | a `const`; `remember(() => derivedStateOf(() => ...))` when it changes less often than its source |
| Survive a reload and the back button | `rememberSaveable(() => mutableStateOf(""))` |
| Work when something appears or changes | `LaunchedEffect(id, async (signal) => { ... })` |
| Subscribe and clean up | `DisposableEffect(true, () => { ...; return () => { ... }; })` |
| Async work after a click | `const scope = rememberCoroutineScope()`, then `scope.launch(async (signal) => { ... })` |
| The real element | `const ref = rememberElementRef<HTMLInputElement>()`, `ref.current` in handlers and effects |
| A value for everything below | `const LocalUnit = compositionLocalOf(() => "km")`, `CompositionLocalProvider([LocalUnit.provides("mi")], content)`, `LocalUnit.current` |

An effect needs a key; `true` means once. After every `await`, return when `signal.aborted`. A composable is skipped when its arguments are the same, so state that a child reads has to be state, and not a plain object that was changed.

## Layout

`Column`, `Row`, `Box` (layers on top of each other), and `Grid` are CSS, so they are right in exported HTML.

```ts
const Products = (products: { id: number; name: string }[]) => {
  Grid({ minColumnWidth: 220, gap: 16, modifier: Modifier.fillMaxWidth() }, () => {
    for (const product of products) key(product.id, () => Text(product.name));
  });
  Row({ wrap: true, horizontalArrangement: Arrangement.SpaceBetween, verticalAlignment: Alignment.CenterVertically }, () => {
    Text("Total");
    Text(products.length, { modifier: Modifier.align(Alignment.End) });
  });
};
```

- Arrangement is along the direction (`verticalArrangement` of a `Column`), alignment across it (`horizontalAlignment`). `Arrangement.spacedBy(16)` is the gap.
- A centered page: `Modifier.fillMaxWidth().widthIn({ max: 960 }).margin({ horizontal: "auto" }).padding({ horizontal: 20 })`.
- `padding` and `margin` take a number, or `{ horizontal, vertical, top, right, bottom, left }`.
- One child that sits elsewhere: `Modifier.align(Alignment.End)`. There is no `alignSelf`.
- `Grid` also takes `columns: { base: 1, md: 3 }`.
- `as: "main"`, `"nav"`, `"section"`, `"ul"`, ... sets the element. Every page needs one `<main>`; look whether the layout has it.
- Long lists that are all there: a loop up to about a hundred items, then `LazyColumn({ label }, ({ items }) => items(rows, { key: (row) => row.id }, (row) => ...))`.

## Modifier

```ts
const tile = Modifier.padding(16).md((m) => m.padding(32)).hover((m) => m.alpha(0.8)).borderRadius(12);
```

- Widths are upwards: `sm` 640, `md` 768, `lg` 1024, `xl` 1280 px. States: `hover`, `focus`, `active`, `disabled`, `selected`, `checked`, `expanded`, `invalid`, `dark`. They do not nest.
- Show something at some widths only: `Modifier.then(visibleIn({ from: "md" }))`. Another structure on phones: `rememberIsScreenFrom("md")`, which is `false` in exported HTML.
- For screen readers: `Modifier.semantics("Delete Ana")` or `.semantics({ role: "group", label: "..." })`. Other attributes: `.attr("role", "alert")`. `visuallyHidden` is a modifier for text that is only read aloud. `Announcement("3 orders found")` says a change; compose it all the time, with `""` while there is nothing to say.
- The focus: `const field = remember(() => new FocusRequester())`, `Modifier.focusRequester(field)`, and `field.requestFocus()` in a handler or an effect. Move it when the button that had it goes away or is switched off. `Modifier.then(keepFocusInside())` on a list does that for rows that are removed.
- Gestures and animations are added with `then()`: `Modifier.then(draggable({ onDelta }))`, `.then(animateContentSize())`.
- A value that changes on every frame: `Modifier.graphicsLayer(() => ({ translationY: lift.value }))`.
- To come and go with motion: `AnimatedVisibility(isOpen.value, content)`, `ExpandableContent`, `AnimatedContent`, `Crossfade`.

## Pages

A file in the `pages` folder of `createApp()` is a page: `pages/about.ts` is `/about`, `pages/notes/[slug].ts` is `/notes/anything`, `pages/404.ts` is for unknown addresses. New files need no registration. The composable is the default export.

```ts src/pages/projects/[slug].ts
import { notFound, type LoadContext, type PageMetaBuilder, type PageProps } from "compose-typescript";
import { Text, Typography } from "compose-typescript/ui";
import { findProject, listProjects } from "../../data/projects.ts";

export const staticPaths = async () => (await listProjects()).map(({ slug }) => ({ slug }));

export const load = async ({ params, signal }: LoadContext) => (await findProject(params.slug, signal)) ?? notFound();

export const meta: PageMetaBuilder<typeof load> = ({ data }) => ({ title: data.name, description: data.summary });

const ProjectPage = ({ data }: PageProps<typeof load>) => {
  Text(data.name, { as: "h1", style: Typography.headline });
  Text(data.summary, { as: "p" });
};
export default ProjectPage;
```

- `load()` never runs in the browser. Write it in the page itself as `export const load`. What it returns has to survive JSON: no `Date`, no class.
- `staticPaths()` is needed for `[slug]` in exported pages. Without it the build skips the file with a warning.
- `Link({ href: "/projects" }, () => Text("Projects"))`. From code: `const router = LocalRouter.current` while composing, then `router.navigate("/projects")`. `rememberRoute()` has the path and its values, `rememberQuery("tab")` a value of the query.
- `createApp({ layout: (page) => { Header(); page(); } })` stays while pages change.

| `createApp({ rendering })`, or `export const rendering` of a page | The HTML is made | Data |
|---|---|---|
| nothing, or `"export"` of a page | once, while building | `load()` while building |
| `"server"` | for every request, with `node dist-server/server.mjs` | `load({ request, cookies, response })` |
| `"app"` in `createApp`, `"browser"` in a page | on the device | no `load()`: a ViewModel |

Look into `src/main.ts` which one the project uses before you write `load()`.

## Forms

A form needs no ViewModel of its own. This one shows errors of a server too:

```ts
import { Arrangement, Column, Form, Modifier, Rules, rememberFormState } from "compose-typescript";
import { Button, Colors, Select, Shapes, Text, TextField } from "compose-typescript/ui";
import { HttpError, createHttpClient } from "compose-typescript/network";

const http = createHttpClient({ baseUrl: "/api" });
const SIZES = [{ value: "s", label: "Small" }, { value: "l", label: "Large" }];

/** What a 422 says about the fields, such as { email: "Taken." }. Anything else that fails is a sentence for the whole form. */
const errorsOf = (error: unknown): Record<string, string> => {
  const { errors } = ((error instanceof HttpError && error.status === 422 && error.body) || {}) as { errors?: Record<string, string> };
  return errors && Object.keys(errors).length ? errors : { "": "The order was not sent. Try again." };
};

export const OrderForm = ({ onSent }: { onSent: () => void }) => {
  const form = rememberFormState({
    initial: { email: "", size: "" },
    rules: {
      email: [Rules.required("We need this to answer you."), Rules.email("This is not an email address.")],
      size: Rules.required("Choose a size."),
    },
    onSubmit: async (values, { signal }) => {
      try {
        await http.post("/orders", values, { signal });
      } catch (error) {
        return { errors: errorsOf(error) };
      }
      onSent();
    },
  });
  Form({ state: form, label: "Order" }, () => {
    Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(16), horizontalAlignment: "stretch" }, () => {
      TextField({ label: "Email", type: "email", autocomplete: "email", ...form.field("email") });
      Select({ label: "Size", placeholder: "Choose", options: SIZES, ...form.field("size") });
      if (form.error) Text(form.error, {
        color: Colors.onErrorContainer, modifier: Modifier.attr("role", "alert").background(Colors.errorContainer).borderRadius(Shapes.medium).padding(12),
      });
      Button({ type: "submit", loading: form.isSubmitting, loadingLabel: "Sending" }, () => Text("Order"));
    });
  });
};
```

- `form.field("email")` brings value, change, error, and name for the fields of both design systems, checkboxes and switches included. Spread it last.
- Return `{ errors }` from `onSubmit` with the names of the fields. `""` is for the whole form, and so is a name that no field has: both are in `form.error`. Without a message in it, the form counts as sent. An exception is not turned into an error, so catch it.
- Sending with mistakes moves the focus to the first wrong field, also for errors of the server. What was typed stays, and an error of the server goes away once its field is changed.
- `loading` shows a spinner in place of the text, keeps the focus, and ignores presses. `loadingLabel` is only read aloud.
- To empty a form after sending, pass the values: `form.reset({ email: "", size: "" })`. Without them it goes back to what was sent last.
- For a thank-you in place of the form, keep a state next to the form and compose one or the other.
- `Rules.required` and `Rules.email` ignore spaces at the ends, and `Rules.length({ min: 20 }, text)` counts them. All rules but `required` accept an empty field. A rule of your own: `(value, { values }) => (value < values.start ? "Too early." : null)`.
- `saveable: true` keeps the text over a reload and the back button, until the form leaves the page. Leave secrets out: `saveable: { except: ["password"] }`.
- Lists: `form.list("phones")`. Steps: `await form.validate(["name"])`. A server that is asked while typing: `Rules.async(async (value, { signal }) => ...)`.
- One field without a form needs only `mutableStateOf`.

## Languages

```ts src/resources/strings.ts
import { createStringResources } from "compose-typescript";
import en from "./values-en/strings.json";
import id from "./values/strings.json";

export const { stringResource, pluralStringResource, stringArrayResource, getString } =
  createStringResources({ default: id, translations: { en } });
```

`createApp({ i18n: { locales: ["id", "en"] } })`: the first language has no prefix, the others do (`/en/projects`). `Link` stays in the language. Import these functions from the file of the project. `stringResource("title")` works only while composing; in handlers use `getString(locale, "title")` with `const locale = rememberLocale()` from above. A project with `strings.json` gets every new text in all its languages.

## Errors

`ErrorBoundary({ fallback: (error, retry) => ... }, content)` keeps a broken part from taking the page with it. `createApp({ onError })` hears about all of them.
