import { cp, mkdir, readFile, readdir, rename, writeFile } from "node:fs/promises";
import { basename, join, resolve } from "node:path";

const TEMPLATES_FOLDER = join(import.meta.dirname, "templates");

/** What each template is for, in the words of the question. */
export const TEMPLATES = {
  site: "a website with Compose UI, exported to HTML",
  app: "an app in the browser with Compose UI, a ViewModel, layers, and tests",
  plain: "a website with a design of your own, without Compose UI",
  library: "a package of components for others, with a page to try them, and tests",
};
/** The folders a project is put together from. A later one wins. */
const PARTS = {
  site: ["base", "compose-ui", "site"],
  app: ["base", "compose-ui", "app"],
  plain: ["base", "plain"],
  library: ["base", "library"],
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

/** Writes a template into a folder that is new or empty, and returns the name of the package. */
export const createProject = async (folder, template) => {
  if (!Object.hasOwn(TEMPLATES, template)) throw new Error(`There is no template "${template}". Choose one of: ${Object.keys(TEMPLATES).join(", ")}.`);
  if (!(await isEmpty(folder))) throw new Error(`"${folder}" already has files in it. Choose another folder.`);

  await mkdir(folder, { recursive: true });
  for (const part of PARTS[template]) await cp(join(TEMPLATES_FOLDER, part), folder, { recursive: true });
  // npm leaves a file called .gitignore out of a package.
  await rename(join(folder, "_gitignore"), join(folder, ".gitignore"));

  const name = toPackageName(folder);
  await fillIn(folder, name);
  return name;
};
