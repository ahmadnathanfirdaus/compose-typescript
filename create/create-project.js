import { existsSync } from "node:fs";
import { appendFile, cp, mkdir, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import { basename, join, resolve } from "node:path";

const TEMPLATES_FOLDER = join(import.meta.dirname, "templates");

/** What can be made, in the words of the question. */
export const TEMPLATES = {
  site: "a website, exported to HTML",
  app: "an app in the browser, with a ViewModel, layers, and tests",
  library: "a package of components for others, with a page to try them, and tests",
};
/** Where the look comes from. A package of components has a theme of its own, so it is not asked for one. */
export const DESIGNS = {
  "compose-ui": "Compose UI, where height says what can be pressed",
  material: "Compose Material, the components of Material Design",
  none: "a design of your own, with only the framework",
};
export const DEFAULTS = { template: "site", design: "compose-ui" };
export const hasDesign = (template) => template !== "library";

/** The folders a project is put together from. A later one wins. What is the same in several projects is in one of them only. */
const partsOf = (template, design) => ({
  site: ["base", design, "site", `site-${design}`],
  app: ["base", "tested", design, "app", `app-${design}`],
  library: ["base", "tested", "library"],
})[template];
/** Where a kind of project has its pages. The `_pages` of a design fit into each of them. */
const PAGES = { site: "src/pages", app: "src/presentation/pages" };

const check = (options, name, value) => {
  if (value !== undefined && !Object.hasOwn(options, value)) throw new Error(`There is no ${name} "${value}". Choose one of: ${Object.keys(options).join(", ")}.`);
};
/** Throws when something was asked for that there is not. What is undefined is still open. */
export const checkChoice = ({ template, design }) => {
  check(TEMPLATES, "template", template);
  check(DESIGNS, "design", design);
  if (!hasDesign(template) && design !== undefined && design !== "none") throw new Error(`The template "${template}" has a look of its own. Leave out --design.`);
};

/** npm accepts lowercase letters, digits, and a few signs. */
export const toPackageName = (folder) =>
  basename(resolve(folder)).toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^[._-]+|[._-]+$/g, "") || "my-app";

const HAS_NAME = /\.(json|html|md|ts)$/;
/** Puts the name of the project where the templates say {{name}}. */
const fillIn = async (folder, name) => {
  for (const file of await readdir(folder, { recursive: true, withFileTypes: true })) {
    if (!file.isFile() || !HAS_NAME.test(file.name)) continue;
    const path = join(file.parentPath, file.name);
    const text = await readFile(path, "utf8");
    if (text.includes("{{name}}")) await writeFile(path, text.replaceAll("{{name}}", name));
  }
};

/** A new repository without any code is still an empty folder. */
const isEmpty = async (folder) => (await readdir(folder).catch((error) => {
  if (error.code === "ENOENT") return [];
  throw error;
})).every((name) => name === ".git" || name === ".DS_Store");

/** Adds the packages that a design needs to those of the project, in the order that npm writes them. */
const addPackages = async (file, design) => {
  const [project, more] = await Promise.all([file, design].map(async (path) => JSON.parse(await readFile(path, "utf8"))));
  project.dependencies = Object.fromEntries(Object.entries({ ...project.dependencies, ...more.dependencies }).sort(([a], [b]) => (a < b ? -1 : 1)));
  await writeFile(file, `${JSON.stringify(project, null, 2)}\n`);
};

/** What starts with "_" in a design does not go to the same place in every project: pages, a few words for the README, and packages. */
const place = async (folder, template) => {
  const [pages, words, packages] = ["_pages", "_readme.md", "_package.json"].map((name) => join(folder, name));
  if (existsSync(pages)) await cp(pages, join(folder, PAGES[template]), { recursive: true });
  if (existsSync(words)) await appendFile(join(folder, "README.md"), await readFile(words));
  if (existsSync(packages)) await addPackages(join(folder, "package.json"), packages);
  for (const path of [pages, words, packages]) await rm(path, { recursive: true, force: true });
};

/** Writes a project into a folder that is new or empty, and returns the name of the package. */
export const createProject = async (folder, { template = DEFAULTS.template, design } = {}) => {
  checkChoice({ template, design });
  if (!(await isEmpty(folder))) throw new Error(`"${folder}" already has files in it. Choose another folder.`);

  await mkdir(folder, { recursive: true });
  for (const part of partsOf(template, design ?? DEFAULTS.design)) await cp(join(TEMPLATES_FOLDER, part), folder, { recursive: true });
  // npm leaves a file called .gitignore out of a package.
  await rename(join(folder, "_gitignore"), join(folder, ".gitignore"));

  await place(folder, template);

  const name = toPackageName(folder);
  await fillIn(folder, name);
  return name;
};
