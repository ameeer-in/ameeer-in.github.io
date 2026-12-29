"""Validate local content and render the affected pages without touching site/."""

import html
import json
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT))
import build  # noqa: E402


def check():
    books = json.loads((build.CONTENT / "books.json").read_text(encoding="utf-8"))
    work = json.loads((build.CONTENT / "work.json").read_text(encoding="utf-8"))
    notes = build.load_thoughts()
    if sum(bool(book.get("first")) for book in books) > 1:
        raise ValueError("Only one book can be the first read")
    keys = {" ".join(body.casefold().split()) for _, body in notes}
    if len(keys) != len(notes):
        raise ValueError("Duplicate text in Notes to Self")
    for group in ("jobs", "contributions"):
        for entry in work[group]:
            if not entry["name"].strip() or not entry["summary"].strip():
                raise ValueError(f"Empty name or summary in {group}")
    with tempfile.TemporaryDirectory() as folder:
        build.SITE = Path(folder)
        current = build.render_work(work)
        reading = build.render_books(books)
        preview = build.render_thoughts()
        build.render_index([], reading, preview, current)
        for page in build.SITE.rglob("index.html"):
            if chr(0x2014) in html.unescape(page.read_text(encoding="utf-8")):
                raise ValueError(f"Replace the em dash in {page.relative_to(folder)}")
    featured = next(
        (b for b in books if b["status"] == "reading"), books[0] if books else None
    )
    employer = next((j["name"] for j in work["jobs"] if not j.get("end")), "none")
    print(
        f"Checked {len(books)} books, {len(notes)} notes, {len(work['jobs'])} jobs and "
        f"{len(work['contributions'])} contributions."
    )
    print("Homepage book:", featured["title"] if featured else "none")
    print("Homepage note:", notes[0][1][:110] if notes else "none")
    print("Current employer:", employer)


if __name__ == "__main__":
    try:
        check()
    except (KeyError, ValueError, TypeError, OSError) as error:
        sys.exit(f"Content check failed: {error}")
