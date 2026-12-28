"""Find fresh story leads for Ricks Shorts, and check how crowded a story already is on YouTube Shorts.

    story_scout.py leads [--months 6] [--out FILE]      sourced hooks + odd-news headlines, story-like ones only
    story_scout.py crowd "search words" ["more words"]  Shorts on each story: how many, how recent, the biggest

Why (GUIDE section 8): picking stories from memory gives the same famous list-article stories every AI channel already
posts several Shorts a week about. Leads come from places those channels rarely read:
  - Wikipedia's "Did you know" archive: ~250 short, surprising, sourced facts a month, mostly about little-known
    people and events (each hook links an article with references to follow up);
  - Google News odd-news searches from the last 30 days (fresh real stories, and news write-ups of Reddit posts).
Reddit itself refuses scripted reads; reach it through the news write-ups or the user's Chrome.

The crowd check reads YouTube's Shorts search for the words, then each Short's page for its views and upload date, and
gives a verdict by GUIDE section 8: TAKEN (a Short over 100k views from the last 3 months), CROWDED (5+ Shorts in the
last month) or OPEN. Titles are printed so a person or Claude can drop Shorts about something else.

Standard library only, so it runs with any Python 3.10+.
"""
from __future__ import annotations

import argparse
import datetime as dt
import html
import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass
from pathlib import Path

BROWSER = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36"
WIKI_AGENT = "ricks-story-scout/1.0 (personal research script)"
TIMEOUT = 30
MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October",
          "November", "December"]

# A hook is kept when it has an act a story can turn on, and none of the subjects a funny Short can't carry.
STORY_WORDS = re.compile(
    r"\b(sued|lawsuit|bet|wager|prank\w*|hoax\w*|fake[ds]?|faked|forg\w+|refused|smuggl\w+|disguis\w+|pretend\w*|"
    r"accidental\w*|mistak\w+|by mistake|joke\w*|trick\w*|fooled|loophole\w*|banned|secretly|swindl\w+|con man|"
    r"impersonat\w+|auction\w*|stole|stolen|ransom|escap\w+|outwit\w*|hid|hidden|bribe\w*|lottery|invented|mocked|"
    r"laughed|dared?|revenge|parking|ticket|toll|cheat\w*|duel|contest|prize|reward|by accident|instead of)\b", re.I)
SKIP_WORDS = re.compile(
    r"\b(species|genus|moth|beetle|snail|frog|fungus|orchid|asteroid|galaxy|mineral|crucif\w*|massacre\w*|genocide|"
    r"murder\w*|killed|executed|behead\w*|rape\w*|suicide|abuse\w*|album|single|song|film|novel|episode|football|"
    r"cricket|baseball|basketball|olympic\w*|league|election|parliament|senator|politician|bishop|cathedral)\b", re.I)

NEWS_QUERIES = ['"malicious compliance"', "outsmarted", '"turned the tables"', "prank backfired", '"lost a bet"',
                "bizarre lawsuit", '"refused to pay"', '"by mistake" OR "accidentally"', "loophole customer",
                '"for decades" nobody noticed', "odd news", "revenge neighbor HOA", '"so he" OR "so she" viral']
NEWS_SKIP = re.compile(
    r"\b(trump|biden|desantis|senat\w*|congress|governor|lawmaker|election|tariff\w*|ukrain\w*|russia\w*|israel|gaza|"
    r"iran|china|stock\w*|shares|earnings|crypto|bitcoin|nfl|nba|mlb|f1|verstappen|coach|season|match|goal|kill\w*|"
    r"murder\w*|shoot\w*|dead|death|dies|died|police|sexual|assault|abuse|ai\b|openai|nvidia|tesla|data center|"
    r"hemp|medicaid|snap|immigra\w*)\b", re.I)

TAKEN_VIEWS = 100_000
TAKEN_DAYS = 90
CROWDED_LAST_MONTH = 5
SHORTS_PER_STORY = 15
SHORTS_FILTER = "EgIQCQ%3D%3D"   # YouTube search filter: type = Shorts
STOP = {"with", "from", "that", "this", "were", "what", "when", "they", "their", "into", "over", "about", "after",
        "story", "shorts", "short", "true", "real", "history", "famous"}
STEM = 5   # words match on their first five letters: escape ~ escaping, chickens ~ chicks


def fetch(url: str, agent: str = BROWSER, tries: int = 4) -> str:
    """GET a page as text, waiting and retrying when the site asks us to slow down (HTTP 429)."""
    for n in range(tries):
        req = urllib.request.Request(url, headers={"User-Agent": agent, "Accept-Language": "en"})
        try:
            with urllib.request.urlopen(req, timeout=TIMEOUT) as r:
                return r.read().decode("utf-8", "replace")
        except urllib.error.HTTPError as e:
            if e.code != 429 or n == tries - 1:
                raise
            time.sleep(10 * (n + 1))
    raise RuntimeError(f"gave up on {url}")


# ---------- leads ----------

def _clean(fragment: str) -> str:
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", fragment))).strip()


def dyk_month(year: int, month: str) -> list[str]:
    """Every "Did you know ... that ...?" hook Wikipedia ran on its front page in one month."""
    page = f"Wikipedia:Did_you_know_archive/{year}/{month}"
    url = ("https://en.wikipedia.org/w/api.php?action=parse&redirects=1&prop=text&format=json&formatversion=2&page="
           + urllib.parse.quote(page))
    text = json.loads(fetch(url, WIKI_AGENT)).get("parse", {}).get("text", "")
    return [_clean(i) for i in re.findall(r"<li>(.{0,20}?that .*?)</li>", text, re.S)]


def story_like(hook: str) -> bool:
    return bool(STORY_WORDS.search(hook)) and not SKIP_WORDS.search(hook)


def recent_months(count: int, today: dt.date) -> list[tuple[int, str]]:
    """The last `count` whole months before today, newest first."""
    year, month = today.year, today.month
    out = []
    for _ in range(count):
        month -= 1
        if month == 0:
            year, month = year - 1, 12
        out.append((year, MONTHS[month - 1]))
    return out


def news_headlines(queries: list[str], days: int = 30) -> list[str]:
    """Google News headlines for odd-news searches, without politics, sport, markets or violence."""
    seen: set[str] = set()
    out = []
    for q in queries:
        url = "https://news.google.com/rss/search?" + urllib.parse.urlencode(
            {"q": f"{q} when:{days}d", "hl": "en-US", "gl": "US", "ceid": "US:en"})
        try:
            root = ET.fromstring(fetch(url))
        except Exception as e:  # one bad search should not lose the rest
            print(f"news search {q!r} failed: {e}", file=sys.stderr)
            continue
        for item in root.iter("item"):
            title = html.unescape(item.findtext("title") or "")
            key = re.sub(r"\W+", " ", title.lower())[:60]
            if key in seen or NEWS_SKIP.search(title):
                continue
            seen.add(key)
            out.append(f"{title} ({(item.findtext('pubDate') or '')[5:16]})")
    return out


def cmd_leads(months: int, out: Path | None) -> int:
    lines = [f"# Story leads, {dt.date.today()}", "",
             "Each lead still needs its facts checked (GUIDE section 7) and a crowd check (story_scout.py crowd).", "",
             f"## Wikipedia \"Did you know\" hooks, last {months} months (story-like only)", ""]
    for year, month in recent_months(months, dt.date.today()):
        try:
            hooks = [h for h in dyk_month(year, month) if story_like(h)]
        except Exception as e:
            print(f"Did you know {month} {year} failed: {e}", file=sys.stderr)
            continue
        lines += [f"- {year} {month[:3]}: {h}" for h in hooks]
        time.sleep(2)  # Wikipedia answers 429 to fast readers
    lines += ["", "## Odd news, last 30 days", ""]
    lines += [f"- {h}" for h in news_headlines(NEWS_QUERIES)]
    text = "\n".join(lines) + "\n"
    if out:
        out.write_text(text)
        print(f"wrote {out} ({text.count(chr(10) + '- ')} leads)")
    else:
        sys.stdout.write(text)
    return 0


# ---------- crowd ----------

@dataclass(frozen=True)
class Short:
    video_id: str
    title: str
    views: int
    published: dt.date | None


def shorts_ids(words: str) -> list[str]:
    url = ("https://www.youtube.com/results?hl=en&search_query=" + urllib.parse.quote_plus(words)
           + "&sp=" + SHORTS_FILTER)
    ids = re.findall(r'"/shorts/([A-Za-z0-9_-]{11})', fetch(url))
    return list(dict.fromkeys(ids))[:SHORTS_PER_STORY]


def player_response(page: str) -> dict:
    start = page.find("ytInitialPlayerResponse = ")
    if start < 0:
        return {}
    obj, _ = json.JSONDecoder().raw_decode(page, start + len("ytInitialPlayerResponse = "))
    return obj


def read_short(video_id: str) -> Short | None:
    try:
        data = player_response(fetch(f"https://www.youtube.com/watch?v={video_id}&hl=en"))
    except Exception:
        return None
    details = data.get("videoDetails") or {}
    if not details:
        return None
    date = (data.get("microformat", {}).get("playerMicroformatRenderer", {}).get("publishDate") or "")[:10]
    try:
        published = dt.date.fromisoformat(date)
    except ValueError:
        published = None
    return Short(video_id, details.get("title", ""), int(details.get("viewCount") or 0), published)


def key_words(words: str) -> list[str]:
    """The words of a search that say what the story is: four letters or more, not filler."""
    return [w[:STEM] for w in re.findall(r"[a-z0-9]+", words.lower()) if len(w) >= 4 and w not in STOP]


def on_story(title: str, keys: list[str]) -> bool:
    """A Short counts when its title has at least half of the search's key words (YouTube also returns others)."""
    if not keys:
        return True
    have = {w[:STEM] for w in re.findall(r"[a-z0-9]+", title.lower())}
    return sum(k in have for k in keys) >= max(1, (len(keys) + 1) // 2)


def verdict(shorts: list[Short], today: dt.date) -> str:
    def age(s: Short) -> int:
        return (today - s.published).days if s.published else 10_000
    if any(s.views > TAKEN_VIEWS and age(s) <= TAKEN_DAYS for s in shorts):
        return "TAKEN"
    if sum(age(s) <= 30 for s in shorts) >= CROWDED_LAST_MONTH:
        return "CROWDED"
    return "OPEN"


def crowd(words: str, today: dt.date) -> str:
    ids = shorts_ids(words)
    with ThreadPoolExecutor(6) as pool:
        found = sorted((s for s in pool.map(read_short, ids) if s), key=lambda s: -s.views)
    keys = key_words(words)
    shorts = [s for s in found if on_story(s.title, keys)]
    month = sum(1 for s in shorts if s.published and (today - s.published).days <= 30)
    quarter = sum(1 for s in shorts if s.published and (today - s.published).days <= 90)
    head = (f"{verdict(shorts, today)}  {words!r}: {len(shorts)} of {len(found)} Shorts in the search are on it, "
            f"{month} from the last month, {quarter} from the last 3 months")
    rows = [f"  {'*' if s in shorts else ' '} {s.views:>10,}  {s.published or '?'}  {s.title[:80]}" for s in found[:8]]
    return "\n".join([head, *rows])


def cmd_crowd(queries: list[str]) -> int:
    today = dt.date.today()
    for q in queries:
        try:
            print(crowd(q, today))
        except Exception as e:
            print(f"FAILED  {q!r}: {e}")
    print("\n* = counted (the title has half the key words). Read the titles: search two or three ways a Short title "
          "would say it.")
    return 0


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    lp = sub.add_parser("leads", help="sourced hooks and odd news to pick stories from")
    lp.add_argument("--months", type=int, default=6, help="months of Did-you-know hooks (default 6)")
    lp.add_argument("--out", type=Path, help="write the leads here instead of printing them")
    cp = sub.add_parser("crowd", help="how many Shorts already tell each story")
    cp.add_argument("queries", nargs="+", help="search words, one story per argument")
    args = ap.parse_args(argv)
    if args.cmd == "leads":
        if not 1 <= args.months <= 24:
            ap.error("--months must be 1 to 24")
        return cmd_leads(args.months, args.out)
    return cmd_crowd(args.queries)


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
