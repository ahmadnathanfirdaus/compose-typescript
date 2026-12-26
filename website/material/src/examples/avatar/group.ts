import { Avatar, AvatarGroup, Typography } from "compose-typescript/material";

const HELPERS = [
  { name: "Ines Moreau", color: "#00695c" },
  { name: "Tom Baker", color: "#6a1b9a" },
  { name: "Mara Lind", color: "#ad1457" },
  { name: "Jonas Weber", color: "#1565c0" },
  { name: "Lea Costa", color: "#bf360c" },
  { name: "Nils Berg", color: "#37474f" },
];
const letters = (name: string) => name.replace(/(\w)\w* ?/g, "$1");

const Group = () => {
  AvatarGroup(
    {
      contentDescription: "Who helps on Saturday",
      items: HELPERS,
      itemKey: (helper) => helper.name,
      max: 4,
      surplusLabel: (rest) => `${rest} more people`,
    },
    ({ name, color }) =>
      Avatar({ contentDescription: name, colors: { container: color } }, () =>
        Typography(letters(name)),
      ),
  );
};
export default Group;
