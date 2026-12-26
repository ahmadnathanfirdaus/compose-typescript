import { Modifier, key, mutableStateOf, remember } from "compose-typescript";
import { MenuItem, MenuList, Typography } from "compose-typescript/material";

const PARTS = ["Plug", "Cable", "Switch", "Bulb"];

const InPage = () => {
  const part = remember(() => mutableStateOf("Cable"));
  MenuList({
    contentDescription: "What is broken", modifier: Modifier.width(200),
  }, () => {
    for (const each of PARTS) key(each, () => MenuItem({
      selected: part.value === each, onClick: () => { part.value = each; },
    }, () => Typography(each)));
  });
};
export default InPage;
