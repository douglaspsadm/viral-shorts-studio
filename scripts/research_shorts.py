#!/usr/bin/env python3
"""
Pesquisador gratuito de YouTube Shorts virais por nicho/termo.
Suporta:
1. YouTube Data API v3 (quando YOUTUBE_API_KEY estiver definida — dados exatos de views, likes e comentários).
2. Busca pública direta no YouTube (sem API key) para descobrir Shorts em alta rapidamente.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from typing import Any


def parse_compact_views(text: str) -> int:
    if not text:
        return 0
    clean = text.lower().replace("\xa0", " ").strip()
    m = re.search(r"([\d.,]+)\s*(mi|m|mil|k|b)?", clean)
    if not m:
        return 0
    num_str = m.group(1).replace(".", "").replace(",", ".")
    try:
        val = float(num_str)
    except ValueError:
        return 0
    unit = m.group(2) or ""
    if unit in ("b",):
        val *= 1_000_000_000
    elif unit in ("mi", "m"):
        val *= 1_000_000
    elif unit in ("mil", "k"):
        val *= 1_000
    return int(val)


def search_with_api(query: str, days: int, max_results: int, region: str, api_key: str) -> list[dict[str, Any]]:
    published_after = (datetime.now(timezone.utc) - timedelta(days=days)).strftime("%Y-%m-%dT%H:%M:%SZ")
    search_params = urllib.parse.urlencode(
        {
            "part": "snippet",
            "q": f"{query} #shorts",
            "type": "video",
            "videoDuration": "short",
            "order": "viewCount",
            "publishedAfter": published_after,
            "regionCode": region,
            "maxResults": min(max_results, 25),
            "key": api_key,
        }
    )
    with urllib.request.urlopen(f"https://www.googleapis.com/youtube/v3/search?{search_params}", timeout=15) as resp:
        search_data = json.loads(resp.read().decode("utf-8"))

    ids = [item["id"]["videoId"] for item in search_data.get("items", []) if item.get("id", {}).get("videoId")]
    if not ids:
        return []

    vid_params = urllib.parse.urlencode(
        {"part": "snippet,statistics,contentDetails", "id": ",".join(ids), "key": api_key}
    )
    with urllib.request.urlopen(f"https://www.googleapis.com/youtube/v3/videos?{vid_params}", timeout=15) as resp:
        vid_data = json.loads(resp.read().decode("utf-8"))

    results = []
    for item in vid_data.get("items", []):
        stats = item.get("statistics", {})
        snippet = item.get("snippet", {})
        views = int(stats.get("viewCount", 0))
        likes = int(stats.get("likeCount", 0))
        comments = int(stats.get("commentCount", 0))
        results.append(
            {
                "id": item["id"],
                "title": snippet.get("title", ""),
                "channel": snippet.get("channelTitle", ""),
                "published_at": snippet.get("publishedAt", ""),
                "views": views,
                "likes": likes,
                "comments": comments,
                "url": f"https://www.youtube.com/shorts/{item['id']}",
            }
        )
    results.sort(key=lambda x: x["views"], reverse=True)
    return results


def search_public_youtube(query: str, max_results: int) -> list[dict[str, Any]]:
    q = urllib.parse.quote_plus(f"{query} #shorts")
    # sp=EgIYAQ%3D%3D filtra vídeos curtos (< 4 min); ordenado por relevância/alta
    url = f"https://www.youtube.com/results?search_query={q}&sp=CAMSAhAB"
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/126.0 Safari/537.36",
            "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.8",
        },
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        html = resp.read().decode("utf-8", errors="ignore")

    m = re.search(r"var ytInitialData = (\{.*?\});</script>", html)
    if not m:
        return []
    data = json.loads(m.group(1))

    found: list[dict[str, Any]] = []

    def walk(node: Any) -> None:
        if isinstance(node, dict):
            if "videoRenderer" in node:
                vr = node["videoRenderer"]
                vid = vr.get("videoId", "")
                title_runs = vr.get("title", {}).get("runs", [])
                title = "".join(r.get("text", "") for r in title_runs)
                owner_runs = vr.get("ownerText", {}).get("runs", [])
                channel = "".join(r.get("text", "") for r in owner_runs)
                view_text = vr.get("viewCountText", {}).get("simpleText", "") or "".join(
                    r.get("text", "") for r in vr.get("viewCountText", {}).get("runs", [])
                )
                pub_text = vr.get("publishedTimeText", {}).get("simpleText", "")
                if vid and title:
                    found.append(
                        {
                            "id": vid,
                            "title": title,
                            "channel": channel,
                            "published_at": pub_text,
                            "views": parse_compact_views(view_text),
                            "views_label": view_text,
                            "url": f"https://www.youtube.com/shorts/{vid}",
                        }
                    )
            for v in node.values():
                walk(v)
        elif isinstance(node, list):
            for item in node:
                walk(item)

    walk(data)
    # Deduplica preservando os maiores
    seen: set[str] = set()
    unique = []
    for item in found:
        if item["id"] not in seen:
            seen.add(item["id"])
            unique.append(item)
    unique.sort(key=lambda x: x["views"], reverse=True)
    return unique[:max_results]


def main() -> int:
    parser = argparse.ArgumentParser(description="Pesquisa YouTube Shorts virais por nicho.")
    parser.add_argument("--query", required=True, help="Nicho ou tema (ex: 'virais do Roblox', 'curiosidades')")
    parser.add_argument("--days", type=int, default=14, help="Janela em dias (apenas com YOUTUBE_API_KEY)")
    parser.add_argument("--max-results", type=int, default=10, help="Quantidade de resultados")
    parser.add_argument("--region", default="BR", help="Código do país (BR, US...)")
    parser.add_argument("--json", action="store_true", help="Saída em JSON")
    args = parser.parse_args()

    api_key = os.environ.get("YOUTUBE_API_KEY", "").strip()
    if api_key:
        items = search_with_api(args.query, args.days, args.max_results, args.region, api_key)
        source = "youtube_data_api_v3"
    else:
        items = search_public_youtube(args.query, args.max_results)
        source = "youtube_public_search"

    if args.json:
        print(json.dumps({"query": args.query, "source": source, "results": items}, ensure_ascii=False, indent=2))
        return 0

    print(f"\n=== Shorts em alta para: '{args.query}' (fonte: {source}) ===\n")
    if not items:
        print("Nenhum resultado encontrado.")
        return 0

    for i, item in enumerate(items, start=1):
        views_txt = item.get("views_label") or f"{item['views']:,}".replace(",", ".")
        print(f"{i:2d}. {item['title']}")
        print(f"    Canal: {item['channel']} | Views: {views_txt} | Publicado: {item['published_at']}")
        print(f"    Link:  {item['url']}\n")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
