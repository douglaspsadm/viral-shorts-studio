#!/usr/bin/env python3
"""
Upload automático para Página do Facebook via Meta Graph API (stdlib pura, sem dependências extras).
- aspect == '9:16' -> Facebook Reels (/{page_id}/video_reels)
- aspect == '16:9' -> Vídeo padrão na Página (graph-video /{page_id}/videos, upload em chunks)

Credenciais apenas via variáveis de ambiente:
  FB_PAGE_ID            -> ID numérico da Página do Facebook
  FB_PAGE_ACCESS_TOKEN  -> Page Access Token permanente (nunca é impresso nem salvo em disco)

Registro anti-duplicidade: grava 'facebook_upload.json' ao lado do project.json.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

GRAPH_VERSION = "v21.0"
GRAPH_BASE = f"https://graph.facebook.com/{GRAPH_VERSION}"
GRAPH_VIDEO_BASE = f"https://graph-video.facebook.com/{GRAPH_VERSION}"
HTTP_TIMEOUT_SEC = 180


def _http_json(url: str, data: bytes | None = None, headers: dict[str, str] | None = None) -> dict[str, Any]:
    req = urllib.request.Request(url, data=data, headers=headers or {}, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=HTTP_TIMEOUT_SEC) as resp:
            raw = resp.read().decode("utf-8", errors="replace")
            return json.loads(raw) if raw.strip() else {}
    except urllib.error.HTTPError as exc:
        body = exc.read().decode("utf-8", errors="replace")[:800]
        # Nunca expõe token na mensagem de erro
        body = re.sub(r"access_token=[^&\s\"']+", "access_token=***", body)
        raise RuntimeError(f"Meta Graph API retornou HTTP {exc.code}: {body}") from exc


def _post_form(url: str, fields: dict[str, Any]) -> dict[str, Any]:
    encoded = urllib.parse.urlencode({k: str(v) for k, v in fields.items()}).encode("utf-8")
    return _http_json(url, data=encoded, headers={"Content-Type": "application/x-www-form-urlencoded"})


def _post_multipart(url: str, fields: dict[str, Any], file_field: str, filename: str, chunk: bytes) -> dict[str, Any]:
    boundary = f"----ViralShortsFB{uuid.uuid4().hex}"
    parts: list[bytes] = []
    for k, v in fields.items():
        parts.append(
            f"--{boundary}\r\nContent-Disposition: form-data; name=\"{k}\"\r\n\r\n{v}\r\n".encode("utf-8")
        )
    parts.append(
        (
            f"--{boundary}\r\n"
            f"Content-Disposition: form-data; name=\"{file_field}\"; filename=\"{filename}\"\r\n"
            f"Content-Type: application/octet-stream\r\n\r\n"
        ).encode("utf-8")
        + chunk
        + b"\r\n"
    )
    parts.append(f"--{boundary}--\r\n".encode("utf-8"))
    body = b"".join(parts)
    return _http_json(url, data=body, headers={"Content-Type": f"multipart/form-data; boundary={boundary}"})


def build_facebook_metadata(project_data: dict[str, Any], aspect: str) -> dict[str, str]:
    yt = project_data.get("youtube") or {}
    raw_title = str(yt.get("title") or project_data.get("title") or "").strip()
    # Remove #shorts do título no Facebook
    title = re.sub(r"\s*#shorts\b", "", raw_title, flags=re.IGNORECASE).strip()

    raw_desc = str(yt.get("description") or "").strip()
    if aspect == "9:16":
        desc = re.sub(r"#Shorts\b", "#Reels", raw_desc, flags=re.IGNORECASE)
        if "#Reels" not in desc:
            desc = f"{desc}\n\n#Reels".strip()
        # No Reels do Facebook, não há campo title separado — inclui o título no topo se não estiver na descrição
        if title and title.lower() not in desc.lower():
            desc = f"{title}\n\n{desc}".strip()
    else:
        desc = re.sub(r"\s*#Shorts\b", "", raw_desc, flags=re.IGNORECASE).strip()

    return {"title": title[:255], "description": desc[:2200]}


def upload_reel(page_id: str, token: str, video_path: Path, description: str) -> dict[str, Any]:
    size = video_path.stat().st_size
    start = _post_form(
        f"{GRAPH_BASE}/{page_id}/video_reels",
        {"upload_phase": "start", "access_token": token},
    )
    video_id = str(start.get("video_id") or "")
    upload_url = str(start.get("upload_url") or "")
    if not video_id or not upload_url:
        raise RuntimeError(f"Resposta inesperada ao iniciar Reels: {start}")

    _http_json(
        upload_url,
        data=video_path.read_bytes(),
        headers={
            "Authorization": f"OAuth {token}",
            "offset": "0",
            "file_size": str(size),
        },
    )

    finish = _post_form(
        f"{GRAPH_BASE}/{page_id}/video_reels",
        {
            "upload_phase": "finish",
            "video_id": video_id,
            "video_state": "PUBLISHED",
            "description": description,
            "access_token": token,
        },
    )
    return {
        "video_id": video_id,
        "post_id": str(finish.get("post_id") or ""),
        "url": f"https://www.facebook.com/reel/{video_id}",
        "kind": "reel",
    }


def upload_long_video(page_id: str, token: str, video_path: Path, title: str, description: str) -> dict[str, Any]:
    size = video_path.stat().st_size
    endpoint = f"{GRAPH_VIDEO_BASE}/{page_id}/videos"
    start = _post_form(
        endpoint,
        {"upload_phase": "start", "file_size": size, "access_token": token},
    )
    session_id = str(start.get("upload_session_id") or "")
    video_id = str(start.get("video_id") or "")
    start_offset = int(start.get("start_offset", 0))
    end_offset = int(start.get("end_offset", size))
    if not session_id or not video_id:
        raise RuntimeError(f"Resposta inesperada ao iniciar upload de vídeo: {start}")

    with video_path.open("rb") as f:
        while start_offset < end_offset:
            f.seek(start_offset)
            chunk = f.read(end_offset - start_offset)
            resp = _post_multipart(
                endpoint,
                {
                    "upload_phase": "transfer",
                    "upload_session_id": session_id,
                    "start_offset": start_offset,
                    "access_token": token,
                },
                "video_file_chunk",
                video_path.name,
                chunk,
            )
            start_offset = int(resp.get("start_offset", end_offset))
            end_offset = int(resp.get("end_offset", end_offset))

    _post_form(
        endpoint,
        {
            "upload_phase": "finish",
            "upload_session_id": session_id,
            "title": title,
            "description": description,
            "published": "true",
            "access_token": token,
        },
    )
    return {
        "video_id": video_id,
        "url": f"https://www.facebook.com/{page_id}/videos/{video_id}",
        "kind": "video",
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Upload automático para Página do Facebook (Reels 9:16 ou Vídeo 16:9).")
    parser.add_argument("--project", required=True, help="Caminho do project.json")
    parser.add_argument("--video", help="Caminho do .mp4 renderizado")
    parser.add_argument("--aspect", choices=["9:16", "16:9"], default=None, help="Sobrescreve o aspect do project.json")
    parser.add_argument("--dry-run", action="store_true", help="Valida e imprime o payload sem chamar a Meta API")
    parser.add_argument("--force", action="store_true", help="Publica mesmo se facebook_upload.json já existir")
    args = parser.parse_args()

    try:
        project_path = Path(args.project).resolve()
        if not project_path.exists():
            raise FileNotFoundError(f"project.json não encontrado: {project_path}")

        record_path = project_path.parent / "facebook_upload.json"
        if record_path.exists() and not args.force:
            prev = json.loads(record_path.read_text(encoding="utf-8"))
            print(json.dumps({"ok": True, "skipped": "already_uploaded", **prev}, ensure_ascii=False))
            return 0

        project_data = json.loads(project_path.read_text(encoding="utf-8"))
        aspect = args.aspect or project_data.get("aspect") or "9:16"
        if aspect not in ("9:16", "16:9"):
            aspect = "9:16"

        meta = build_facebook_metadata(project_data, aspect)
        kind = "reel" if aspect == "9:16" else "video"

        if args.dry_run:
            print(json.dumps({"ok": True, "dry_run": True, "aspect": aspect, "kind": kind, "meta": meta}, ensure_ascii=False, indent=2))
            return 0

        page_id = os.environ.get("FB_PAGE_ID", "").strip()
        token = os.environ.get("FB_PAGE_ACCESS_TOKEN", "").strip()
        if not page_id or not token:
            raise RuntimeError("Variáveis FB_PAGE_ID e FB_PAGE_ACCESS_TOKEN são obrigatórias para publicar no Facebook.")

        if not args.video:
            raise ValueError("Informe --video com o caminho do .mp4.")
        video_path = Path(args.video).resolve()
        if not video_path.exists() or video_path.stat().st_size < 10_000:
            raise FileNotFoundError(f"Vídeo inválido ou não encontrado: {video_path}")

        if aspect == "9:16":
            res = upload_reel(page_id, token, video_path, meta["description"])
        else:
            res = upload_long_video(page_id, token, video_path, meta["title"], meta["description"])

        record = {
            **res,
            "aspect": aspect,
            "title": meta["title"],
            "uploaded_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        }
        record_path.write_text(json.dumps(record, ensure_ascii=False, indent=2), encoding="utf-8")
        print(json.dumps({"ok": True, **record}, ensure_ascii=False))
        return 0
    except Exception as exc:
        print(f"[erro] {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
