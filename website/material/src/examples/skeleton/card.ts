import { Element, Modifier, mutableStateOf, remember } from "compose-typescript";
import {
  Avatar, Button, Card, CardContent, CardHeader, Skeleton, Stack, Typography,
} from "compose-typescript/material";

const Loaded = () => {
  CardHeader({
    avatar: () =>
      Avatar({ contentDescription: "", colors: { container: "#00695c" } }, () =>
        Typography("IM"),
      ),
    title: "Ines Moreau",
    subheader: "Lamps and cables",
  });
  CardContent(() => Typography("Brings a box of old switches, and a lot of time."));
};
const Loading = () => {
  CardHeader({
    avatar: () => Skeleton({ variant: "circular", width: 40, height: 40 }),
    title: () => Typography({ variant: "body2" }, () => Skeleton({ width: "40%" })),
    subheader: () =>
      Typography({ variant: "body2" }, () => Skeleton({ width: "60%" })),
  });
  CardContent(() =>
    Typography({}, () => {
      Skeleton();
      Skeleton({ width: "30%" });
    }),
  );
};

const Person = () => {
  const isLoading = remember(() => mutableStateOf(true));
  Stack({ spacing: 2, alignItems: "flex-start" }, () => {
    Element(
      "div",
      {
        modifier: Modifier.fillMaxWidth().widthIn({ max: 360 }),
        attrs: { "aria-busy": String(isLoading.value) },
      },
      () => Card({ variant: "outlined" }, isLoading.value ? Loading : Loaded),
    );
    Button({ onClick: () => (isLoading.value = !isLoading.value) }, () =>
      Typography(isLoading.value ? "It has arrived" : "Load again"),
    );
  });
};
export default Person;
