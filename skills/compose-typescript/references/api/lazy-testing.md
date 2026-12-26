# compose-typescript/lazy/testing

## Functions, classes, and constants

```text
FakePage = class ()
FakePage: screen, width, columns, gap, above, box, app, list, scroller, items, position, texts
FakePage.heightOf(el: Element): number
FakePage.show(content: () => void)
FakePage.frame()
FakePage.scrollTo(at: number)
FakePage.scrollBy(delta: number)
FakePage.topOf(text: string): number | null
FakePage.blank(): number
FakePage.listHeight(): number
FakePage.close()
```
