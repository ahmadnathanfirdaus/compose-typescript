import { createStringResources } from "compose-typescript";
import en from "./en.json";

export const { stringResource, getString } = createStringResources({
  default: en,
  translations: { de: () => import("./de.json"), id: () => import("./id.json") },
});
