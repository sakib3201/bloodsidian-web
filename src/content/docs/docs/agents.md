---
title: Agents
description: Let Claude Code, OpenCode or another coding agent read and change the note that is open, from your own terminal.
---

A coding agent in your own terminal can work in the open note. Bloodsidian brings along a small program for this, `bloodsidian-mcp`, which speaks the Model Context Protocol (MCP). The
app itself contains no AI.

## Connect one

With the app from the install script or the archive:

```sh
claude mcp add bloodsidian -- ~/.local/bin/bloodsidian-mcp
opencode mcp add --global bloodsidian -- ~/.local/bin/bloodsidian-mcp
```

Take the line for your agent. With the RPM, the program is `/usr/bin/bloodsidian-mcp`. It does not reach the app in a Flatpak.

A [skill file](https://github.com/sakib3201/bloodsidian/blob/main/skills/bloodsidian/SKILL.md) teaches an agent the blocks that a note can show. For Claude Code:

```sh
mkdir -p ~/.claude/skills/bloodsidian
curl -fsSL -o ~/.claude/skills/bloodsidian/SKILL.md https://raw.githubusercontent.com/sakib3201/bloodsidian/main/skills/bloodsidian/SKILL.md
```

For OpenCode, the folder is `~/.config/opencode/skills/bloodsidian`.

## Try it

Open a note, select a list of numbers, and say in the terminal:

> Turn what I selected into a chart with a slider.

A thin blue line marks what an agent wrote, until you change that part. `Ctrl+Z` takes it back. Agents can also change colours and sizes: "Make the sidebar narrower and
the headings warmer." `Ctrl+Alt+Z` takes that back.

## What agents may do

The [settings](/docs/settings/) (`Ctrl+,`) have a line for each. An agent cannot change them.

| Setting | At first | Lets an agent |
|---|---|---|
| Agents can read other notes | on | read notes that are not open, and show one to you |
| Agents can search all notes | off | search the text of all notes |
| Agents can create notes | off | add new notes. One that exists is never replaced |

## What agents can and cannot do

- They can read the open note, its links and your selection, and change the open note when the app is open for writing.
- They can read other notes, unless you turn that off. Searching all notes and making new ones are off until you turn them on.
- They can test a [script](/docs/scripts/) or a [`graph` block](/docs/diagrams/) before they write it into the note.
- They cannot run code blocks, delete or rename notes, or change a note that is not open.
- Through Bloodsidian they read nothing outside the vault. What the agent's own tools may do, you decide in the agent.
- These limits are for Bloodsidian's own tools. An agent that may read and write your files by itself does not need them.
- Each change names the version of the note it was made for. If you typed in the meantime, nothing is written and the agent must look again.
- Only programs of your own user can reach the app.

What the agent reads goes to whoever runs its model, as with everything else you show it.
