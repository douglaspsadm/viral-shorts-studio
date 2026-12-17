#!/usr/bin/env python3
"""
Biblioteca local reutilizável de assets + buscador gratuito no Internet Archive (archive.org).

Uso:
  python3 scripts/asset_library.py index
  python3 scripts/asset_library.py search-local --query "oceano" --style cinematic
  python3 scripts/asset_library.py search-archive --query "vintage ocean map" --media image --limit 8
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent
LIBRARY_DIR = REPO_ROOT / "assets" / "library"
CATALOG_PATH = LIBRARY_DIR / "catalog.json"
MEDIA_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".mp4", ".mp3", ".wav"}


def classify_style(rel_path: str, prompt_text: str = "") -> str:
    norm = rel_path.replace("\\", "/").lower()
    if norm.startswith("assets/sfx/") or "/sfx/" in norm:
        return "sfx"
    if norm.startswith("assets/bgm/") or "/bgm/" in norm:
        return "bgm"
    if norm.startswith("assets/library/archive/") or "/archive/" in norm:
        return "archive"
    low = f"{norm} {prompt_text}".lower()
    if "roblox-" in low or ("blocky" in low and "papercraft" not in low):
        return "roblox"
    if "papercraft" in low or "paper craft" in low:
        return "papercraft"
    if "cinematic" in low or "documentary" in low or "photorealistic" in low or "curiosidade-" in low:
        return "cinematic"
    return "shared"


def index_local_assets(repo_root: Path = REPO_ROOT) -> dict[str, Any]:
    items: list[dict[str, Any]] = []

    # 1. Biblioteca dedicada assets/library/, assets/bgm/, assets/sfx/
    for sub in ("library", "bgm", "sfx"):
        base = repo_root / "assets" / sub
        if not base.exists():
            continue
        for file in sorted(base.rglob("*")):
            if not file.is_file() or file.suffix.lower() not in MEDIA_EXTS:
                continue
            rel = file.relative_to(repo_root).as_posix()
            tokens = [t for t in re.split(r"[^a-z0-9]+", file.stem.lower()) if len(t) >= 2]
            items.append({
                "path": rel,
                "source": f"assets/{sub}",
                "style": classify_style(rel),
                "kind": "audio" if file.suffix.lower() in {".mp3", ".wav"} else ("video" if file.suffix.lower() == ".mp4" else "image"),
                "bytes": file.stat().st_size,
                "tags": sorted(set(tokens + [sub])),
                "description": file.stem.replace("-", " ").replace("_", " "),
            })

    # 2. Assets já gerados em projects/*/assets/ (reaproveitáveis em compilados e novos ângulos)
    projects_dir = repo_root / "projects"
    if projects_dir.exists():
        for proj in sorted(projects_dir.iterdir()):
            if not proj.is_dir():
                continue
            manifest_file = proj / "project.json"
            scene_prompts: dict[str, str] = {}
            if manifest_file.exists():
                try:
                    data = json.loads(manifest_file.read_text(encoding="utf-8"))
                    for s in data.get("scenes", []):
                        img = str(s.get("image") or "").replace("\\", "/")
                        if img:
                            scene_prompts[Path(img).name] = f"{s.get('caption', '')} {s.get('visual_prompt', '')}".strip()
                except Exception:
                    pass
            assets_dir = proj / "assets"
            if not assets_dir.exists():
                continue
            for file in sorted(assets_dir.rglob("*")):
                if not file.is_file() or file.suffix.lower() not in MEDIA_EXTS:
                    continue
                rel = file.relative_to(repo_root).as_posix()
                prompt_hint = scene_prompts.get(file.name, "")
                raw_tags = re.split(r"[^a-z0-9]+", f"{proj.name} {file.stem}".lower())
                tags = sorted({t for t in raw_tags if len(t) >= 3 and t not in {"cena", "assets", "animated"}})
                items.append({
                    "path": rel,
                    "source": f"projects/{proj.name}",
                    "style": classify_style(rel, prompt_hint),
                    "kind": "video" if file.suffix.lower() == ".mp4" else "image",
                    "bytes": file.stat().st_size,
                    "tags": tags,
                    "description": prompt_hint[:220] if prompt_hint else proj.name,
                })

    catalog = {
        "total": len(items),
        "items": items,
    }
    lib_dir = repo_root / "assets" / "library"
    lib_dir.mkdir(parents=True, exist_ok=True)
    (lib_dir / "catalog.json").write_text(json.dumps(catalog, ensure_ascii=False, indent=2), encoding="utf-8")
    return catalog


def search_local_catalog(query: str, style: str = "", limit: int = 15, repo_root: Path = REPO_ROOT) -> list[dict[str, Any]]:
    catalog_file = repo_root / "assets" / "library" / "catalog.json"
    if not catalog_file.exists():
        catalog = index_local_assets(repo_root)
    else:
        catalog = json.loads(catalog_file.read_text(encoding="utf-8"))

    terms = [t for t in re.split(r"\s+", query.strip().lower()) if t]
    matches: list[tuple[int, dict[str, Any]]] = []
    for item in catalog.get("items", []):
        if style and item.get("style") != style.lower():
            continue
        haystack = f"{item.get('path', '')} {' '.join(item.get('tags', []))} {item.get('description', '')}".lower()
        score = sum(1 for term in terms if term in haystack)
        if not terms or score > 0:
            matches.append((score, item))

    matches.sort(key=lambda pair: (-pair[0], pair[1].get("path", "")))
    return [item for _, item in matches[:limit]]


def parse_archive_response(payload: dict[str, Any]) -> list[dict[str, Any]]:
    docs = (payload.get("response") or {}).get("docs") or []
    results: list[dict[str, Any]] = []
    for doc in docs:
        identifier = str(doc.get("identifier") or "").strip()
        if not identifier:
            continue
        results.append({
            "identifier": identifier,
            "title": str(doc.get("title") or identifier),
            "mediatype": str(doc.get("mediatype") or ""),
            "year": doc.get("year"),
            "licenseurl": doc.get("licenseurl"),
            "details_url": f"https://archive.org/details/{identifier}",
            "thumb_url": f"https://archive.org/services/img/{identifier}",
            "download_listing_url": f"https://archive.org/metadata/{identifier}/files",
        })
    return results


def search_archive_org(query: str, media: str = "image", limit: int = 10) -> list[dict[str, Any]]:
    q = f"({query}) AND mediatype:{media}" if media and media != "all" else query
    params = urllib.parse.urlencode({
        "q": q,
        "fl[]": ["identifier", "title", "mediatype", "year", "licenseurl"],
        "rows": str(max(1, min(30, limit))),
        "page": "1",
        "output": "json",
    }, doseq=True)
    url = f"https://archive.org/advancedsearch.php?{params}"
    req = urllib.request.Request(url, headers={"User-Agent": "viral-shorts-studio/1.0"})
    with urllib.request.urlopen(req, timeout=20) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    return parse_archive_response(data)


def main() -> int:
    parser = argparse.ArgumentParser(description="Biblioteca reutilizável de assets e busca gratuita no Archive.org.")
    sub = parser.add_subparsers(dest="cmd", required=True)

    sub.add_parser("index", help="Indexa assets/library e projects/*/assets em assets/library/catalog.json")

    p_local = sub.add_parser("search-local", help="Busca assets locais já gerados para reaproveitamento")
    p_local.add_argument("--query", default="", help="Palavras-chave (ex.: oceano, arena, castelo)")
    p_local.add_argument("--style", default="", help="Filtrar por estilo: roblox, cinematic, papercraft, sfx, bgm, archive")
    p_local.add_argument("--limit", type=int, default=15)

    p_arc = sub.add_parser("search-archive", help="Busca mídia pública gratuita no Internet Archive (archive.org)")
    p_arc.add_argument("--query", required=True, help="Termo de busca (preferencialmente em inglês)")
    p_arc.add_argument("--media", choices=["image", "movies", "audio", "all"], default="image")
    p_arc.add_argument("--limit", type=int, default=10)

    args = parser.parse_args()
    if args.cmd == "index":
        cat = index_local_assets()
        print(json.dumps({"ok": True, "total": cat["total"], "catalog": str(CATALOG_PATH)}, ensure_ascii=False, indent=2))
        return 0
    if args.cmd == "search-local":
        hits = search_local_catalog(args.query, style=args.style, limit=args.limit)
        print(json.dumps({"ok": True, "count": len(hits), "items": hits}, ensure_ascii=False, indent=2))
        return 0
    if args.cmd == "search-archive":
        try:
            hits = search_archive_org(args.query, media=args.media, limit=args.limit)
            print(json.dumps({"ok": True, "count": len(hits), "items": hits}, ensure_ascii=False, indent=2))
            return 0
        except Exception as exc:
            print(json.dumps({"ok": False, "error": str(exc)}, ensure_ascii=False, indent=2), file=sys.stderr)
            return 2
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
