# compose-typescript/testing

## Functions, classes, and constants

```text
countRuns(action: () => unknown): Promise<RunCount>
renderWithRouter(content: Content, options?: { url?: string; i18n?: I18nConfig }): TestScreen
```

## Types

```text
type RunCount: total: number; byName: [name: string, runs: number][]
type TestScreen: container: HTMLElement; router: Router; dispose(): void
```
