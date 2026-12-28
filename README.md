# ameeer.in

A static personal site for GitHub Pages. Python 3.12+ builds the pages with its standard library. The browser gets HTML, CSS, local fonts, small scripts and the Web Rush canvas game. No package install or database is required.

## Preview

Run these commands from the repository root.

```sh
python3 preview.py
```

Open http://localhost:8000. The server binds to loopback and builds in a temporary directory. Stop with Ctrl+C and restart after edits. To test the private player with a local copy, use this command instead.

```sh
python3 preview.py --audio "../samples/Am I Dreaming.mp3"
```

The public build and the default preview use the same compact Spotify player. Press Play in **On repeat** to listen on the page. Spotify may offer a preview depending on the listener’s session and browser. The optional `--audio` preview plays a local file instead. It serves byte ranges for seeking and keeps the MP3 outside the published site.

## Update the site

- **About** lives in `content/about.md`. The adventure photo is `assets/img/ameer.jpg`.
- **Blog** entries live in `content/posts/`. Save as `YYYY-MM-DD-short-title.md` with the header below. Omit `category` for Tech. Use `category: life` for Life. Keep existing slugs stable for the archive and RSS at `/index.xml`.
- **Subway Thoughts** are Markdown files under `content/thoughts/`. Add `002.md`, then `003.md`, and so on. A single sentence is enough. Optional front matter accepts `date` and `source`. Files sort by filename in reverse order. The homepage shows the latest thought.
- **Books** live in `content/books.json`. Add an object with `title`, `author` and `status` of `read`, `reading` or `want`. Optional fields include `finished` (YYYY-MM or YYYY-MM-DD), `rating` (1–5) and `review`. The first entry marked `reading` appears on the homepage. Otherwise the first item in the file appears. The first-read marker and island illustration belong to the Christie entry.
- **Layout** lives in `templates/`, the section builders in `build.py` and styling in `assets/css/main.css`. The portrait animations loop continuously. Visitors who prefer reduced motion see stills. The local Figtree, Bangers and Caveat fonts include their licenses under `assets/fonts/`.

A new Life post can look like this.

```md
---
title: A walk home
date: 2026-12-29
category: life
series: notes
description: A short note on the walk home.
---

Write the post here.
```

## Play Web Rush

Pull the hanging character down and release when the Arcade prompt appears. A short tug makes him bounce. You can also tap him or use Enter to jump to the game.

Use ↑ and ↓ or W and S. Hold Space to fire. Pause with P or Escape. On touchscreens, drag up and down on the scene to move and fire or use the separate buttons. Shoot red missiles, dodge striped ones, collect hearts and aim for Mothball. A high score and theme preference are stored in the browser.

## Verify and publish

```sh
python3 -m unittest discover -s tests
node tests/arcade.mjs
python3 build.py
```

The optional game test uses Node 22.12+ and exercises win and loss at three frame rates. The Pages workflow runs only the Python build and deploys `site/` on pushes to `main` or manual dispatch. Keep generated output out of Git.
