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
VALID_CHANNELS = ("roblox", "curiosidades")


def resolve_channel(
    project_data: dict[str, Any] | None,
    project_dir: Path | None,
    explicit: str | None = None,
) -> str:
    if explicit and explicit in VALID_CHANNELS:
        return explicit
    if isinstance(project_data, dict):
        ch = str(project_data.get("channel") or "").strip().lower()
        if ch in VALID_CHANNELS:
            return ch
    if project_dir is not None:
        slug = project_dir.name.lower()
        if slug.startswith(("roblox-", "especial-", "longo-roblox")):
            return "roblox"
        if slug.startswith(("curiosidade-", "longo-")) or "-curiosidade" in slug:
            return "curiosidades"
    return "roblox"


def channel_fb_env(channel: str) -> tuple[str, str]:
    if channel == "curiosidades":
        return "FB_PAGE_ID_CURIOSIDADES", "FB_PAGE_ACCESS_TOKEN_CURIOSIDADES"
    return "FB_PAGE_ID", "FB_PAGE_ACCESS_TOKEN"


def resolve_fb_credentials(channel: str) -> tuple[str, str, str, str, bool]:
    """Resolve credenciais do Facebook para o canal.
    Para 'curiosidades', usa FB_PAGE_*_CURIOSIDADES se configurado; caso contrário,
    faz fallback automático para a Página principal (FB_PAGE_ID / FB_PAGE_ACCESS_TOKEN)."""
    primary_id_env, primary_token_env = channel_fb_env(channel)
    page_id = os.environ.get(primary_id_env, "").strip()
    token = os.environ.get(primary_token_env, "").strip()
    if page_id and token:
        return page_id, token, primary_id_env, primary_token_env, False
    if channel == "curiosidades":
        shared_id = os.environ.get("FB_PAGE_ID", "").strip()
        shared_token = os.environ.get("FB_PAGE_ACCESS_TOKEN", "").strip()
        if shared_id and shared_token:
            return shared_id, shared_token, "FB_PAGE_ID", "FB_PAGE_ACCESS_TOKEN", True
    return "", "", primary_id_env, primary_token_env, False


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


def validate_publish_at(value: str | None, aspect: str) -> tuple[str, int] | tuple[None, None]:
    if not value:
        return None, None
    try:
        dt = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError as exc:
        raise ValueError(f"--publish-at inválido '{value}'. Use ISO-8601 UTC, ex.: 2026-12-08T21:17:00Z") from exc
    if dt.tzinfo is None:
        raise ValueError("--publish-at precisa de fuso (termine com Z para UTC).")
    now = datetime.now(timezone.utc)
    delta_sec = (dt - now).total_seconds()
    # Meta Graph API exige mínimo de 10 minutos no futuro (usamos margem de 600s)
    if delta_sec < 600:
        raise ValueError(f"--publish-at precisa estar pelo menos 10 minutos no futuro para o Facebook: {value}")
    max_days = 29 if aspect == "9:16" else 180
    if delta_sec > max_days * 86400:
        raise ValueError(f"--publish-at excede o limite de {max_days} dias do Facebook ({aspect}): {value}")
    dt_utc = dt.astimezone(timezone.utc)
    return dt_utc.strftime("%Y-%m-%dT%H:%M:%SZ"), int(dt_utc.timestamp())


def upload_reel(
    page_id: str,
    token: str,
    video_path: Path,
    description: str,
    scheduled_ts: int | None = None,
) -> dict[str, Any]:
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

    finish_fields: dict[str, Any] = {
        "upload_phase": "finish",
        "video_id": video_id,
        "video_state": "SCHEDULED" if scheduled_ts else "PUBLISHED",
        "description": description,
        "access_token": token,
    }
    if scheduled_ts:
        finish_fields["scheduled_publish_time"] = scheduled_ts

    finish = _post_form(f"{GRAPH_BASE}/{page_id}/video_reels", finish_fields)
    return {
        "video_id": video_id,
        "post_id": str(finish.get("post_id") or ""),
        "url": f"https://www.facebook.com/reel/{video_id}",
        "kind": "reel",
        "video_state": finish_fields["video_state"],
    }


def upload_long_video(
    page_id: str,
    token: str,
    video_path: Path,
    title: str,
    description: str,
    scheduled_ts: int | None = None,
) -> dict[str, Any]:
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

    finish_fields: dict[str, Any] = {
        "upload_phase": "finish",
        "upload_session_id": session_id,
        "title": title,
        "description": description,
        "published": "false" if scheduled_ts else "true",
        "access_token": token,
    }
    if scheduled_ts:
        finish_fields["scheduled_publish_time"] = scheduled_ts

    _post_form(endpoint, finish_fields)
    return {
        "video_id": video_id,
        "url": f"https://www.facebook.com/{page_id}/videos/{video_id}",
        "kind": "video",
        "published": finish_fields["published"] == "true",
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Upload automático para Página do Facebook (Reels 9:16 ou Vídeo 16:9).")
    parser.add_argument("--project", required=True, help="Caminho do project.json")
    parser.add_argument("--video", help="Caminho do .mp4 renderizado")
    parser.add_argument("--channel", choices=list(VALID_CHANNELS), default=None, help="Canal destino: roblox ou curiosidades")
    parser.add_argument("--aspect", choices=["9:16", "16:9"], default=None, help="Sobrescreve o aspect do project.json")
    parser.add_argument("--publish-at", default=None, help="Agendamento ISO-8601 UTC (>= 10 min no futuro, ex: 2026-12-08T21:17:00Z)")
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
        channel = resolve_channel(project_data, project_path.parent, args.channel)
        page_id_env, token_env = channel_fb_env(channel)
        page_id, token, resolved_page_id_env, resolved_token_env, uses_shared_page = resolve_fb_credentials(channel)
        aspect = args.aspect or project_data.get("aspect") or "9:16"
        if aspect not in ("9:16", "16:9"):
            aspect = "9:16"

        publish_at_iso, scheduled_ts = validate_publish_at(args.publish_at, aspect)
        meta = build_facebook_metadata(project_data, aspect)
        kind = "reel" if aspect == "9:16" else "video"

        if args.dry_run:
            payload: dict[str, Any] = {
                "ok": True,
                "dry_run": True,
                "channel": channel,
                "page_id_env": page_id_env,
                "token_env": token_env,
                "resolved_page_id_env": resolved_page_id_env,
                "resolved_token_env": resolved_token_env,
                "uses_shared_page": uses_shared_page,
                "fallback_page_id_env": "FB_PAGE_ID" if channel == "curiosidades" else None,
                "aspect": aspect,
                "kind": kind,
                "meta": meta,
                "publish_at": publish_at_iso,
                "scheduled_publish_time": scheduled_ts,
            }
            if kind == "reel":
                payload["video_state"] = "SCHEDULED" if scheduled_ts else "PUBLISHED"
            else:
                payload["published"] = not bool(scheduled_ts)
            print(json.dumps(payload, ensure_ascii=False, indent=2))
            return 0

        if not page_id or not token:
            fallback_hint = " (ou FB_PAGE_ID e FB_PAGE_ACCESS_TOKEN como página compartilhada)" if channel == "curiosidades" else ""
            raise RuntimeError(
                f"Variáveis {page_id_env} e {token_env}{fallback_hint} são obrigatórias para publicar no Facebook (canal '{channel}')."
            )

        if not args.video:
            raise ValueError("Informe --video com o caminho do .mp4.")
        video_path = Path(args.video).resolve()
        if not video_path.exists() or video_path.stat().st_size < 10_000:
            raise FileNotFoundError(f"Vídeo inválido ou não encontrado: {video_path}")

        if aspect == "9:16":
            res = upload_reel(page_id, token, video_path, meta["description"], scheduled_ts=scheduled_ts)
        else:
            res = upload_long_video(page_id, token, video_path, meta["title"], meta["description"], scheduled_ts=scheduled_ts)

        record = {
            **res,
            "channel": channel,
            "aspect": aspect,
            "title": meta["title"],
            "publish_at": publish_at_iso,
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
