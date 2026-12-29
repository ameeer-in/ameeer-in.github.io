"""Run with python3 -m unittest discover -s tests."""

import html
import re
import tempfile
import unittest
import xml.etree.ElementTree as ET
from pathlib import Path
from unittest.mock import patch

import build


class SiteTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.site = Path(tmp.name) / "site"
        self.enterContext(patch.object(build, "SITE", self.site))

    def test_published_site(self):
        build.main()
        index = (self.site / "index.html").read_text()
        self.assertNotIn("preview-track.mp3", index)
        self.assertEqual(list(self.site.rglob("*.mp3")), [])
        self.assertFalse((self.site / "skills").exists())
        self.assertFalse((self.site / ".agents").exists())
        self.assertIn('href="/work/">Work</a>', index)
        self.assertIn('href="/thoughts/">Notes</a>', index)
        self.assertIn("Notes to Self", index)
        self.assertIn(
            "<title>Ameer - Your friendly neighbourhood Spider-Man!</title>", index
        )
        self.assertIn('property="og:title" content="Ameer - Software Engineer"', index)
        self.assertNotIn("<audio", index)
        self.assertNotRegex(index.lower(), r"youtu(?:be|\.be)")
        self.assertEqual(
            index.count(
                'src="https://open.spotify.com/embed/track/6Ec5LeRzkisa5KJtwLfOoW?'
            ),
            1,
        )
        self.assertIn("encrypted-media", index)
        self.assertNotIn('id="spotify-template"', index)
        self.assertTrue((self.site / ".nojekyll").exists())
        self.assertEqual((self.site / "CNAME").read_text().strip(), "ameeer.in")
        feed = ET.parse(self.site / "index.xml")
        self.assertEqual(feed.findtext("channel/title"), "Ameer - Software Engineer")
        self.assertEqual(
            [item.text for item in feed.findall("channel/item/link")],
            [build.SITE_URL + post["url"] for post in build.load_posts()],
        )
        for path in self.site.rglob("*"):
            if path.suffix in {".html", ".xml", ".css", ".js", ".svg"}:
                self.assertNotIn(
                    chr(0x2014), html.unescape(path.read_text()), str(path)
                )
        for page in self.site.rglob("index.html"):
            for url in re.findall(r'(?:href|src|srcset)="(/[^"]*)"', page.read_text()):
                dest = url.split("#")[0]
                target = self.site / dest.lstrip("/")
                if dest.endswith("/"):
                    target /= "index.html"
                self.assertTrue(target.is_file(), f"{page.name} links to missing {url}")

    def test_private_preview_player(self):
        with patch.object(build, "PREVIEW_AUDIO", True):
            player = build.music_player()
        self.assertIn('src="/preview-track.mp3"', player)
        self.assertNotIn("<iframe", player)

    def test_work_homepage_tracks_the_current_role(self):
        old = dict(
            name="Earlier",
            logo="tcs.png",
            linkedin="earlier",
            role="Engineer",
            start="2020-01",
            end="2023-07",
            summary="First job.",
        )
        new = dict(
            name="Current",
            logo="deepintent.png",
            linkedin="current",
            role="R&D",
            start="2023-07",
            summary="Current job.",
        )
        project = dict(
            name="Project", logo="flink.png", repo="apache/flink", summary="Fixes."
        )
        work = {"jobs": [old, new], "contributions": [project]}
        preview = build.render_work(work)
        self.assertIn("Current", preview)
        self.assertIn("R&amp;D", preview)
        self.assertNotIn("Earlier", preview)
        self.assertNotIn("Project", preview)
        page = (self.site / "work/index.html").read_text()
        self.assertLess(page.index("Current job"), page.index("First job"))
        self.assertIn("https://www.linkedin.com/company/earlier/", page)
        self.assertIn(
            "https://github.com/apache/flink/pulls?q=is%3Apr+author%3Aameeer-in", page
        )
        new["end"] = "2025-05"
        self.assertEqual(build.render_work(work), "")
        new["end"] = "2019-02"
        with self.assertRaises(ValueError):
            build.render_work(work)
        del new["end"], old["end"]
        with self.assertRaises(ValueError):
            build.render_work(work)
        with self.assertRaises(ValueError):
            build.work_link(dict(new, linkedin="current/../../other"))

    def test_portraits_keep_looping(self):
        for name in ("laptop-thumbs", "waiving"):
            with self.subTest(name=name):
                webp = (build.ROOT / "assets/art" / f"{name}.webp").read_bytes()
                # The WebP ANIM chunk has four background bytes then a loop count.
                start = webp.index(b"ANIM\x06\x00\x00\x00") + 8
                self.assertEqual(webp[start + 4 : start + 6], b"\x00\x00")
                self.assertGreater(webp.count(b"ANMF"), 1)

    def test_post_categories_and_archive(self):
        posts = self.site.parent / "posts"
        posts.mkdir()
        with patch.object(build, "POSTS", posts):
            for slug, category in (("tech-entry", ""), ("personal", "category: life")):
                (posts / f"{slug}.md").write_text(
                    f"---\ntitle: {slug}\ndate: 2026-01-12\n{category}\n---\nHello!"
                )
            build.render_archive(build.load_posts())
            tech, life = (self.site / "posts/index.html").read_text().split('id="life"')
            self.assertIn("/posts/tech-entry/", tech)
            self.assertIn("/posts/personal/", life)
            self.assertNotIn("/posts/personal/", tech)
            (posts / "bad.md").write_text(
                "---\ntitle: Invalid\ndate: 2026-01-12\nslug: ../outside\n---\nBody"
            )
            with self.assertRaises(ValueError):
                build.load_posts()

    def test_shelves_and_reviews(self):
        books = [
            {
                "title": "Finished",
                "author": "A",
                "status": "read",
                "finished": "2018-01",
                "rating": 5,
                "review": "A **very** good read.",
            },
            {"title": "Underway", "author": "B", "status": "reading"},
            {"title": "Later", "author": "C", "status": "want"},
        ]
        preview = build.render_books(books)
        self.assertIn("Underway", preview)
        page = (self.site / "books/index.html").read_text()
        self.assertIn("Jan 2018", page)
        self.assertIn("★★★★★", page)
        self.assertIn("<strong>very</strong>", page)
        self.assertIn("Later", page)
        with self.assertRaises(ValueError):
            build.book_entry({**books[0], "rating": 7})
        with self.assertRaises(ValueError):
            build.render_books([*books, dict(books[0], title="  FINISHED  ")])
        with self.assertRaises(ValueError):
            build.render_books([dict(books[0], finished="2024-02-31")])

    def test_thoughts_and_safe_markup(self):
        thoughts = self.site.parent / "thoughts"
        thoughts.mkdir()
        (thoughts / "001.md").write_text("One")
        (thoughts / "002.md").write_text("---\nsource: A & B\n---\nTwo")
        with patch.object(build, "CONTENT", self.site.parent):
            self.assertEqual(build.render_thoughts(), "<p>Two</p>")
        page = (self.site / "thoughts/index.html").read_text()
        self.assertIn("A &amp; B", page)
        self.assertLess(page.index("<p>Two"), page.index("<p>One"))
        with patch.object(build, "CONTENT", self.site.parent):
            (thoughts / "001.md").write_text("---\npinned: true\n---\nOne")
            self.assertEqual(build.render_thoughts(), "<p>One</p>")
            pinned = (self.site / "thoughts/index.html").read_text()
            self.assertLess(pinned.index("<p>One"), pinned.index("<p>Two"))
            self.assertEqual(pinned.count("data-pinned"), 1)
            (thoughts / "003.md").write_text("---\npinned: true\n---\nThree")
            with self.assertRaises(ValueError):
                build.render_thoughts()
        rendered = build.markdown_to_html("[click](javascript:alert) <script>")
        self.assertNotIn("href=", rendered)
        self.assertNotIn("<script>", rendered)
