/** Files of an app that the pieces of code in skills/ take for granted. tests/skill.test.ts checks them together with this file. */
declare module "*/data/projects.ts" {
  interface Project { slug: string; name: string; summary: string }
  export const listProjects: () => Promise<Project[]>;
  export const findProject: (slug: string, signal: AbortSignal) => Promise<Project | null>;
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
declare module "*/strings.json" {
  const strings: { title: string };
  export default strings;
}
