---
name: ameeer-portfolio
description: Update Ameer’s personal portfolio at ameeer.in when he adds, finishes, rates or reviews a book, saves or pins a note, quote or film line, or changes his work history or open source contributions. Includes older requests mentioning Subway Thoughts. Use the blog workflow for full articles.
---

# Maintain Ameer’s portfolio

Work from the repository containing `build.py` and `content/`. Read the relevant file and check Git status first. Keep edits on a feature branch. Preserve unrelated changes. Use Git only and leave publishing and PRs to Ameer unless explicitly requested.

Edit the content source. The build regenerates the home previews and detail pages together. Keep the supplied voice, British spelling where provided, and ordinary hyphens. Preserve quoted wording and never guess a rating, completion date, attribution, metric or review.

## Books

Edit `content/books.json` in its current format. Match title and author ignoring case and extra spaces. Update an existing record in place when its status changes. Ask only if the book cannot be identified reliably.

- Map wishlist, in progress and finished to `want`, `reading` and `read`. Each book has `title`, `author` and `status`.
- Optional `finished` accepts YYYY-MM or YYYY-MM-DD. Resolve relative dates in Ameer’s local time. Keep a month-only date when that is all he gives. Optional `rating` is an integer from 1 to 5 and `review` is a string.
- Preserve existing fields, including the Christie book’s `first` and `cover`. Keep the newest completed book first among completed books. The homepage shows the first book being read, otherwise the first list entry. Keep wishlist additions at the end.

## Notes to Self

Read `content/thoughts/*.md`. Match an existing note by its text before adding another. Edit it in place for corrections. For new entries use the next unused zero-padded number, e.g. `007.md`. For a batch, assign the highest number to the first requested item so the display order matches the request.

A plain note needs only its text. If supplied, add front matter between lines of `---` using `source: Film title` and/or `date: YYYY-MM-DD`. One note may have `pinned: true`. Keep the existing pin unless asked to change it. Moving the pin means removing the old flag. The pin leads both the homepage and `/thoughts/`, followed by newest notes first. Do not add names or dates on your own.

## Work

Edit `content/work.json`. Each job has `name`, `role`, `summary`, `linkedin` (company slug), `logo` (filename) and `start` (YYYY-MM). Omit `end` only for the current role shown on the homepage. Use confirmed dates when closing a role. Ask for missing dates if changing employers. A promotion can update the current role in place.

Each contribution needs `name`, `repo` (owner/repository), `logo` and `summary`. Verify public links and use an existing or official local mark in `assets/marks/`. Keep summaries short, concrete and first person. Distinguish platform-wide figures from personal results. Never imply a PR was merged without evidence.

## Check the result

Run these from the repo root with Python 3.12 or later.

```sh
python3 skills/ameeer-portfolio/scripts/validate_content.py
python3 -m unittest discover -s tests
git diff --check
git status --short
```

Check untracked files as well as the diff. Report what changed, which preview is featured and any missing information. If asked for a live local preview, use the normal public build without private audio.
