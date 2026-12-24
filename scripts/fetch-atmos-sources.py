#!/usr/bin/env python3
"""
Fetch the official Atmos Rewards pages that docs/EARNING_RULES.md cites and
save readable text snapshots to docs/sources/<KEY>.txt.

alaskaair.com is a Next.js site: WebFetch-style tools only see an empty shell,
but the full CMS content is embedded in the page's <script id="__NEXT_DATA__">
JSON. This script pulls that JSON and renders its rich-text and HTML content
as plain text (table cells separated by " | ").

Usage:
    python3 scripts/fetch-atmos-sources.py            # fetch all
    python3 scripts/fetch-atmos-sources.py CHOOSE GL  # fetch selected keys

Standard library only.
"""
from __future__ import annotations

import datetime as _dt
import html
import json
import re
import sys
import urllib.request
from pathlib import Path

AK = "https://www.alaskaair.com/atmosrewards/content"

# Source key -> URL. Keys are referenced from docs/EARNING_RULES.md.
SOURCES: dict[str, str] = {
    "CHOOSE": f"{AK}/earn-points/choose-how-you-earn",
    "P2027": f"{AK}/earn-points/flights/2027",
    "FLT": f"{AK}/earn-points/flights",
    "AIR": f"{AK}/partners/airlines",
    "TERMS": f"{AK}/legal/terms",
    "SPG": f"{AK}/earn-points/status-points-guide",
    "BEN": f"{AK}/benefits",
    "FAQ": f"{AK}/faq/earning",
    "U27": f"{AK}/benefits/2027-updates",
    "COMM": f"{AK}/benefits/2026-updates/communities",
    "GL": f"{AK}/global-locals",
    "FOTG": f"{AK}/families-on-the-go",
    "C49": f"{AK}/club-49",
    "CJ": f"{AK}/culinary-journeys",
    "AE": f"{AK}/active-escapes",
    "HK": "https://www.hawaiianairlines.com/content/huakai",
    "ASC": f"{AK}/credit-cards/visa-ascent",
    "SUM": f"{AK}/credit-cards/visa-summit",
    "BIZ": f"{AK}/credit-cards/visa-small-business",
    "HAWE": f"{AK}/credit-cards/benefits/hawaiian/world-elite-mastercard",
    "HAWEB": f"{AK}/credit-cards/benefits/hawaiian/world-elite-business-mastercard",
    "BOH": f"{AK}/credit-cards/benefits/hawaiian/bankoh-visa",
    "HOTEL": f"{AK}/partners/hotel",
    "CAR": f"{AK}/partners/car-rental",
    "EVD": f"{AK}/partners/earn-everyday",
    "DEBIT": f"{AK}/debit-card",
}

UA = (
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/131.0 Safari/537.36"
)
OUT_DIR = Path(__file__).resolve().parent.parent / "docs" / "sources"

BLOCK_TYPES = {"p", "h1", "h2", "h3", "h4", "h5", "h6", "li", "tr", "blockquote"}
CELL_TYPES = {"td", "th"}
PROSE = re.compile(r"[A-Za-z]{2,}[^A-Za-z]+[A-Za-z]{2,}")
CMS_NOISE = re.compile(
    r"^(bl[a-z0-9]{10,}|cs[a-z0-9]{10,}|\d{4}-\d{2}-\d{2}T[\d:.]+Z|[a-z0-9_]+|#[0-9a-f]{3,8})$"
)


def fetch(url: str) -> str:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=60) as resp:
        return resp.read().decode("utf-8", errors="replace")


def html_to_text(s: str) -> str:
    s = re.sub(r"(?is)<(style|script)[^>]*>.*?</\1>", " ", s)
    s = re.sub(r"(?i)</(p|div|li|tr|h[1-6]|table|thead|tbody|ul|ol|section)>", "\n", s)
    s = re.sub(r"(?i)<br\s*/?>", "\n", s)
    s = re.sub(r"(?i)</t[hd]>", " | ", s)
    s = re.sub(r"<[^>]+>", "", s)
    s = html.unescape(s)
    lines = [re.sub(r"[ \t]+", " ", ln).strip() for ln in s.splitlines()]
    return "\n".join(ln for ln in lines if ln and not looks_like_code(ln))


def looks_like_code(line: str) -> bool:
    """Drop CSS/JS fragments that sometimes ride along in CMS HTML blobs."""
    if re.search(r"[{};]\s*$", line) and not re.search(r"[.!?]\s*$", line):
        return True
    if re.match(r"^(--|@media|\.|#|[a-z-]+\s*:|var |document\.|window\.|/\*)", line):
        return True
    return False


def render_rte(node) -> str:
    """Render Contentstack JSON rich-text nodes ({type, children} / {text})."""
    if isinstance(node, dict):
        if "text" in node and isinstance(node["text"], str):
            return node["text"]
        inner = "".join(render_rte(c) for c in node.get("children", []))
        t = node.get("type")
        if t in CELL_TYPES:
            return inner.strip() + " | "
        if t in BLOCK_TYPES:
            return inner.strip() + "\n"
        return inner
    if isinstance(node, list):
        return "".join(render_rte(c) for c in node)
    return ""


def extract(page_html: str) -> list[str]:
    m = re.search(r'<script id="__NEXT_DATA__"[^>]*>(.*?)</script>', page_html, re.S)
    if not m:
        return [html_to_text(page_html)]
    data = json.loads(m.group(1))
    chunks: list[str] = []
    seen: set[str] = set()

    def add(text: str) -> None:
        text = "\n".join(ln.strip() for ln in text.splitlines() if ln.strip())
        if len(text) < 3 or text in seen or CMS_NOISE.match(text):
            return
        seen.add(text)
        chunks.append(text)

    def walk(node) -> None:
        if isinstance(node, dict):
            if node.get("type") == "doc" and "children" in node:
                add(render_rte(node))
                return
            for v in node.values():
                walk(v)
        elif isinstance(node, list):
            for v in node:
                walk(v)
        elif isinstance(node, str):
            s = node.strip()
            if len(s) < 25 or s.startswith(("http", "/", "{", "data:")):
                return
            if not PROSE.search(s):
                return
            add(html_to_text(s) if "<" in s else s)

    walk(data)
    return chunks


def main(keys: list[str]) -> int:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    today = _dt.date.today().isoformat()
    failures = 0
    for key in keys:
        url = SOURCES[key]
        try:
            chunks = extract(fetch(url))
        except Exception as exc:  # noqa: BLE001 - report and continue
            print(f"FAIL {key:6} {url}: {exc}")
            failures += 1
            continue
        body = "\n\n".join(chunks)
        header = f"# {key}\n# Source: {url}\n# Captured: {today}\n\n"
        (OUT_DIR / f"{key}.txt").write_text(header + body + "\n", encoding="utf-8")
        print(f"ok   {key:6} {len(body):>7,} chars")
    return 1 if failures else 0


if __name__ == "__main__":
    requested = [k.upper() for k in sys.argv[1:]] or list(SOURCES)
    unknown = [k for k in requested if k not in SOURCES]
    if unknown:
        sys.exit(f"Unknown key(s): {', '.join(unknown)}. Known: {', '.join(SOURCES)}")
    sys.exit(main(requested))
