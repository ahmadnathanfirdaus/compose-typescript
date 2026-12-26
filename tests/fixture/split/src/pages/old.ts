import { redirect } from "compose-typescript";
import { Text } from "compose-typescript/ui";

export const load = () => redirect("/about");
const OldPage = () => Text("never shown");
export default OldPage;
