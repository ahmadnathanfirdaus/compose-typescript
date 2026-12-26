/**
 * What the pieces of code on the pages take for granted: files of the app around them, and names that an earlier
 * piece introduced. tests/snippets.test.ts checks every piece together with this file.
 */
declare module "*/data/projects.ts" {
  interface Project { slug: string; name: string; summary: string }
  export const listProjects: () => Promise<Project[]>;
  export const findProject: (slug: string, signal: AbortSignal) => Promise<Project | null>;
}
declare module "*/data/dashboard.ts" {
  export const dashboardOf: (session: string, signal: AbortSignal) => Promise<{ name: string }>;
}
declare module "*/data/menu.ts" {
  export const loadMenu: () => Promise<{ href: string; label: string }[]>;
}
declare module "*/layout.ts" {
  export const Header: (menu: { href: string; label: string }[]) => void;
  export const Footer: () => void;
}
declare module "*/video-post.ts" {
  const VideoPost: (p: { src: string }) => void;
  export default VideoPost;
}
declare module "*/domain/article.ts" {
  export interface Article { id: number; title: string }
  export interface ArticleRepository { latest(signal: AbortSignal): Promise<Article[]> }
}
declare module "*/data/article-api.ts" {
  import type { HttpClient } from "compose-typescript/network";
  import type { ArticleRepository } from "*/domain/article.ts";
  export const createArticleApi: (http: HttpClient) => ArticleRepository;
}
declare module "*/di/container.ts" {
  import type { ArticleRepository } from "*/domain/article.ts";
  export const articles: ArticleRepository;
}
declare module "*/articles-view-model.ts" {
  import type { MutableState, UiState } from "compose-typescript";
  import { ViewModel } from "compose-typescript";
  import type { Article, ArticleRepository } from "*/domain/article.ts";
  export class ArticlesViewModel extends ViewModel {
    constructor(repository: ArticleRepository);
    readonly articles: MutableState<UiState<Article[]>>;
  }
}
/** The two files with texts on the page about languages. */
declare module "*/strings.json" {
  const strings: {
    projects_title: string;
    projects_greeting: string;
    projects_count: { one: string; other: string };
    projects_steps: string[];
  };
  export default strings;
}

declare const http: import("compose-typescript/network").HttpClient;
declare const stringResource: (key: string) => string;
declare const pluralStringResource: (key: string, quantity: number) => string;
declare const pages: import("compose-typescript").AppOptions["pages"];
/** The pages about errors and logging. */
declare const Comments: (postId: string) => void;
declare const postId: string;
declare const Sentry: { captureException(error: unknown, options: { tags: Record<string, string> }): void };
declare const lines: import("compose-typescript").MutableState<string[]>;
declare const Entry: (line: string) => void;
declare const cart: object;
declare const item: object;
declare const error: unknown;
/** The pages about Basic components and themes. */
declare module "*/theme.ts" {
  export const ThemeScope: (changes: { mode?: "light" | "dark"; colors?: Record<string, string> }, content: () => void) => void;
}
declare const inter: import("compose-typescript").FontFile;
declare const Hero: () => void;
declare const checked: boolean;
declare const onCheckedChange: (checked: boolean) => void;
declare const value: string;
declare const onValueChange: (value: string) => void;
declare const options: { value: string; label: string }[];
declare const CHECKED: string;
declare const EMPTY: string;
declare const ARROW: string;
declare const isOpen: import("compose-typescript").MutableState<boolean>;
declare const onDismissRequest: () => void;
declare const people: { id: number; name: string; age: string }[];
declare const average: string;
declare const sort: import("compose-typescript").MutableState<import("compose-typescript").TableSort | null>;
declare const emailError: string | undefined;
declare const city: import("compose-typescript").MutableState<string>;
/** The page about forms. */
declare const api: {
  signUp(values: object): Promise<{ isTaken: boolean }>;
  isTaken(name: string, signal: AbortSignal): Promise<boolean>;
  save(values: object): Promise<void>;
  cities(request: { query: string; cursor: string | null; signal: AbortSignal }): Promise<{ items: { id: number; label: string }[]; nextCursor: string | null }>;
};
/** The pages about tables. */
interface Order { id: number; customer: string; total: number }
declare const money: (amount: number) => string;
declare const theme: import("compose-typescript").Theme & { colors: { ink: string } };
/** The page about the developer panel. */
declare const shopTheme: import("compose-typescript").AppTheme<{ space: { s: number; m: number } }>;
/** The guide of Compose Material. */
declare const Orders: () => void;
declare const SaveIcon: () => void;
declare const save: () => void;
/** Paths of icons, for Compose Material. */
declare const TOOLS: string;
declare const PEOPLE: string;
declare const PEN: string;
declare const CROSS: string;
