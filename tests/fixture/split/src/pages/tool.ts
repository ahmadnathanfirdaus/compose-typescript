import { Text } from "compose-typescript/ui";

export const rendering = "browser";
export const meta = { title: "Tool" };
const ToolPage = () => Text(`width ${window.innerWidth}`, { as: "h1" });
export default ToolPage;
