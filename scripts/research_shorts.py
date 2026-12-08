#!/usr/bin/env python3
"""
Pesquisador gratuito de YouTube Shorts virais por nicho/termo.
Suporta:
1. YouTube Data API v3 (quando YOUTUBE_API_KEY estiver definida — dados exatos de views, likes e comentários).
2. Busca pública direta no YouTube (sem API key), com suporte aos renderers atuais de Shorts
   (shortsLockupViewModel, reelItemRenderer e videoRenderer) e filtros de período (--days).
"""

from __future__ import annotations

import argparse
import base64
import json
import os
import re
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from typing import Any

# Filtros oficiais `sp` do YouTube (protobuf em base64):
# - type=Shorts (field 2.2 = 9) + duration=short (field 2.3 = 1)
# - upload date (field 2.1): 2=Hoje, 3=Esta semana, 4=Este mês
SP_SHORTS_ONLY = "EgQQCRgB"
SP_SHORTS_TODAY = base64.b64encode(bytes.fromhex("1206080210091801")).decode("ascii")
SP_SHORTS_WEEK = base64.b64encode(bytes.fromhex("1206080310091801")).decode("ascii")
SP_SHORTS_MONTH = base64.b64encode(bytes.fromhex("1206080410091801")).decode("ascii")
SP_SHORT_DURATION = "EgIYAQ%3D%3D"


def parse_compact_views(text: str) -> int:
    if not text:
        return 0
    clean = text.lower().replace("\xa0", " ").strip()
    m = re.search(r"(\d[\d.,]*)\s*(bi|b|mi|m|mil|k)?\b", clean)
    if not m:
        return 0
    raw_num = m.group(1)
    unit = m.group(2) or ""

    if unit:
        # Com sufixo (ex.: "1,5 mi", "1.5M", "101 mil", "424K"): vírgula ou ponto com 1-2 casas é decimal
        if "," in raw_num and "." in raw_num:
            num_str = raw_num.replace(".", "").replace(",", ".")
        elif "," in raw_num:
            num_str = raw_num.replace(",", ".")
        elif re.search(r"\.\d{1,2}$", raw_num):
            num_str = raw_num
        else:
            num_str = raw_num.replace(".", "")
    else:
        # Sem sufixo (ex.: "12.345 visualizações" ou "12,345 views"): separador de milhar
        num_str = raw_num.replace(".", "").replace(",", "")

    try:
        val = float(num_str)
    except ValueError:
        return 0

    if unit in ("bi", "b"):
        val *= 1_000_000_000
    elif unit in ("mi", "m"):
        val *= 1_000_000
    elif unit in ("mil", "k"):
        val *= 1_000
    return int(val)


def _split_views_and_published(secondary_text: str) -> tuple[str, str]:
    if not secondary_text:
        return "", ""
    parts = [p.strip() for p in re.split(r"\s*[·•]\s*", secondary_text) if p.strip()]
    views_label = ""
    published_at = ""
    for part in parts:
        low = part.lower()
        if any(tok in low for tok in ("visualiza", "view", "assist")):
            views_label = part
        elif any(tok in low for tok in ("há ", "ago", "streamed", "transmitido")):
            published_at = part
    if not views_label and parts:
        views_label = parts[0]
    if not published_at and len(parts) > 1:
        published_at = parts[1]
    return views_label, published_at


def _parse_shorts_lockup(sl: dict[str, Any]) -> dict[str, Any] | None:
    vid = (
        sl.get("onTap", {})
        .get("innertubeCommand", {})
        .get("reelWatchEndpoint", {})
        .get("videoId", "")
    )
    if not vid:
        entity_id = sl.get("entityId", "")
        m = re.search(r"([A-Za-z0-9_-]{11})$", entity_id)
        if m:
            vid = m.group(1)

    om = sl.get("overlayMetadata", {})
    title = om.get("primaryText", {}).get("content", "").strip()
    secondary = om.get("secondaryText", {}).get("content", "").strip()
    views_label, pub_text = _split_views_and_published(secondary)

    a11y = sl.get("accessibilityText", "")
    if not title and a11y:
        title = a11y.split(",")[0].strip()
    if not views_label and a11y:
        m_views = re.search(r"([\d.,]+\s*(?:bi|b|mi|m|mil|k)?\s*(?:visualiza\w*|views?))", a11y, re.I)
        if m_views:
            views_label = m_views.group(1).strip()
    if not pub_text and a11y:
        m_pub = re.search(r"(há\s+[^,-]+|\d+\s+\w+\s+ago)", a11y, re.I)
        if m_pub:
            pub_text = m_pub.group(1).strip()

    if not vid or not title:
        return None
    return {
        "id": vid,
        "title": title,
        "channel": "",
        "published_at": pub_text,
        "views": parse_compact_views(views_label),
        "views_label": views_label,
        "url": f"https://www.youtube.com/shorts/{vid}",
        "renderer": "shortsLockupViewModel",
    }


def _parse_reel_item(ri: dict[str, Any]) -> dict[str, Any] | None:
    vid = ri.get("videoId", "") or ri.get("navigationEndpoint", {}).get("reelWatchEndpoint", {}).get("videoId", "")
    headline = ri.get("headline", {})
    title = headline.get("simpleText", "") or "".join(r.get("text", "") for r in headline.get("runs", []))
    view_obj = ri.get("viewCountText", {})
    view_text = view_obj.get("simpleText", "") or "".join(r.get("text", "") for r in view_obj.get("runs", []))
    if not vid or not title:
        return None
    return {
        "id": vid,
        "title": title.strip(),
        "channel": "",
        "published_at": "",
        "views": parse_compact_views(view_text),
        "views_label": view_text.strip(),
        "url": f"https://www.youtube.com/shorts/{vid}",
        "renderer": "reelItemRenderer",
    }


def _parse_video_renderer(vr: dict[str, Any]) -> dict[str, Any] | None:
    vid = vr.get("videoId", "")
    title = "".join(r.get("text", "") for r in vr.get("title", {}).get("runs", [])) or vr.get("title", {}).get("simpleText", "")
    channel = "".join(r.get("text", "") for r in vr.get("ownerText", {}).get("runs", []))
    view_obj = vr.get("viewCountText", {})
    view_text = view_obj.get("simpleText", "") or "".join(r.get("text", "") for r in view_obj.get("runs", []))
    pub_text = vr.get("publishedTimeText", {}).get("simpleText", "")
    if not vid or not title:
        return None
    return {
        "id": vid,
        "title": title.strip(),
        "channel": channel.strip(),
        "published_at": pub_text.strip(),
        "views": parse_compact_views(view_text),
        "views_label": view_text.strip(),
        "url": f"https://www.youtube.com/shorts/{vid}",
        "renderer": "videoRenderer",
    }


def extract_items_from_yt_data(data: Any) -> list[dict[str, Any]]:
    found: list[dict[str, Any]] = []

    def walk(node: Any) -> None:
        if isinstance(node, dict):
            if "shortsLockupViewModel" in node and isinstance(node["shortsLockupViewModel"], dict):
                item = _parse_shorts_lockup(node["shortsLockupViewModel"])
                if item:
                    found.append(item)
            if "reelItemRenderer" in node and isinstance(node["reelItemRenderer"], dict):
                item = _parse_reel_item(node["reelItemRenderer"])
                if item:
                    found.append(item)
            if "videoRenderer" in node and isinstance(node["videoRenderer"], dict):
                item = _parse_video_renderer(node["videoRenderer"])
                if item:
                    found.append(item)
            for v in node.values():
                walk(v)
        elif isinstance(node, list):
            for x in node:
                walk(x)

    walk(data)
    return found


def search_with_api(query: str, days: int, max_results: int, region: str, api_key: str) -> list[dict[str, Any]]:
    published_after = (datetime.now(timezone.utc) - timedelta(days=days)).strftime("%Y-%m-%dT%H:%M:%SZ")
    q_text = query if "short" in query.lower() else f"{query} #shorts"
    search_params = urllib.parse.urlencode(
        {
            "part": "snippet",
            "q": q_text,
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


def _fetch_yt_initial_data(query: str, sp: str = "", region: str = "BR") -> dict[str, Any] | None:
    q = urllib.parse.quote_plus(query)
    url = f"https://www.youtube.com/results?search_query={q}"
    if sp:
        sp_encoded = sp if "%" in sp else urllib.parse.quote(sp, safe="")
        url += f"&sp={sp_encoded}"
    if region:
        url += f"&gl={urllib.parse.quote(region.upper())}"
    accept_lang = "pt-BR,pt;q=0.9,en;q=0.8" if region.upper() == "BR" else "en-US,en;q=0.9"
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": (
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
            ),
            "Accept-Language": accept_lang,
            "Cookie": "CONSENT=YES+cb.20210328-17-p0.en+FX+999; SOCS=CAI",
        },
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        html = resp.read().decode("utf-8", errors="ignore")

    m = re.search(r"var ytInitialData = (\{.*?\});</script>", html)
    if not m:
        return None
    return json.loads(m.group(1))


def _choose_sp_candidates(days: int) -> list[str]:
    if days <= 1:
        return [SP_SHORTS_TODAY, SP_SHORTS_WEEK, SP_SHORTS_ONLY, SP_SHORT_DURATION]
    if days <= 7:
        return [SP_SHORTS_WEEK, SP_SHORTS_MONTH, SP_SHORTS_ONLY, SP_SHORT_DURATION]
    if days <= 30:
        return [SP_SHORTS_MONTH, SP_SHORTS_ONLY, SP_SHORT_DURATION]
    return [SP_SHORTS_ONLY, SP_SHORT_DURATION, ""]


def search_public_youtube(query: str, max_results: int, days: int = 14, region: str = "BR") -> list[dict[str, Any]]:
    clean_query = query.strip()
    seen: set[str] = set()
    unique: list[dict[str, Any]] = []

    for sp in _choose_sp_candidates(days):
        # Com filtro oficial de Shorts, não polui a query com #shorts duplicado
        q_str = clean_query if sp in (SP_SHORTS_TODAY, SP_SHORTS_WEEK, SP_SHORTS_MONTH, SP_SHORTS_ONLY) else (
            clean_query if "short" in clean_query.lower() else f"{clean_query} #shorts"
        )
        try:
            data = _fetch_yt_initial_data(q_str, sp=sp, region=region)
        except Exception:
            continue
        if not data:
            continue

        for item in extract_items_from_yt_data(data):
            if item["id"] not in seen:
                seen.add(item["id"])
                unique.append(item)

        if len(unique) >= max_results:
            break

    unique.sort(key=lambda x: x["views"], reverse=True)
    return unique[:max_results]


def main() -> int:
    parser = argparse.ArgumentParser(description="Pesquisa YouTube Shorts virais por nicho.")
    parser.add_argument("--query", required=True, help="Nicho ou tema (ex: 'virais do Roblox', 'curiosidades')")
    parser.add_argument("--days", type=int, default=14, help="Janela em dias (usada na API e no filtro público)")
    parser.add_argument("--max-results", type=int, default=10, help="Quantidade de resultados")
    parser.add_argument("--region", default="BR", help="Código do país (BR, US...)")
    parser.add_argument("--json", action="store_true", help="Saída em JSON")
    args = parser.parse_args()

    api_key = os.environ.get("YOUTUBE_API_KEY", "").strip()
    if api_key:
        items = search_with_api(args.query, args.days, args.max_results, args.region, api_key)
        source = "youtube_data_api_v3"
    else:
        items = search_public_youtube(args.query, args.max_results, days=args.days, region=args.region)
        source = "youtube_public_search"

    if args.json:
        print(json.dumps({"query": args.query, "days": args.days, "region": args.region, "source": source, "results": items}, ensure_ascii=False, indent=2))
        return 0

    print(f"\n=== Shorts em alta para: '{args.query}' (últimos {args.days}d, região={args.region}, fonte={source}) ===\n")
    if not items:
        print("Nenhum resultado encontrado.")
        return 0

    for i, item in enumerate(items, start=1):
        views_txt = item.get("views_label") or f"{item['views']:,}".replace(",", ".")
        ch_part = f"Canal: {item['channel']} | " if item.get("channel") else ""
        print(f"{i:2d}. {item['title']}")
        print(f"    {ch_part}Views: {views_txt} | Publicado: {item['published_at']}")
        print(f"    Link:  {item['url']}\n")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
