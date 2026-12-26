import { mapPlace } from "./error-place.js";

/** Where a line of a module comes from, asked by the address the browser has for it. Null when the server does not know it. */
export const browserPlace = async (server, { address, line, column }) => {
  if (!URL.canParse(address)) return null;
  const { pathname, search } = new URL(address);
  const { base } = server.config;
  const path = decodeURI(pathname.startsWith(base) ? `/${pathname.slice(base.length)}` : pathname);
  const module = await server.environments.client.moduleGraph.getModuleByUrl(path + search);
  if (!module?.file) return null;
  const place = { file: module.file, line, column };
  const { map, code } = module.transformResult ?? {};
  return map?.mappings ? mapPlace(map, code, place) : place;
};
