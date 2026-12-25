---
title: Menus and tooltips
description: Small windows next to the thing they belong to.
components: DropdownMenu, DropdownMenuItem, DropdownMenuCheckboxItem, DropdownMenuRadioItem, DropdownMenuGroup, DropdownSubMenu, Tooltip, RichTooltip, Popup
---
They lie on top of everything, also above dialogs, and move to the other side when there is no room.

## Menu

Put the menu in a `Box` together with its button, as in Compose. Give the button `aria-haspopup="menu"` and `aria-expanded`, so people hear that it opens something.

::example menus/dropdown

The menu does not listen to the keys in `shortcut`. It only shows them, and your app handles them.

## Tooltip and popup

A tooltip shows on hover, on keyboard focus, and after a long press. People on phones rarely find it, so nothing they need may be only there.

::example menus/tooltips

## Options

::components
