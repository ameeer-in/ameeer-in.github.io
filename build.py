#!/usr/bin/env python3
from __future__ import annotations

import datetime as dt
import email.utils
import html
import json
import re
import shutil
import textwrap
import xml.etree.ElementTree as ET
from pathlib import Path
from string import Template

ROOT = Path(__file__).parent
CONTENT = ROOT / "content"
POSTS = CONTENT / "posts"
SITE = ROOT / "site"
PREVIEW_AUDIO = False

SITE_TITLE = "Ameer — Software engineer and writer"
SITE_TAGLINE = "Ameer’s writing on backend engineering, data systems and life, plus a bookshelf, Subway Thoughts and a tiny arcade."
SITE_URL = "https://ameeer.in"
LINKEDIN_URL = "https://www.linkedin.com/in/ameerraja/"
GITHUB_URL = "https://github.com/ameeer-in"
RSS_PATH = "/index.xml"


def clean_site() -> None:
    if SITE.exists():
        shutil.rmtree(SITE)
    SITE.mkdir(parents=True)


def read_page(path: Path) -> tuple[dict[str, str], str]:
    text = path.read_text(encoding="utf-8")
    if not text.startswith("---\n"):
        return {}, text.strip()

    _, front_matter, body = text.split("---\n", 2)
    data: dict[str, str] = {}

    for line in front_matter.splitlines():
        if not line.strip() or line.strip().startswith("#"):
            continue
        key, value = line.split(":", 1)
        data[key.strip()] = value.strip().strip('"').strip("'")

    return data, body.strip()


def parse_date(value: str) -> dt.date:
    return dt.date.fromisoformat(value)


def display_date(value: dt.date) -> str:
    return value.strftime("%b '%y")


def slug_from_path(path: Path) -> str:
    name = path.stem
    return re.sub(r"^\d{4}-\d{2}-\d{2}-", "", name)


def escape_attr(value: str) -> str:
    return html.escape(value, quote=True)


def inline_markup(text: str) -> str:
    text = html.escape(text)
    text = re.sub(r"`([^`]+)`", r"<code>\1</code>", text)
    text = re.sub(
        r"\[([^\]]+)\]\(((?:https?://|/(?!/)|#)[^\s)]+)\)", r'<a href="\2">\1</a>', text
    )
    text = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", text)
    text = re.sub(r"\*([^*]+)\*", r"<em>\1</em>", text)
    return text


def markdown_to_html(markdown: str) -> str:
    blocks: list[str] = []
    paragraph: list[str] = []
    lines = markdown.splitlines()
    i = 0

    def flush_paragraph() -> None:
        if paragraph:
            blocks.append(f"<p>{inline_markup(' '.join(paragraph))}</p>")
            paragraph.clear()

    while i < len(lines):
        line = lines[i].rstrip()

        if line.startswith("```"):
            flush_paragraph()
            language = line.removeprefix("```").strip()
            code_lines: list[str] = []
            i += 1
            while i < len(lines) and not lines[i].startswith("```"):
                code_lines.append(lines[i])
                i += 1
            code = html.escape("\n".join(code_lines))
            class_name = (
                f' class="language-{escape_attr(language)}"' if language else ""
            )
            blocks.append(f"<pre><code{class_name}>{code}</code></pre>")
            i += 1
            continue

        if not line.strip():
            flush_paragraph()
            i += 1
            continue

        image = re.match(r"^!\[([^\]]*)\]\(([^)]+)\)$", line.strip())
        if image:
            flush_paragraph()
            alt, src = image.groups()
            if not re.match(r"^/(?!/)", src):
                raise ValueError("Images must use a local absolute path")
            blocks.append(
                f'<p><img loading="lazy" src="{escape_attr(src)}" alt="{html.escape(alt)}"></p>'
            )
            i += 1
            continue

        interactive = re.match(r"^\[INTERACTIVE:\s*([a-z0-9-]+)\]$", line.strip())
        if interactive:
            flush_paragraph()
            name = interactive.group(1)
            title = name.replace("-", " ").title()
            blocks.append(
                f'<iframe class="interactive-frame" src="/assets/interactive/{name}/" '
                f'title="{escape_attr(title)}" loading="lazy"></iframe>'
            )
            i += 1
            continue

        heading = re.match(r"^(#{1,6})\s+(.+)$", line)
        if heading:
            flush_paragraph()
            level = len(heading.group(1))
            blocks.append(f"<h{level}>{inline_markup(heading.group(2))}</h{level}>")
            i += 1
            continue

        if re.match(r"^\s*[-*]\s+", line):
            flush_paragraph()
            items: list[str] = []
            while i < len(lines) and re.match(r"^\s*[-*]\s+", lines[i]):
                item = re.sub(r"^\s*[-*]\s+", "", lines[i]).strip()
                items.append(f"<li>{inline_markup(item)}</li>")
                i += 1
            blocks.append("<ul>\n" + "\n".join(items) + "\n</ul>")
            continue

        if line.startswith("> "):
            flush_paragraph()
            quotes: list[str] = []
            while i < len(lines) and lines[i].startswith("> "):
                quotes.append(lines[i][2:].strip())
                i += 1
            blocks.append(
                f"<blockquote><p>{inline_markup(' '.join(quotes))}</p></blockquote>"
            )
            continue

        paragraph.append(line.strip())
        i += 1

    flush_paragraph()
    return "\n".join(blocks)


def template(name: str, **values: str) -> str:
    markup = (ROOT / "templates" / f"{name}.html").read_text(encoding="utf-8")
    return Template(markup).substitute(values)


def icon(name: str) -> str:
    return f'<svg aria-hidden="true" class="icon {name}"><use href="#i-{name}"/></svg>'


def illustration(name: str) -> str:
    svg = (ROOT / "assets/art" / (name + ".svg")).read_text(encoding="utf-8")
    return svg.replace("<svg ", '<svg aria-hidden="true" ', 1)


def render_base(page_title: str, content: str, path: str, description: str = "") -> str:
    links = [
        ("/", "Home"),
        ("/about/", "About"),
        ("/posts/", "Blog"),
        ("/books/", "Books"),
        ("/thoughts/", "Subway Thoughts"),
        ("/#arcade", f"{icon('game')} Arcade"),
    ]
    nav = []
    for url, label in links:
        current = path == url or (url == "/posts/" and path.startswith(url))
        active = ' aria-current="page"' if current else ""
        nav.append(f'<a href="{url}"{active}>{label}</a>')

    title = SITE_TITLE if path == "/" else f"{page_title} | Ameer"
    return template(
        "base",
        title=html.escape(title),
        page_title=escape_attr(page_title),
        url=SITE_URL + path,
        description=escape_attr(description or SITE_TAGLINE),
        symbols=(ROOT / "templates/icons.svg").read_text(encoding="utf-8"),
        nav="".join(nav),
        mask=illustration("mask"),
        github=GITHUB_URL,
        linkedin=LINKEDIN_URL,
        content=content,
        moon=icon("moon"),
        sun=icon("sun"),
        menu=icon("menu"),
        close=icon("close"),
        rss=icon("rss"),
        heart=icon("heart"),
        arrow=icon("arrow"),
    )


def publish(path: str, title: str, content: str, description: str = "") -> None:
    file = SITE / path.strip("/") / "index.html"
    file.parent.mkdir(parents=True, exist_ok=True)
    file.write_text(render_base(title, content, path, description), encoding="utf-8")


def portrait(name: str, alt: str, size: int) -> str:
    return f"""<picture class="doodle">
      <source media="(prefers-reduced-motion: reduce)" srcset="/assets/art/{name}-still.webp">
      <img src="/assets/art/{name}.webp" alt="{alt}" width="{size}" height="{size}">
    </picture>"""


def load_posts() -> list[dict]:
    posts: list[dict] = []
    slugs = set()

    for path in sorted(POSTS.glob("*.md")):
        data, body = read_page(path)
        date = parse_date(data["date"])
        slug = data.get("slug") or slug_from_path(path)
        category = data.get("category", "tech").lower()
        if category not in ("tech", "life") or not re.fullmatch(
            r"[A-Za-z0-9_-]+", slug
        ):
            raise ValueError(f"Invalid slug or category in {path}")
        if slug in slugs:
            raise ValueError(f"Duplicate post URL for {path}")
        slugs.add(slug)
        title = data["title"]
        description = data.get("description", "")
        series = data.get("series", "")
        post = {
            "title": title,
            "date": date,
            "category": category,
            "url": f"/posts/{slug}/",
            "series": series,
            "description": description,
            "body": markdown_to_html(body),
        }
        posts.append(post)

    posts.sort(key=lambda item: item["date"], reverse=True)
    return posts


def post_list(posts: list[dict]) -> str:
    rows = []
    for post in posts:
        date = post["date"]
        series = html.escape(post["series"])
        if series:
            series = f"<span>{series}</span>"
        rows.append(f"""<li><a href="{post["url"]}">
            <strong>{html.escape(post["title"])}</strong>
            <small><time datetime="{date}">{date:%b %d, %Y}</time>{series}</small>
            {icon("open")}
        </a></li>""")
    return '<ul class="posts">' + "".join(rows) + "</ul>"


def back(href: str = "/", label: str = "Home") -> str:
    return f'<a class="more back" href="{href}">{icon("arrow")} {label}</a>'


def collection(art: str, title: str, intro: str, body: str) -> str:
    return f"""<div class="inner wrap">{back()}
        <div class="page-title"><h1>{title}</h1>
          <img src="/assets/art/{art}.svg" width="155" height="94" alt="">
        </div><p class="lede">{intro}</p>{body}</div>"""


def filter_sections(groups: list[tuple[str, str, str]]) -> str:
    """Keep all sections readable without JS. Hash links preserve the chosen list."""
    nav = "".join(f'<a href="#{key}">{name}</a>' for key, name, _ in groups)
    panels = "".join(
        f'<section id="{key}"><h2>{name}</h2>{body}</section>'
        for key, name, body in groups
    )
    return f'<div class="collection"><nav aria-label="Show">{nav}</nav>{panels}</div>'


def render_archive(posts: list[dict]) -> None:
    groups = []
    for key, name in [("tech", "Tech"), ("life", "Life")]:
        items = [p for p in posts if p["category"] == key]
        contents = (
            post_list(items) if items else '<p class="empty">No posts here yet.</p>'
        )
        groups.append((key, name, contents))
    body = (
        filter_sections(groups)
        + f'<a class="more" href="{RSS_PATH}">{icon("rss")} Subscribe via RSS</a>'
    )
    intro = "Notes on software, data, and life away from the keyboard."
    publish("/posts/", "Blog", collection("blog", "Blog", intro, body), intro)


def render_posts(posts: list[dict]) -> None:
    for post in posts:
        title, date = post["title"], post["date"]
        content = f"""<article class="inner article wrap">
            {back("/posts/#" + post["category"], "Blog")}
            <h1>{html.escape(title)}</h1>
            <time datetime="{date}">{date:%B %d, %Y}</time>
            <div class="prose">{post["body"]}</div>
            {back("/posts/#" + post["category"], "All " + post["category"] + " posts")}
        </article>"""
        publish(post["url"], title, content, post["description"])


def render_about() -> None:
    data, body = read_page(CONTENT / "about.md")
    date = parse_date(data["date"])
    body = body.replace("{{LINKEDIN_URL}}", LINKEDIN_URL).replace(
        "{{GITHUB_URL}}", GITHUB_URL
    )
    content = f"""<article class="inner about wrap">
        {back()}
        <div class="welcome">
          <h1>About me</h1>
          {portrait("waiving", "A doodle of Ameer waving hello", 312)}
        </div>
        <div class="prose">{markdown_to_html(body)}</div>
        <time datetime="{date}">{display_date(date)}</time>
    </article>"""
    publish("/about/", "About me", content, data.get("description", ""))


def book_entry(book: dict, preview: bool = False) -> str:
    title, author = html.escape(book["title"]), html.escape(book["author"])
    if book.get("cover") == "island":
        cover = '<img src="/assets/art/island.svg" width="90" height="132" alt="">'
    else:
        cover = f'<div class="book-cover" aria-hidden="true">{title}</div>'
    details = []
    if book.get("finished"):
        value = book["finished"]
        date = dt.date.fromisoformat(value + "-01" if len(value) == 7 else value)
        details.append(f'<time datetime="{value}">{date:%b %Y}</time>')
    if book.get("rating") is not None:
        n = book["rating"]
        if type(n) is not int or n not in range(1, 6):
            raise ValueError("Book ratings must be from 1 to 5")
        details.append(
            f'<span class="stars" role="img" aria-label="{n} out of 5 stars">{"★" * n}{"☆" * (5 - n)}</span>'
        )
    first = '<p class="first-book">My first read</p>' if book.get("first") else ""
    review = ""
    if book.get("review") and not preview:
        review = f'<p class="review">{inline_markup(book["review"])}</p>'
    return f"""<div class="book-row">{cover}
        <div><h3>{title}</h3><p>{author}</p><small>{"".join(details)}</small>{first}{review}</div>
    </div>"""


def render_books(books: list[dict]) -> str:
    labels = {"read": "Read", "reading": "Reading", "want": "To read"}
    if any(b["status"] not in labels for b in books):
        raise ValueError("Unknown book status")
    groups = []
    for key, label in labels.items():
        entries = [book_entry(b) for b in books if b["status"] == key]
        groups.append(
            (
                key,
                label,
                "".join(entries) or '<p class="empty">Nothing on this shelf yet.</p>',
            )
        )
    intro = "What I’ve read, what I’m reading and what’s next."
    publish(
        "/books/",
        "Bookshelf",
        collection("books", "Bookshelf", intro, filter_sections(groups)),
        intro,
    )
    if not books:
        return "<p>Nothing on this shelf yet.</p>"
    featured = next((b for b in books if b["status"] == "reading"), books[0])
    return f'<a class="featured" href="/books/#{featured["status"]}">{book_entry(featured, True)}</a>'


def render_thoughts() -> str:
    thoughts = []
    preview = ""
    for path in sorted((CONTENT / "thoughts").glob("*.md"), reverse=True):
        meta, body = read_page(path)
        if not thoughts:
            preview = html.escape(textwrap.shorten(body, width=110, placeholder="…"))
        credit = []
        if meta.get("source"):
            credit.append(html.escape(meta["source"]))
        if meta.get("date"):
            credit.append(parse_date(meta["date"]).strftime("%b %d, %Y"))
        caption = f"<figcaption>{' · '.join(credit)}</figcaption>" if credit else ""
        thoughts.append(f"<figure>{markdown_to_html(body)}{caption}</figure>")
    intro = "Little moments, movie lines and thoughts I want to remember."
    publish(
        "/thoughts/",
        "Subway Thoughts",
        collection(
            "subway",
            "Subway Thoughts",
            intro,
            f'<div class="thoughts">{"".join(thoughts)}</div>',
        ),
        intro,
    )
    return f"<p>{preview}</p>"


def music_player() -> str:
    # The local preview can serve a private audio file outside the published tree.
    audio = (
        '<audio preload="none" src="/preview-track.mp3"></audio>'
        if PREVIEW_AUDIO
        else ""
    )
    return template(
        "player",
        youtube="https://youtu.be/7aUZtDaxS60",
        audio=audio,
        play=icon("play"),
        pause=icon("pause"),
        restart=icon("restart"),
        open_icon=icon("open"),
    )


def render_index(posts: list[dict], reading: str, note: str) -> None:
    content = template(
        "home",
        github=GITHUB_URL,
        linkedin=LINKEDIN_URL,
        laptop=portrait("laptop-thumbs", "Ameer coding in a Spider-Man shirt", 352),
        swing=illustration("swing"),
        recent=post_list(posts[:3]),
        player=music_player(),
        reading=reading,
        note=note,
        arrow=icon("arrow"),
        gh=icon("github"),
        li=icon("linkedin"),
        pen=icon("pen"),
        heart=icon("heart"),
        book=icon("book"),
        open_icon=icon("open"),
        game=icon("game"),
    )
    publish("/", SITE_TITLE, content)


def render_rss(posts: list[dict]) -> None:
    ET.register_namespace("atom", "http://www.w3.org/2005/Atom")
    rss = ET.Element("rss", {"version": "2.0"})
    channel = ET.SubElement(rss, "channel")
    ET.SubElement(channel, "title").text = SITE_TITLE
    ET.SubElement(channel, "link").text = SITE_URL
    ET.SubElement(channel, "description").text = SITE_TAGLINE
    ET.SubElement(channel, "language").text = "en"
    ET.SubElement(
        channel,
        "{http://www.w3.org/2005/Atom}link",
        {
            "href": f"{SITE_URL}{RSS_PATH}",
            "rel": "self",
            "type": "application/rss+xml",
        },
    )

    if posts:
        newest = posts[0]["date"]
        assert isinstance(newest, dt.date)
        newest_datetime = dt.datetime.combine(newest, dt.time(), tzinfo=dt.UTC)
        ET.SubElement(channel, "lastBuildDate").text = email.utils.format_datetime(
            newest_datetime, usegmt=True
        )

    for post in posts:
        published = post["date"]
        assert isinstance(published, dt.date)
        published_datetime = dt.datetime.combine(published, dt.time(), tzinfo=dt.UTC)
        post_url = f"{SITE_URL}{post['url']}"

        item = ET.SubElement(channel, "item")
        ET.SubElement(item, "title").text = str(post["title"])
        ET.SubElement(item, "link").text = post_url
        ET.SubElement(item, "guid", {"isPermaLink": "true"}).text = post_url
        ET.SubElement(item, "pubDate").text = email.utils.format_datetime(
            published_datetime, usegmt=True
        )
        ET.SubElement(item, "description").text = str(post["description"])

    ET.indent(rss, space="  ")
    tree = ET.ElementTree(rss)
    tree.write(SITE / RSS_PATH.lstrip("/"), encoding="utf-8", xml_declaration=True)


def copy_assets() -> None:
    shutil.copytree(
        ROOT / "assets",
        SITE / "assets",
        ignore=shutil.ignore_patterns("*.excalidraw", ".DS_Store", "*.mp3"),
    )
    shutil.copyfile(ROOT / "CNAME", SITE / "CNAME")
    (SITE / ".nojekyll").write_text("", encoding="utf-8")


def main() -> None:
    clean_site()
    posts = load_posts()
    books = json.loads((CONTENT / "books.json").read_text(encoding="utf-8"))
    render_index(posts, render_books(books), render_thoughts())
    render_rss(posts)
    render_archive(posts)
    render_posts(posts)
    render_about()
    copy_assets()
    print(f"Built {SITE}")


if __name__ == "__main__":
    main()
