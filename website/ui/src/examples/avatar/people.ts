import { Arrangement, Column, Row, publicUrl } from "compose-typescript";
import { Avatar, AvatarGroup } from "compose-typescript/ui";

const MEMBERS = ["Ana Putri", "Budi Santoso", "Citra Lestari", "Dewi", "Eko Wijaya"];

const People = () => {
  Column({ verticalArrangement: Arrangement.spacedBy(20) }, () => {
    Row(
      {
        horizontalArrangement: Arrangement.spacedBy(14),
        verticalAlignment: "center",
      },
      () => {
        Avatar({ name: "Ana Putri", status: "online" });
        Avatar({ name: "Hills", src: publicUrl("/samples/hills.jpg") });
        Avatar({ name: "", size: "small" });
        Avatar({ name: "Budi Santoso", size: "large", status: "busy" });
      },
    );
    AvatarGroup({
      label: "Members",
      avatars: MEMBERS.map((name) => ({ name })),
      max: 4,
      total: 128,
    });
  });
};
export default People;
