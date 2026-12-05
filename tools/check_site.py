"""Check LawStaffGroup.net before a merge (SITE_CHECK_v1, 2026-11-30).

    python tools/check_site.py

Checks every .html page in the site:
  1. every internal href/src resolves to a file, and every #fragment to an id on that page
  2. every <script type="application/ld+json"> block parses as JSON
  3. every page except apply.html and the downloads/ copy is listed in sitemap.xml, and the
     sitemap lists no page that does not exist
Checks the pages built from tools/ls_positions.py, tools/atlanta_suburbs_more.py and
tools/remote_data.py (POSITIONS_WE_PLACE_v1, ATL_SUBURBS_v2, REMOTE_PAGE_v1):
  4. meta description 120 to 158 characters
  5. page copy (between the nav and the footer) has no em or en dashes and no "&"
  6. each one is linked from the home page or a hub it belongs to, and from llms.txt

Exits 0 when everything passes, 1 otherwise.
"""
from __future__ import annotations

import html
import json
import re
import sys
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
BASE = "https://www.lawstaffgroup.net/"
NOT_IN_SITEMAP = {"apply.html", "downloads/lawstaff-salary-guide-legal.html"}


def pages() -> list[Path]:
    skip = {".git", ".claude", "node_modules"}
    return sorted(p for p in ROOT.rglob("*.html") if not skip & set(p.relative_to(ROOT).parts))


def rel(p: Path) -> str:
    return p.relative_to(ROOT).as_posix()


def ids_in(text: str) -> set[str]:
    return set(re.findall(r'\bid="([^"]+)"', text)) | set(re.findall(r'\bname="([^"]+)"', text))


def new_pages() -> list[str]:
    from atlanta_suburbs_more import SUBURBS_MORE
    from ls_positions import CATEGORIES, ROLES
    out = [c["file"] for c in CATEGORIES] + [f"{r['slug']}-recruiters.html" for r in ROLES if not r.get("page")]
    out += [f"legal-staffing/{s['slug']}-ga.html" for s in SUBURBS_MORE] + ["locations/remote.html"]
    return out


def main() -> int:
    problems: list[str] = []
    texts = {rel(p): p.read_text(encoding="utf-8") for p in pages()}
    ids = {k: ids_in(v) for k, v in texts.items()}

    # 1. internal links and fragments
    for name, text in texts.items():
        here = (ROOT / name).parent
        markup = re.sub(r"<script(?![^>]*\bsrc=).*?</script>", "", text, flags=re.S)  # links built in JS are not links
        for attr, url in re.findall(r'\b(href|src)="([^"]*)"', markup):
            url = html.unescape(url)
            if not url or url.startswith(("mailto:", "tel:", "javascript:", "data:")):
                continue
            parts = urlsplit(url)
            if parts.scheme or parts.netloc:
                if not url.startswith(BASE):
                    continue
                path = parts.path.lstrip("/") or "index.html"
                target = ROOT / path
            elif parts.path.startswith("/"):
                target = ROOT / parts.path.lstrip("/")
            elif parts.path:
                target = (here / unquote(parts.path)).resolve()
            else:
                target = ROOT / name
            if target.is_dir():
                target = target / "index.html"
            if not target.exists():
                problems.append(f"{name}: broken {attr} {url}")
                continue
            if parts.fragment and target.suffix == ".html":
                key = target.relative_to(ROOT).as_posix()
                if parts.fragment not in ids.get(key, set()):
                    problems.append(f"{name}: {url} points to a missing #{parts.fragment}")

    # 2. structured data
    for name, text in texts.items():
        for block in re.findall(r'<script type="application/ld\+json"[^>]*>(.*?)</script>', text, re.S):
            try:
                json.loads(block)
            except json.JSONDecodeError as err:
                problems.append(f"{name}: JSON-LD does not parse ({err})")

    # 3. sitemap
    sitemap = (ROOT / "sitemap.xml").read_text(encoding="utf-8")
    # a folder URL (the home page, hire-talent/results/) stands for that folder's index.html
    listed = {re.sub(r"(^|/)$", r"\1index.html", u[len(BASE):]) for u in re.findall(r"<loc>([^<]+)</loc>", sitemap)}
    for name in texts:
        if name not in listed and name not in NOT_IN_SITEMAP:
            problems.append(f"sitemap.xml: {name} is not listed")
    for name in listed:
        if not (ROOT / name).exists():
            problems.append(f"sitemap.xml: lists {name}, which does not exist")

    # 4 to 6. pages added with the positions, area and remote work
    home, llms = texts["index.html"], (ROOT / "llms.txt").read_text(encoding="utf-8")
    for name in new_pages():
        text = texts.get(name)
        if text is None:
            problems.append(f"{name}: page was not built")
            continue
        desc = re.search(r'<meta name="description" content="([^"]*)"', text)
        n = len(html.unescape(desc.group(1))) if desc else 0
        if not 120 <= n <= 158:
            problems.append(f"{name}: meta description is {n} characters")
        body = text.split("</nav>", 1)[-1].split("<footer>", 1)[0]
        visible = html.unescape(re.sub(r"<script.*?</script>|<[^>]+>", " ", body, flags=re.S))
        for ch, label in (("—", "em dash"), ("–", "en dash"), ("&", '"&"')):
            if ch in visible:
                problems.append(f"{name}: copy contains an {label}")
        linked_from_site = any(f'href="{tail}"' in t for t in (home,) for tail in (name,)) or any(
            f'href="{name.split("/")[-1]}"' in texts[h] or f'href="../{name}"' in texts[h]
            for h in ("locations/index.html", "locations/atlanta.html") if h in texts)
        if not linked_from_site:
            problems.append(f"{name}: not linked from the home page or its hub")
        if BASE + name not in llms:
            problems.append(f"llms.txt: no link to {name}")

    for line in problems:
        print(line)
    print(f"{len(texts)} pages checked, {len(new_pages())} new pages, {len(problems)} problem(s)")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
