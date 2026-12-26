import {
  BasicButton, BasicCheckbox, BasicDialog, BasicMenu, BasicMenuItem, BasicSelect, BasicSlider, BasicText, BasicTextField, Column, HorizontalPager, Icon, Image,
  LazyColumn, Link, Modifier, ReorderableColumn, lazyComposable, mutableStateOf, remember, rememberPagerState,
} from "compose-typescript";
import { localDate } from "compose-typescript/date";
import { formatBytes } from "compose-typescript/files";
import { AutoplayWhenVisible, rememberPlayerState } from "compose-typescript/video";
import { rememberAudioPlayerState } from "compose-typescript/audio";
import { rememberPermissionState } from "compose-typescript/permissions";
import { rememberImageCropper } from "compose-typescript/image";

const Later = lazyComposable(() => import("../later.ts"));

/** One of everything that comes without a look. */
const Home = () => {
  const name = remember(() => mutableStateOf("Ada"));
  const isOpen = remember(() => mutableStateOf(false));
  const pager = rememberPagerState({ pageCount: 2 });
  const player = rememberPlayerState();
  rememberAudioPlayerState();
  rememberPermissionState("camera");
  rememberImageCropper();
  Column({ as: "main", modifier: Modifier.padding(24).focusable() }, () => {
    BasicText(`${localDate(2026, 12, 26)} ${formatBytes(2048, "en")}`, { as: "h1" });
    BasicTextField({ value: name.value, onValueChange: (text) => { name.value = text; }, placeholder: "Name" });
    BasicCheckbox({ checked: isOpen.value, onCheckedChange: (on) => { isOpen.value = on; } });
    BasicSelect({ options: [{ value: "a", label: "A" }], value: "a", onValueChange: () => {} });
    BasicSlider({ value: 1, onValueChange: () => {}, contentDescription: "Size" });
    BasicButton({ onClick: () => { isOpen.value = true; } }, () => BasicText("Open"));
    BasicMenu({ expanded: isOpen.value, onDismissRequest: () => { isOpen.value = false; }, label: "Menu" }, () => BasicMenuItem({ onClick: () => {} }, () => BasicText("One")));
    BasicDialog({ open: isOpen.value, onDismissRequest: () => { isOpen.value = false; }, label: "Dialog" }, () => BasicText("Inside"));
    HorizontalPager({ state: pager, label: "Pages" }, (page) => BasicText(String(page)));
    LazyColumn({}, (list) => list.items([1, 2, 3], { key: (n) => n }, (n) => BasicText(String(n))));
    ReorderableColumn({ label: "Order", items: ["a", "b"], itemKey: (x) => x, onMove: () => {} }, (x) => BasicText(x));
    Image({ src: "/a.png", contentDescription: "" });
    Icon("M4 12h16");
    AutoplayWhenVisible({ player });
    Link({ href: "/" }, () => BasicText("Home"));
    Later();
  });
};
export default Home;
