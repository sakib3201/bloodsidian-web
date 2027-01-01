---
title: Install
description: Install Bloodsidian on Linux with one line, as a Flatpak, as an RPM or from an archive, and how to update and remove it.
---

```sh
curl -fsSL https://github.com/sakib3201/bloodsidian/releases/latest/download/get.sh | sh
```

This downloads the newest release, compares its checksum and installs it for you alone, without `sudo`. The app is then in your menu.

To read the script before you run it:

```sh
curl -fsSLO https://github.com/sakib3201/bloodsidian/releases/latest/download/get.sh
less get.sh
sh get.sh
```

## What it needs

- An Intel or AMD processor (x86-64).
- A Vulkan driver.
- Ubuntu 24.04, Debian 13, Fedora 39 or newer, or another system with glibc 2.38 or newer. The Flatpak also runs on older ones.

If a library is missing, the script names it and says how to get it. There is no version for Windows or macOS yet; the
[demo](/demo/) runs in the browser.

### Programs for single features

The app runs without these. Only the feature beside them is missing then.

| For | It needs |
|---|---|
| [PDFs](/docs/reading/#pdfs) | the package `poppler-utils` |
| [Saving a web page as a note](/docs/import/#web-pages) | `curl` |
| Pasting pictures and copied files | `wl-clipboard` |
| [Spell check](/docs/writing/#spelling) | `hunspell` and word lists, such as `hunspell-en` |
| [Git](/docs/writing/#git) | `git` |

## Other ways

Take a file from the [newest release](https://github.com/sakib3201/bloodsidian/releases/latest). `VERSION` stands for its number.

### Flatpak

For any Linux with Flatpak:

```sh
flatpak install --user ./bloodsidian-VERSION.flatpak
```

It runs in a sandbox that sees your home folder and has no internet. The sandbox also keeps some things out of reach: for PDFs,
saving web pages, pasting pictures, git, running `js` blocks and [agents](/docs/agents/), use one of the other ways.

### RPM

For Fedora 45, for every user of the computer:

```sh
sudo dnf install ./bloodsidian-VERSION-1.fc45.x86_64.rpm
```

### Archive

To do by hand what the script does:

```sh
tar -xzf bloodsidian-VERSION-linux-x86_64.tar.gz
cd bloodsidian-VERSION-linux-x86_64
./install.sh
```

## Update

| Installed with | Update |
|---|---|
| Script or archive | `bloodsidian-update`, or by itself every week with `bloodsidian-update --weekly` |
| Flatpak | install the newer file |
| RPM | install the newer file |

`bloodsidian-update --check` only says whether there is a newer one, and `--never` stops the weekly update.

## Remove

| Installed with | Remove |
|---|---|
| Script or archive | `~/.local/lib/bloodsidian/install.sh --remove` |
| Flatpak | `flatpak uninstall io.github.sakib3201.Bloodsidian` |
| RPM | `sudo dnf remove bloodsidian` |

None of these touch your notes.

## Check a download

The files are not signed. Each release has a file `SHA256SUMS`. Put it beside your download and run:

```sh
sha256sum -c --ignore-missing SHA256SUMS
```

The script and `bloodsidian-update` do this by themselves, and install nothing when a file does not match.

## Build it from source

The [developer guide](https://github.com/sakib3201/bloodsidian/blob/main/docs/developing.md) tells how.
