import type { PageProps } from "compose-typescript";
import { AllComponents, groupsOf } from "../../../../shared/article/all-components.ts";
import { library } from "../../library.ts";
import { SECTIONS } from "../../navigation.ts";
import { titled } from "../../site.ts";

export const load = () => groupsOf(library, SECTIONS);

export const meta = { title: titled("All components"), description: "Every component of Compose Material by what it is for, with a link to its live examples, its parts and colors, and its options." };

const AllComponentsPage = ({ data }: PageProps<typeof load>) => AllComponents({
  title: "All components",
  description: "In groups of what they are for. Each page has live examples with their source, and what can be changed.",
  others: [{ href: "framework:/components", label: "Components without a look, such as Column and Image, belong to the framework" }],
}, data);
export default AllComponentsPage;
