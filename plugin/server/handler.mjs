/** Pages made per request. Runs wherever Request and Response exist: Bun, Node, Deno, and edge runtimes. */
import app from "./app.mjs";
import { files } from "./files.mjs";

export const handler = (request) => app.handle(request, files);
/** The shape that Bun and Cloudflare Workers expect. */
export default { fetch: (request) => handler(request) };
