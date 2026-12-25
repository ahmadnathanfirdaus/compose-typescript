---
title: Files and uploads
description: Choosing files, checking them, and showing how far they are.
components: FileDropZone, FileThumbnail, UploadList, UploadItem, UploadSummary
---
These come from `compose-typescript/files`. The guide about [files and images](/docs/files) has the part without an interface: queues, retries, and large files in pieces.

## Choose

The zone is one large button, so it also works from the keyboard. Files that do not fit come back with a reason.

::example files/drop-zone

For a button of your own, `rememberFilePicker()` has an `open()` function. `onPasteFiles()` is a modifier that takes pasted screenshots.

## Send

::example files/uploads

## Options

::components
