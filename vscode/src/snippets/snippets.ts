import { entryOf } from "../catalog/catalog.ts";
import type { Import } from "../code/imports.ts";

export interface Snippet {
  /** What to type. */
  prefix: string;
  label: string;
  detail: string;
  /** Names to import. Those that start with "type " are types. */
  uses: string[];
  /** Imports of anything that is not from the framework. */
  other?: Import[];
  /** In the snippet language of VS Code. */
  body: string;
}

export const SNIPPETS: Snippet[] = [
  {
    prefix: "cpage", label: "Compose: page", detail: "A page with a title", uses: ["Text", "type PageMeta"],
    body: `export const meta: PageMeta = { title: "\${1:About}", description: "\${2:What this page is about.}" };

const \${3:About}Page = () => {
  Text("$1", { as: "h1" });
  $0
};
export default $3Page;
`,
  },
  {
    prefix: "cpageload", label: "Compose: page with load()", detail: "A page that gets its data while the site is built", uses: ["Text", "notFound", "type LoadContext", "type PageMetaBuilder", "type PageProps"],
    body: `export const load = async ({ params, signal }: LoadContext) => {
  const \${1:item} = await \${2:find}(params.\${3:slug}, signal);
  return $1 ?? notFound();
};

export const meta: PageMetaBuilder<typeof load> = ({ data }) => ({ title: data.\${4:title} });

const \${5:Item}Page = ({ data }: PageProps<typeof load>) => {
  Text(data.$4, { as: "h1" });
  $0
};
export default $5Page;
`,
  },
  {
    prefix: "ccomp", label: "Compose: component", detail: "A composable with one argument", uses: ["Text"],
    body: `export const \${1:Greeting} = (\${2:name}: \${3:string}) => {
  Text($2);$0
};
`,
  },
  {
    prefix: "cslots", label: "Compose: component with modifier and slots", detail: "Options, a modifier for the caller, and places for content", uses: ["Column", "Modifier", "type Content", "type WithModifier"],
    body: `export interface \${1:Panel}Props extends WithModifier {
  /** \${2:Shown above the content.} */
  \${3:header}?: Content;
}

export const $1 = ({ $3, modifier = Modifier }: $1Props, content: Content) => {
  Column({ modifier: Modifier.\${4:padding(16)}.then(modifier) }, () => {
    $3?.();
    content();$0
  });
};
`,
  },
  {
    prefix: "cviewmodel", label: "Compose: ViewModel", detail: "Loads data, and keeps what is shown", uses: ["UiState", "ViewModel", "mutableStateOf", "type State"],
    body: `export class \${1:Items}ViewModel extends ViewModel {
  private readonly shown = mutableStateOf<UiState<\${2:string[]}>>(UiState.loading);

  constructor(private readonly load: (signal: AbortSignal) => Promise<$2>) {
    super();
    this.refresh();
  }

  get \${3:items}(): State<UiState<$2>> { return this.shown; }

  refresh = (): void => {
    this.shown.value = UiState.refreshing(this.shown.value);
    this.viewModelScope.launch(async (signal) => {
      try {
        const data = await this.load(signal);
        if (!signal.aborted) this.shown.value = UiState.success(data);
      } catch (error) {
        if (!signal.aborted) this.shown.value = UiState.failed(this.shown.value, error, this.refresh);
      }
    });
  };$0
}
`,
  },
  {
    prefix: "crepository", label: "Compose: repository", detail: "What the app needs, and where it comes from", uses: ["type HttpClient"],
    body: `export interface \${1:Item} {
  id: \${2:string};
}
export interface $1Repository {
  list(signal: AbortSignal): Promise<$1[]>;
}

export const create$1Repository = (http: HttpClient): $1Repository => ({
  list: (signal) => http.get<$1[]>("\${3:/items}", { signal }),$0
});
`,
  },
  {
    prefix: "ctest", label: "Compose: test", detail: "Shows a composable, and looks at the page", uses: ["Text", "renderWithRouter"],
    other: [{ name: "expect", from: "vitest" }, { name: "test", from: "vitest" }],
    body: `test("\${1:shows the text}", () => {
  const screen = renderWithRouter(() => \${2:Text("Hello")}, { url: "/" });
  expect(screen.container.textContent).toBe("\${3:Hello}");$0
  screen.dispose();
});
`,
  },
  {
    prefix: "ctheme", label: "Compose: defineTheme", detail: "Names for colors, texts, and distances", uses: ["defineTheme", "mix"],
    body: `export const { theme, ThemeScope } = defineTheme({
  colors: {
    paper: { light: "\${1:#ffffff}", dark: "\${2:#14181a}" },
    ink: { light: "\${3:#14181a}", dark: "\${4:#eef2f0}" },
    accent: { light: "\${5:#0b6b4a}", dark: "\${6:#74d3a8}" },
    line: (t) => mix(t.colors.ink, 15, t.colors.paper),
  },
  fonts: { text: "\${7:system-ui, sans-serif}" },
  text: {
    title: { font: "text", size: "1.5rem", weight: 700, line: 1.2 },
    body: { font: "text", size: "1rem", line: 1.6 },
  },
  space: { small: 8, medium: 16, large: 24 },
  page: { background: "paper", color: "ink", text: "body" },
});
$0`,
  },
];

/** Not in the catalog, because apps only use it in tests. */
const TESTING: Record<string, string> = { renderWithRouter: "compose-typescript/testing" };

export const importsOf = ({ uses, other = [] }: Snippet): Import[] => [
  ...uses.map((use): Import => {
    const isType = use.startsWith("type ");
    const name = use.replace("type ", "");
    return { name, from: TESTING[name] ?? entryOf(name, isType ? "type" : "value")!, ...(isType && { isType }) };
  }),
  ...other,
];
