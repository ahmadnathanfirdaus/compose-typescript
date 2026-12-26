import {
  Column, Modifier, mutableStateOf, remember, rememberCoroutineScope,
} from "compose-typescript";
import { Button, LoadingOverlay, Text } from "compose-typescript/ui";

const Send = () => {
  const isSending = remember(() => mutableStateOf(false));
  const scope = rememberCoroutineScope();
  const send = () =>
    scope.launch(async () => {
      isSending.value = true;
      await new Promise((done) => setTimeout(done, 2000));
      isSending.value = false;
    });
  LoadingOverlay({ active: isSending.value, label: "Sending" }, () => {
    Column({ modifier: Modifier.fillMaxWidth().padding(24) }, () => {
      Text("Everything in here waits while it is being sent.", {
        modifier: Modifier.padding({ bottom: 16 }),
      });
      Button({ onClick: send }, () => Text("Send, which takes two seconds"));
    });
  });
};
export default Send;
