#!/usr/bin/env python3
"""Tag the hub's curriculum sections with a level and tuck Primary 2 into an archive.

Reads docs/curriculum/levels.json and index.html, and for every subject panel:
  1. gives each <section class="curriculum-section"> a data-level (p1, p2, p3 or all). A section that already has one
     keeps it. Otherwise the level is that of most of its cards (a tie goes to "all"); cards of any other level are
     moved into a new section of their own right after it, so one section never mixes levels.
  2. wraps the p2 sections of the panel in <details class="level-archive"><summary>Primary 2 archive</summary>...</details>,
     placed last in the panel (no p2 sections, no archive).
  3. dates every NEW or UPDATED sticker that has no date yet: <span class="new-sticker"> or
     <span class="upd-sticker"> gets data-since="<today>". The hub hides a sticker 10 days after that date (script
     new-sticker-age), and the badges on the cover's places follow the stickers that still show (script den-place-badges),
     so run this the day a card is added or refreshed.
The script is idempotent: a second run leaves index.html byte-identical.
    python3 tools/den-levels.py
"""
import datetime, json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
HUB = ROOT / "index.html"
LEVELS = {d["path"]: d["level"] for d in json.loads((ROOT / "docs/curriculum/levels.json").read_text(encoding="utf-8"))["decks"]}
OPEN = '<details class="level-archive"><summary>Primary 2 archive</summary>'
CLOSE = '</details>'
RANK = {"p1": 0, "p3": 1, "p2": 2}
SEC = re.compile(r'<section class="curriculum-section"([^>]*)>(.*?)</section>', re.S)
CARD = re.compile(r'<a class="deck-card" href="([^"]*)">.*?</a>', re.S)


def card_level(href):
    return LEVELS.get(href.split("#")[0], "all")


def section_level(inner):
    counts = {}
    for m in CARD.finditer(inner):
        lv = card_level(m.group(1))
        counts[lv] = counts.get(lv, 0) + 1
    if not counts:
        return "all", counts
    best = max(counts.values())
    top = [lv for lv, n in counts.items() if n == best]
    return ("all" if "all" in top else sorted(top, key=lambda l: RANK.get(l, 9))[0]), counts


def badge(inner, n):
    return re.sub(r'(<span class="lesson-count-badge">)[^<]*(</span>)', rf'\g<1>{n} lesson{"" if n == 1 else "s"}\g<2>', inner, count=1) if n else inner


def tag_section(m):
    attrs, inner = m.group(1), m.group(2)
    if 'data-level="' in attrs:
        return m.group(0)
    level, counts = section_level(inner)
    extra = ""
    if len(counts) > 1:  # mixed: move the minority cards into sections of their own
        sid = (re.search(r'id="([^"]+)"', attrs) or [None, "section"])[1]
        h3 = re.search(r'<h3>(.*?)</h3>', inner, re.S).group(1)
        for lv in sorted((l for l in counts if l != level), key=lambda l: RANK.get(l, 9)):
            moved = [c for c in CARD.finditer(inner) if card_level(c.group(1)) == lv]
            for c in moved:
                inner = inner.replace(c.group(0), "", 1)
            n = len(moved)
            label = {"p1": "P1", "p2": "P2", "p3": "P3"}.get(lv, "")
            extra += (f'<section class="curriculum-section" id="{sid}-{lv}" data-level="{lv}"><div class="section-top-bar">'
                      f'<h3>{label} · {h3}</h3><span class="lesson-count-badge">{n} lesson{"" if n == 1 else "s"}</span></div>'
                      f'<div class="deck-grid">{"".join(c.group(0) for c in moved)}</div></section>')
        inner = badge(inner, len(CARD.findall(inner)))
    return f'<section class="curriculum-section"{attrs} data-level="{level}">{inner}</section>{extra}'


def regroup(chunk):
    chunk = SEC.sub(tag_section, chunk)
    if OPEN in chunk:  # unwrap an earlier archive, then rebuild it
        chunk = chunk.replace(OPEN, "", 1)
        i = chunk.rindex(CLOSE)
        chunk = chunk[:i] + chunk[i + len(CLOSE):]
    p2 = [m.group(0) for m in SEC.finditer(chunk) if 'data-level="p2"' in m.group(1)]
    for s in p2:
        chunk = chunk.replace(s, "", 1)
    if p2:
        i = chunk.rindex("</div>")
        chunk = chunk[:i] + OPEN + "".join(p2) + CLOSE + chunk[i:]
    return chunk


def main():
    html = HUB.read_text(encoding="utf-8")
    start = html.index('<main class="main-panels"')
    end = html.index('<div class="empty-state"', start)
    body = html[start:end]
    marker = '<div class="subject-panel"'
    parts = body.split(marker)
    body = parts[0] + "".join(marker + regroup(p) for p in parts[1:])
    out = html[:start] + body + html[end:]
    for kind in ("new-sticker", "upd-sticker"):
        out = out.replace(f'<span class="{kind}">', f'<span class="{kind}" data-since="{datetime.date.today().isoformat()}">')
    if out != html:
        HUB.write_text(out, encoding="utf-8")
    print("index.html " + ("updated" if out != html else "unchanged"))


if __name__ == "__main__":
    main()
