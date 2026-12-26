---
title: AI assistants
description: A skill that teaches Claude Code, Cursor, Codex, and others this framework, so they do not write React or Kotlin from memory.
---
> The skill comes with version 0.2.0, which is not on npm yet.

No AI model has learned compose-typescript. Without help it writes React, Kotlin, or an option that does not exist. The skill gives it the rules, examples that compile, and a list of all public names to search before it uses one.

It is plain text in the format of [Agent Skills](https://agentskills.io), and most assistants read it by themselves when a task needs it.

## In a new project

`npm create compose-typescript@latest` writes a short `AGENTS.md`. It tells an assistant to read the skill that comes with the framework, in `node_modules/compose-typescript/skills/compose-typescript`. There is nothing to install, and nothing to update: the skill always has the version of the framework in the project.

## In a project that you have

The same few lines do it. Put them into `AGENTS.md`, or into `CLAUDE.md` when the project has one, because Claude Code then reads only that:

```text AGENTS.md
Before you write or change code with compose-typescript, read
node_modules/compose-typescript/skills/compose-typescript/SKILL.md
```

## As a skill

An installed skill appears in the list of your assistant, and is read only when a task needs it. This command makes links to the skill in `node_modules`:

```bash
npx skills sync
```

It puts them where the assistants look: `.agents/skills` for Codex, Cursor, Gemini CLI, and GitHub Copilot, and `.claude/skills` for Claude Code, with `-a claude-code`. The links follow every update of the framework.

Two more ways do not need the framework to be installed:

| For | Command |
|---|---|
| Any assistant | `npx skills add ahmadnathanfirdaus/compose-typescript` |
| Claude Code, for all your projects | `/plugin marketplace add ahmadnathanfirdaus/compose-typescript`, then `/plugin install compose-typescript@compose-typescript` |

> These two bring the newest version from GitHub. The skill says which version it is for, and sends the assistant to the one in `node_modules` when your project has another.

## What is in it

| File | About |
|---|---|
| `SKILL.md` | The rules that go wrong most, how to find a name, how to check the result |
| `references/framework.md` | State, layout, pages, forms, languages |
| `references/compose-ui.md`, `references/material.md` | The components of both design systems, themes, dark mode |
| `references/charts.md` | Which chart for what |
| `references/architecture.md` | ViewModels, layers, a server, tests |
| `references/own-components.md` | Components, themes, and packages of your own |
| `references/api/` | Every public name with its options, one file per import |

An assistant reads `SKILL.md` and then only what the task needs. The tests of the framework compile every example, and compare the list of names with the source.

## Working with an assistant

- Let it run `npm run typecheck` and `npm run build`. Together they find most mistakes, and the [hints](/docs/errors#hints-while-you-work) say what to do instead.
- Say which design system you use. Both have a `Button`, with other options.
- Look at the result yourself, on a phone and in dark mode.
