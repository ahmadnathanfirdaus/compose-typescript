---
title: File upload
description: A place to drop files, small pictures of them, and a list that shows how far they are.
components: FileDropZone, FileThumbnail, UploadList, UploadItem, UploadSummary
looks: fileDropZone, fileThumbnail, uploadItem, uploadSummary
---
These come from `compose-typescript/ui/files`. The guide about [files and images](framework:/docs/files) has the part without a look: queues, retries, and large files in pieces.

## Choose

The zone is sunken, because it takes something in. It is one large button, so it also works with the keyboard. Files that do not fit come back with a reason.

::example file-upload/drop-zone

For a button of your own, `rememberFilePicker()` has an `open()` function. `onPasteFiles()` is a modifier that takes pasted screenshots.

## Send

::example file-upload/uploads

An `UploadItem` has no background of its own. Put the list on a [Card](/components/card), or give it `colors.container` and `contentPadding`.

New uploads grow into the list, and removed ones shrink out of it. `animationSpec: null` on the list switches that off.

## Keyboard

| Key | What it does |
|---|---|
| Enter, Space | Open the window of the system from the zone |
| Tab | Goes through the buttons of every upload |

## Do and do not

do: Say in `hint` which files fit, and how large they may be.
do: Offer to try again when an upload fails.
not: Trust the checks here. The server has to check every file again.

## Colors and parts

These names work in `colors` and `parts` of the component, and for all of them at once in a [theme](/guide/changing#one-kind-of-component-everywhere).

::looks

## Options

::components
