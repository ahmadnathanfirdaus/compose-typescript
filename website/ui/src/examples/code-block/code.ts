import { Arrangement, Column, Modifier } from "compose-typescript";
import { CodeBlock, Kbd, RichText, Text } from "compose-typescript/ui";

const Code = () => {
  Column(
    {
      modifier: Modifier.fillMaxWidth(),
      verticalArrangement: Arrangement.spacedBy(16),
      horizontalAlignment: "stretch",
    },
    () => {
      CodeBlock({ title: "Terminal", code: "npm install\nnpm run dev" });
      RichText(() => {
        Text("Press ");
        Kbd("Ctrl+K");
        Text(" to search, or ");
        Kbd(["⌘", "K"], { contentDescription: "Command K" });
        Text(" on a Mac.");
      });
    },
  );
};
export default Code;
