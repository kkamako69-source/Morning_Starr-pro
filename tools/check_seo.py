#!/usr/bin/env python3
"""Validate the public sitemap and robots.txt for the Morning Starr GitHub Pages site."""
from __future__ import annotations

from pathlib import Path
from urllib.parse import urlparse
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://kkamako69-source.github.io/Morning_Starr-pro"
SITEMAP_URL = f"{BASE}/sitemap.xml"
NS = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}


def fail(message: str) -> int:
    print(f"ERREUR SEO : {message}")
    return 1


def main() -> int:
    robots_path = ROOT / "robots.txt"
    sitemap_path = ROOT / "sitemap.xml"

    if not robots_path.is_file():
        return fail("robots.txt absent")
    if not sitemap_path.is_file():
        return fail("sitemap.xml absent")

    robots = robots_path.read_text(encoding="utf-8")
    declared = [
        line.partition(":")[2].strip()
        for line in robots.splitlines()
        if line.strip().lower().startswith("sitemap:")
    ]
    if SITEMAP_URL not in declared:
        return fail("robots.txt ne référence pas le sitemap officiel")

    try:
        tree = ET.parse(sitemap_path)
    except ET.ParseError as exc:
        return fail(f"sitemap.xml invalide : {exc}")

    locations = [
        node.text.strip()
        for node in tree.findall(".//sm:loc", NS)
        if node.text and node.text.strip()
    ]
    if not locations:
        return fail("aucune URL <loc> dans le sitemap")
    if len(locations) != len(set(locations)):
        return fail("URL en double dans le sitemap")

    for url in locations:
        parsed = urlparse(url)
        if parsed.scheme != "https" or parsed.netloc != "kkamako69-source.github.io":
            return fail(f"URL hors du domaine officiel : {url}")
        if not parsed.path.startswith("/Morning_Starr-pro/"):
            return fail(f"URL hors du chemin GitHub Pages : {url}")
        if parsed.query or parsed.fragment:
            return fail(f"URL avec query/fragment non souhaité : {url}")

    expected = {
        f"{BASE}/",
        f"{BASE}/hub/",
        f"{BASE}/smoke-party/",
    }
    missing = sorted(expected.difference(locations))
    if missing:
        return fail("URL publique attendue manquante : " + ", ".join(missing))

    print(f"OK SEO : robots.txt référence le sitemap ; {len(locations)} URL vérifiées.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
