import { Tab, Tabs } from "compose-typescript/material";

const Links = () => {
  // The address says which one is open, so there is no state.
  Tabs({ as: "nav", contentDescription: "Pages nearby" }, () => {
    Tab({ label: "Tabs", href: "/components/tabs" });
    Tab({ label: "Drawer", href: "/components/drawer" });
    Tab({ label: "Stepper", href: "/components/stepper" });
  });
};
export default Links;
