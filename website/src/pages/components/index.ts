import type { PageProps } from "compose-typescript";
import { AllComponents, groupsOf } from "../../../shared/article/all-components.ts";
import { library } from "../../library.ts";
import { SECTIONS } from "../../navigation.ts";

export const load = () => groupsOf(library, SECTIONS);

export const meta = {
  title: "All components | compose-typescript",
  description: "Every component that belongs to the framework, by what it is for. None of them has a look of its own.",
};

const AllComponentsPage = ({ data }: PageProps<typeof load>) => AllComponents({
  title: "All components",
  description: "These belong to the framework and have no look of their own. The ones with a look, from Accordion to VideoPlayer, are in Compose UI.",
  other: { href: "ui:/components", label: "All components of Compose UI" },
}, data);
export default AllComponentsPage;
