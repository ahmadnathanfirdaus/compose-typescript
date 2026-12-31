---
title: Developer panel
description: See what goes wrong on a page, which composable drew something, what it remembers, and why it runs, on the page itself.
---
The dev server puts a round button in a corner of every page. It tells you when something is wrong, and leads to the panel with the details. **Alt+Shift+C** (**⌥⇧C** on a Mac) opens the panel directly. Nothing of it is in your build.

## The button

| What you see | What it means |
|---|---|
| A red number | That many errors happened on this page |
| An orange edge with a dot | There is a [finding](/docs/dev-panel#findings): something is slow, stays in memory, or keeps people out |
| A turning ring | The page is being compiled, or takes over your last edit |

Press it for a small menu:

- **Findings**, one line each. Click one to open its place in your editor
- **Route**: which page this is, how it is [rendered](/docs/rendering), and what decided that
- **Runs**: how often the composables on the page ran, and how often they were skipped
- **Open the panel**
- **Move to the next corner**. You can also drag the button. It stays where you put it
- **Hide until the next start** of the dev server. An error still shows the button

An edit clears the findings. What is still wrong shows up again. The Findings tab of the panel has all of them, with what to do.

### Runs for nothing

A composable is [skipped](/docs/composables#running-again) when its arguments are the same. When a call ran again ten times only because an argument was another object with the same content, it becomes a finding: "Card ran 12 times for nothing: tags is another object with the same content." Keep the object with `remember()`, or make it outside of the composable.

### Loops

A composable that changes what it reads would run without end:

```ts
const CartPage = () => {
  const total = remember(() => mutableStateOf(0));
  Text(`Total ${total.value}`);
  total.value = total.value + 1; // wrong: every run causes the next one
};
```

After 100 runs in a row this stops with an error. In the dev server, the error says how it came about, also when several composables or effects are part of it: "CartPage writes `total` in line 4, and reads it in line 3 of src/pages/cart.ts."

Some loops are slower. An effect that changes its own key a frame later starts again with every frame. The page works, but the computer never rests. After two seconds this becomes a finding with the same kind of sentence. It is not stopped. Animations and clocks that start only once are not reported.

When a loop leaves the browser no time at all, the page freezes and the button cannot change. The sentence is then in the console of the browser, without lines.

## The panel

| Tab | Answers |
|---|---|
| Composables | What is this, where is it in the code, and what does it hold? |
| Findings | What is slow, stays in memory, or keeps people out, and what helps? |
| Runs | What runs again, and why? |
| Recording | What did this click start, one after the other, and how long did it take? |
| Log | What did `Log` write, and what failed? |
| Network | What did the server do, who asked for what, and how does the page look when it goes wrong? |
| Page | Which route is this, with which data, which routes are there, and which values does the theme have? |

## Routes

The Page tab lists every route of the app, with the file that answers it and how it is rendered: at build time, for every request, or in the browser. Click a route to go there. A route with names in brackets, such as `/blog/[slug]`, has a field for each; press Enter or Go, and the page opens at the address that was made from what you typed. The filter finds a route in a large app, and the file opens in your editor.

## What is this?

Press the button with the arrow, then click something on the page. The page does not notice the click. The panel shows

- where the composable is called and where it is written. Click a place to open it in your editor
- the composables around it
- its arguments, by name
- its state: everything it keeps with `remember`, `rememberSaveable`, or a ViewModel, by the name of the variable
- its effects with their keys, and the CompositionLocals at this place

This also works for a dialog that is open. With the keyboard, the arrow keys go to the composables around an element, Enter takes one, and Escape stops.

## Change a state

Texts, numbers, and switches of a state can be changed in the panel, also deep inside: a field of an object in a state, an entry of a state list, or a state in a ViewModel. Press Enter, and the page follows. What is not in a state is only shown, because nothing would run again.

### Who uses a state?

Press "Used by" next to a state to see who reads it and who writes it. Readers are the composables on the page now, also those that read it through `derivedStateOf`. Writers are listed with their line once they write, from the moment the panel is open.

## The tree

It starts with the composables that you wrote. "And what they call" adds `Column`, `Text`, and other components at the places where you use them, "Everything" what is inside of those. The filter looks at names, keys, and the first text among the arguments.

Next to each name is how often this composable ran and how often it was skipped since it came onto the page. Counting starts with the page, so nothing is missing when you open the panel later. "1 run, 0 skips" means that it was drawn once and has been left alone since.

## Why does it run?

While the panel is open, composables that run again get a frame on the page, and the Runs tab lists them with their reasons. Reasons from before you opened it are not known. Open one to see:

- **State total of CartPage changed**, with the line that changed it
- **Argument post changed**
- **Argument options is another object with the same content.** This run was for nothing. Keep the object with `remember()`, or make it outside of the composable
- a static CompositionLocal around it changed, its code changed, or it was asked to

More than ten runs in a second are marked. "ms" is the time a composable took without other composables in it. Safari only measures whole milliseconds, so look at the sum of many runs there.

State that you read inside of `Column(() => { ... })` runs the Column again, and not the composable around it. The list then shows "Column in CartPage".

Press Clear, do one thing on the page, and look at what is in the list.

## Findings

The most expensive ones come first. "Show in the tree" leads to the composable, and the pointer over a finding frames it on the page.

### Work and traffic for nothing

| Finding | When |
|---|---|
| Runs for nothing | See [above](/docs/dev-panel#runs-for-nothing) |
| A state is read too high up | A composable reads a state, one child needs it, and at least 200 others are asked each time whether they have to run too. From 50 on when that takes more than 2 ms |
| A loop without `key()` | An entry came or went, and the rows after it ran again with what their neighbor had |
| A long list | More than 300 rows, five windows high or more. [LazyColumn](/docs/lists) keeps only those near the window |
| A large page | More than 5,000 elements |
| A picture | Twice as wide and high as its place needs on a fine screen, without a size, or loaded far below the window without `loading: "lazy"` |

"Read too high up" looks like this:

```ts
const Total = ({ amount }: { amount: number }) => Text(`Total ${amount}`);

const CartPage = ({ names }: { names: string[] }) => {
  const total = remember(() => mutableStateOf(0));
  Total({ amount: total.value }); // CartPage runs again with every change, and asks all of its rows
  for (const name of names) key(name, () => Text(name));
};
```

Hand over the state itself, `Total({ amount: total })`, and read `amount.value` inside of `Total`. Then only `Total` runs.

### Stays in memory

Open a page, leave it, and do that again. What its composables and ViewModels started has to be over by then. If not, it becomes a finding with the line that started it:

- intervals, and loops of `setTimeout` or `requestAnimationFrame`
- listeners on the window, the document, and other things that stay
- requests that nobody waits for anymore. Only `GET`, because what you save should arrive
- `WebSocket` and `EventSource`

```ts
DisposableEffect("tick", () => {
  const timer = setInterval(() => console.log("tick"), 1000);
  return () => clearInterval(timer); // without this, one more interval stays with every visit
});
```

It takes two visits, because something that you start once for the whole app is no mistake.

ViewModels that are **probably** still in memory are listed too. A page cannot ask the browser to clean up, so this can take minutes, and it is a hint and no proof. For the proof, open the Memory tab in Chrome, take a heap snapshot, look for the name of the ViewModel, and open "Retainers". Pages that `retain()` keeps for the back button are left out.

State lists, maps, and sets that got 1,000 entries one by one and never lost any are found as well. A plain `Map` that you use as a cache is not seen.

### Not everybody can use this

Fields, buttons, and links without a name, a click on something that is no button, and text with too little contrast. Contrast is checked for what is in the window, and only on a plain color. This does not replace trying the page with the keyboard and a screen reader.

## Recording

Press Record, do one thing on the page, and press Stop. You see each click or key press with everything that ran because of it, also later, after a timer or a request. Open one to see which state changed in which line, and the composables that ran, one inside of the other, with their times.

"Save" writes a file, and "Open" reads one, for example from a colleague. It has names, lines, and times, the path of the page, and the texts of the buttons that were pressed, but no values. Choose a second recording to compare the two: record, repair, record again.

While it records, the other tabs count nothing, so that you measure your app and not the tools. The dev server is slower than your build all the same, so compare numbers with each other and not with a goal.

"Names in the Performance panel of the browser" puts your composables next to layout and paint in the tools of the browser. Chrome shows them in a track of their own. The choice lasts until you close the tab.

## Log

The last lines of [`Log`](/docs/logging) and the last errors, also from before the panel was open, with the line they come from. Filter by level, tag, or text.

## Network

The network tab of your browser is better at headers, sizes, and times. This tab shows what it cannot see: the server, the reasons, and what would happen if.

### Pretend

Loading, empty, and error states are hard to see when everything works. Choose what should go wrong, and press Start:

| Choice | What happens |
|---|---|
| Slow | Every request takes 1, 3, or 15 seconds longer. 15 seconds is more than [`createHttpClient()`](/docs/networking) waits, unless you gave it another limit |
| Offline | Requests fail as without a connection |
| Status 500 | Requests are answered with an error, and `load()` fails |
| Empty lists | Every list in the answer of a GET and in the data of `load()` is empty. Other values stay, also a number that says how many there were |

Leave the address empty for all requests, or type one, such as `/api/news` or `/api/*`. For `load()` it is the address of the page. Several rules can be on at the same time.

It counts for requests of `createHttpClient()` in the browser and for `load()`. It does not count for `fetch()` that you call yourself, for actions, and for connections that stay open. Status 500 and Offline send nothing, so a POST does not reach your server. A cache is left out while something is pretended, and what is pretended never gets into it.

"Load the page again" shows the page from the start, also the `Placeholder` of a [streaming page](/docs/rendering). "Only load() again" is what happens after a click on a link.

While something is pretended, the page says so at the bottom, also when the panel is closed. It counts for this tab only and ends when you close it.

### Requests

Requests of the browser and of the server, the newest first. Open one to see more.

In the browser, for requests of `createHttpClient()`:

- the ViewModel that asked, and the lines of your code that led to it
- whether the answer came from the cache, or from the same request that was already on its way
- every try, with its status
- what your interceptors added, changed, or took away

On the server, for `load()`, `loadLayout()`, actions, and routes of `src/api`:

- how long it took, and what failed, with the line
- every `fetch()` that it made: the address, the status, the time, and the answer when it is JSON of up to 64 KB. Other ways to ask, such as a driver of a database, are not seen

The name of the ViewModel is known when the request gets the `signal` of `viewModelScope.launch()`, which it should get anyway.

### Page data

What `load()` and `loadLayout()` gave to the page, how much of the HTML each part takes, and which parts were probably never read. "Probably", because a part that only shows after a click is unread until somebody clicks, and because a part that is copied as a whole counts as read.

To find that out, the fields of the data are getters until they are read for the first time. This only happens while the panel is open, or when the data is larger than 20 KB. In `console.log(data)` you then see `(...)` in place of a value that nobody has read yet.

### Realtime

Messages of `createRealtimeClient()` in both directions, also those that were not sent because there was no connection, and events of `createEventStream()`.

### Try the API

A form for the routes of `src/api`: choose a route and a method, fill in the names in brackets, the query, and the JSON, and send it. The request is real. It comes from the page with the cookies of your browser, under the same rules as every other request.

### What becomes a finding

- the same GET twice at the same time
- a GET that starts as soon as another one is done, but has nothing of its answer in its address, headers, or body. `Promise.all()` would start both at once. In the browser this is only noticed for requests with the same `signal`
- more than 10 KB from `load()` that was probably never read

### Secrets

Values of cookies, of `Authorization`, and of everything whose name sounds like a password, a token, or a key are shown as `[covered]`, in headers, addresses, JSON, and messages. The dev server covers them before it sends anything to the page. Names that you added with [`configureLog({ redact })`](/docs/logging) count as well. A secret without such a name, for example in the path of an address, cannot be recognized.

Only pages of the dev server itself get an answer about requests of the server. With `--host`, another device in your network sees only its own requests.

## The page next to the panel

When the panel opens, the page gets a frame of its own next to it, and behaves as in a smaller window: breakpoints, `vw`, and everything with `position: fixed` follow the frame. The address, the title, the back button, and a reload of the tab stay those of the page. Hot reload and errors show up in the frame.

To get into the frame, the page has to load once more. This comes along:

- what is in the fields, except passwords, fields for card numbers, and chosen files
- where the page is scrolled to
- everything in `rememberSaveable`

State that you keep with `remember` starts again. If that would close a dialog, or empty a password that you typed, the panel opens over the page first and leaves the choice to you. Closing the panel does not load anything: the frame then fills the window. The next reload of the tab is without a frame.

Opening the panel asks the server for the page three times, and a reload of the tab with the panel open twice. Something that a page shows only once, such as a message after signing in, may be gone by then.

The button next to the arrow lays the panel over the page again, and remembers that for next time.

### When it cannot work

The panel then lies over the page and says why:

- the page forbids frames with `X-Frame-Options` or a `Content-Security-Policy`. `SAMEORIGIN` and `frame-ancestors 'self'` are fine
- the page leaves every frame by itself
- another page shows yours in a frame already

Links to other websites, such as the page of a sign-in provider, open in the whole tab. When you come back, the frame is there again. `window.parent` is the page itself, as without a frame, but `window.top` is not.

## Sizes and breakpoints

The ruler above the page has the [breakpoints](/docs/styling) of your app, with the widths from `createApp({ breakpoints })`. Click a number to go to the first width of a breakpoint, or to the last one below it. Those are the two widths where layouts break.

You can also drag the right edge of the page, type a size, or choose a phone, tablet, or desktop from the list, and turn it. A page that does not fit is drawn smaller. "Several sizes" shows a phone, a tablet, and a desktop next to each other. All of them follow when you go to another page in one of them.

With the keyboard, the arrow keys move the edge by 10 px, and with Shift by 1 px. Page Up and Page Down go to the next breakpoint.

Only the size is that of a device. The browser engine, the keyboard on the screen, and the safe areas are those of the browser you are in, so try a real phone before you publish. Start the dev server with `--host`, and "Real phone" shows a QR code with the address of the page in your network. Everybody in that network can then open it.

## Try the page out

"Look" above the page has switches for light and dark, text at 150% and 200%, right to left, and the density when the page uses Compose UI. Without a frame they are in the Page tab. Light and dark is the setting of your app, so it stays. The others end when you close the tab of the browser. Text size changes `rem`, but not the widths of breakpoints, which follow the setting of the browser.

A page cannot turn on reduced motion for its own styles. Use the settings of your system, or in Chrome the Rendering tab of the developer tools.

A design system of your own can offer choices too:

```ts
if (import.meta.env.DEV) {
  offerThemeChoice(shopTheme, "density", { compact: { space: { s: 4, m: 8 } }, roomy: { space: { s: 12, m: 24 } } });
}
```

## Place and keys

Move the panel to the right, the bottom, or the left with the button at the top, and drag its edge to resize it. On a narrow screen it is always at the bottom.

Alt+Shift+C opens the panel, leads from the page into it, and closes it from there. It works in the frame and outside of it. Escape closes it as well. The focus then goes back to where it was.

The button is the last stop of the Tab key on every page. Enter opens its menu, and Escape closes it.

## Tests and turning it off

The page cannot find the panel with its own queries, and neither can Playwright. In a browser that is driven by a test there is no button either, so nothing is in the way of a click. The keys still work.

Turn all of it off, with the button, the counting, and the search for findings:

```ts vite.config.ts
import composeTs from "compose-typescript/vite";
import { defineConfig } from "vite";

export default defineConfig({ plugins: [composeTs({ devPanel: false })] });
```
