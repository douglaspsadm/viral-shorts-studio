#!/usr/bin/env python3
"""
Uploader automático para YouTube Shorts via YouTube Data API v3 (OAuth 2.0).

Novidades para rodar em agente / GitHub Actions:
  - Credenciais podem vir de variáveis de ambiente (YOUTUBE_CLIENT_SECRET / YOUTUBE_TOKEN, conteúdo JSON),
    sem gravar nada em disco.
  - Modo não interativo (--non-interactive ou CI=true): nunca abre navegador; falha com mensagem clara.
  - Controle de duplicidade: grava projects/<slug>/upload.json com o videoId e recusa subir de novo (use --force).
  - Retry com backoff em erros 5xx / rede.
  - Valida --publish-at (UTC, no futuro) e o vídeo (.render.json do render_short.py, duração <= 180s).
  - Saída final em JSON numa única linha (fácil de o agente ler).
"""

from __future__ import annotations

import argparse
import json
import os
import random
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

SCOPES = ["https://www.googleapis.com/auth/youtube.upload"]
RETRIABLE_STATUS = {500, 502, 503, 504}
MAX_RETRIES = 5
MAX_SHORT_SEC = 180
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


def channel_token_config(channel: str) -> tuple[str, Path]:
    if channel == "curiosidades":
        return "YOUTUBE_TOKEN_CURIOSIDADES", Path("credentials/youtube_token_curiosidades.json")
    return "YOUTUBE_TOKEN", Path("credentials/youtube_token.json")


# ------------------------------------------------------------------ metadados
def build_metadata(project_data: dict[str, Any], privacy: str, publish_at: str | None) -> dict[str, Any]:
    yt = project_data.get("youtube", {})
    is_short = (project_data.get("aspect") or "9:16") == "9:16"
    title = str(yt.get("title") or project_data.get("title") or "Short Viral").strip()
    if is_short and "#shorts" not in title.lower() and len(title) + 8 <= 100:
        title = f"{title} #Shorts"
    if len(title) > 100:
        title = title[:97].rstrip() + "..."

    description = str(yt.get("description") or "").strip()
    if is_short and "#shorts" not in description.lower():
        description = (description + "\n\n#Shorts").strip()
    description = description[:5000]

    tags = [str(t).strip() for t in (yt.get("tags") or ["shorts", "curiosidades"]) if str(t).strip()]
    # A API rejeita o vídeo se a soma dos tags passar de ~500 caracteres
    trimmed: list[str] = []
    total = 0
    for t in tags:
        if total + len(t) + 1 > 480:
            break
        trimmed.append(t)
        total += len(t) + 1

    if "made_for_kids" not in yt:
        raise ValueError(
            "project.json precisa declarar youtube.made_for_kids (true/false). "
            "É obrigação legal do canal (COPPA); o script não assume valor padrão."
        )

    status: dict[str, Any] = {
        "privacyStatus": "private" if publish_at else privacy,
        "selfDeclaredMadeForKids": bool(yt["made_for_kids"]),
    }
    if "contains_synthetic_media" in yt:
        status["containsSyntheticMedia"] = bool(yt["contains_synthetic_media"])
    if publish_at:
        status["publishAt"] = publish_at

    lang = yt.get("language", "pt-BR")
    return {
        "snippet": {
            "title": title,
            "description": description,
            "tags": trimmed,
            "categoryId": str(yt.get("category_id") or "22"),
            "defaultLanguage": lang,
            "defaultAudioLanguage": lang,
        },
        "status": status,
    }


def validate_publish_at(value: str | None) -> str | None:
    if not value:
        return None
    try:
        dt = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError as exc:
        raise ValueError(f"--publish-at inválido '{value}'. Use ISO-8601 UTC, ex.: 2026-12-05T21:00:00Z") from exc
    if dt.tzinfo is None:
        raise ValueError("--publish-at precisa de fuso (termine com Z para UTC).")
    if dt <= datetime.now(timezone.utc):
        raise ValueError(f"--publish-at está no passado: {value}")
    return dt.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def check_video(video_path: Path) -> None:
    sidecar = video_path.with_suffix(".render.json")
    if not sidecar.exists():
        print(f"[aviso] {sidecar.name} não encontrado; pulando checagem de qualidade do render.", file=sys.stderr)
        return
    info = json.loads(sidecar.read_text(encoding="utf-8"))
    dur = float(info.get("duration_sec") or 0)
    is_short = (info.get("aspect") or "9:16") == "9:16"
    if dur <= 0 or (is_short and dur > MAX_SHORT_SEC):
        raise ValueError(f"Duração {dur}s fora do limite de Shorts (1..{MAX_SHORT_SEC}s).")
    if info.get("missing_assets"):
        raise ValueError(f"Render com assets faltando, não publico: {info['missing_assets']}")


# ------------------------------------------------------------------ credenciais
def _load_json_source(env_name: str, file_path: Path) -> dict[str, Any] | None:
    raw = os.environ.get(env_name, "").strip()
    if raw:
        return json.loads(raw)
    if file_path.exists():
        return json.loads(file_path.read_text(encoding="utf-8"))
    return None


def get_credentials(
    client_secret: Path,
    token_path: Path,
    interactive: bool,
    token_env: str = "YOUTUBE_TOKEN",
    force_reauth: bool = False,
):
    from google.auth.transport.requests import Request  # type: ignore
    from google.oauth2.credentials import Credentials  # type: ignore

    token_info = None if force_reauth else _load_json_source(token_env, token_path)
    creds = Credentials.from_authorized_user_info(token_info, SCOPES) if token_info else None

    if creds and creds.valid:
        return creds
    if creds and creds.refresh_token:
        try:
            creds.refresh(Request())
            return creds  # token renovado só em memória; o refresh_token continua o mesmo
        except Exception as exc:
            if not interactive:
                channel_flag = " --channel curiosidades" if token_env == "YOUTUBE_TOKEN_CURIOSIDADES" else ""
                raise RuntimeError(
                    f"Falha ao renovar o token ({exc}). Se for 'invalid_grant', o refresh token expirou/foi revogado: "
                    f"rode 'python scripts/upload_youtube.py --auth-only{channel_flag}' localmente e atualize o secret {token_env}. "
                    "Dica: app OAuth em modo 'Testing' expira o token a cada 7 dias; mude para 'In production'."
                ) from exc

    if not interactive:
        channel_flag = " --channel curiosidades" if token_env == "YOUTUBE_TOKEN_CURIOSIDADES" else ""
        raise RuntimeError(
            f"Sem token válido em {token_env} / {token_path} e modo não interativo: "
            f"rode 'python scripts/upload_youtube.py --auth-only{channel_flag}' localmente."
        )

    from google_auth_oauthlib.flow import InstalledAppFlow  # type: ignore

    secret_info = _load_json_source("YOUTUBE_CLIENT_SECRET", client_secret)
    if not secret_info:
        raise FileNotFoundError(f"Credencial OAuth não encontrada (env YOUTUBE_CLIENT_SECRET ou {client_secret}).")
    if token_env == "YOUTUBE_TOKEN_CURIOSIDADES":
        print("[oauth] Na tela do Google, selecione o canal de CURIOSIDADES (Brand Account) vinculado à sua conta.")
    flow = InstalledAppFlow.from_client_config(secret_info, SCOPES)
    creds = flow.run_local_server(port=0, prompt="consent", access_type="offline")
    token_path.parent.mkdir(parents=True, exist_ok=True)
    token_path.write_text(creds.to_json(), encoding="utf-8")
    print(f"[ok] Token OAuth salvo em: {token_path} (cadastre o conteúdo no secret {token_env})")
    return creds


# ------------------------------------------------------------------ upload
def upload_video(video_path: Path, body: dict[str, Any], creds) -> dict[str, Any]:
    from googleapiclient.discovery import build  # type: ignore
    from googleapiclient.errors import HttpError  # type: ignore
    from googleapiclient.http import MediaFileUpload  # type: ignore

    youtube = build("youtube", "v3", credentials=creds, cache_discovery=False)
    media = MediaFileUpload(str(video_path), chunksize=8 * 1024 * 1024, resumable=True, mimetype="video/mp4")
    request = youtube.videos().insert(part="snippet,status", body=body, media_body=media)

    response = None
    retry = 0
    while response is None:
        try:
            status, response = request.next_chunk()
            if status:
                print(f"[upload] {int(status.progress() * 100)}%", file=sys.stderr)
        except HttpError as exc:
            if exc.resp.status in RETRIABLE_STATUS and retry < MAX_RETRIES:
                retry += 1
            else:
                reason = ""
                try:
                    reason = json.loads(exc.content)["error"]["errors"][0]["reason"]
                except Exception:
                    pass
                if reason in {"quotaExceeded", "uploadLimitExceeded"}:
                    raise RuntimeError(f"Cota do YouTube esgotada ({reason}). Tente amanhã.") from exc
                raise
        except (ConnectionError, TimeoutError, OSError):
            if retry >= MAX_RETRIES:
                raise
            retry += 1
        else:
            continue
        wait = min(60, (2 ** retry) + random.random())
        print(f"[retry] tentativa {retry}/{MAX_RETRIES} em {wait:.1f}s", file=sys.stderr)
        time.sleep(wait)

    return response


# ------------------------------------------------------------------ main
def main() -> int:
    parser = argparse.ArgumentParser(description="Upload automático de YouTube Shorts via YouTube Data API v3.")
    parser.add_argument("--video", help="Caminho do arquivo .mp4 renderizado")
    parser.add_argument("--project", help="Caminho do project.json com metadados")
    parser.add_argument("--channel", choices=list(VALID_CHANNELS), default=None, help="Canal destino: roblox ou curiosidades")
    parser.add_argument("--privacy", choices=["private", "unlisted", "public"], default="private")
    parser.add_argument("--publish-at", default=None, help="ISO-8601 UTC (ex: 2026-12-05T21:00:00Z)")
    parser.add_argument("--client-secret", default="credentials/client_secret.json")
    parser.add_argument("--token", default=None, help="Caminho do token OAuth (padrão automático por --channel)")
    parser.add_argument("--auth-only", action="store_true", help="Só autentica e gera o token (uso local)")
    parser.add_argument("--dry-run", action="store_true", help="Valida e imprime o payload sem enviar")
    parser.add_argument("--force", action="store_true", help="Sobe mesmo se upload.json já existir")
    parser.add_argument("--non-interactive", action="store_true", help="Nunca abre navegador (padrão quando CI=true)")
    args = parser.parse_args()

    interactive = not (args.non_interactive or os.environ.get("CI") == "true")

    try:
        if args.auth_only:
            channel = args.channel or "roblox"
            token_env, default_token_path = channel_token_config(channel)
            token_path = Path(args.token) if args.token else default_token_path
            get_credentials(
                Path(args.client_secret),
                token_path,
                interactive=True,
                token_env=token_env,
                force_reauth=args.force,
            )
            return 0

        if not args.project:
            raise ValueError("Informe --project (ou use --auth-only).")
        project_path = Path(args.project).resolve()
        if not project_path.exists():
            raise FileNotFoundError(f"project.json não encontrado: {project_path}")

        project_data = json.loads(project_path.read_text(encoding="utf-8"))
        channel = resolve_channel(project_data, project_path.parent, args.channel)
        token_env, default_token_path = channel_token_config(channel)
        token_path = Path(args.token) if args.token else default_token_path

        record_path = project_path.parent / "upload.json"
        prev_record: dict[str, Any] | None = None
        if record_path.exists():
            prev_record = json.loads(record_path.read_text(encoding="utf-8"))
            prev_channel = str(prev_record.get("channel") or "roblox").strip().lower()
            if prev_channel == channel and not args.force:
                print(json.dumps({"ok": True, "skipped": "already_uploaded", **prev_record}, ensure_ascii=False))
                return 0

        publish_at = validate_publish_at(args.publish_at)
        body = build_metadata(project_data, args.privacy, publish_at)

        if args.dry_run:
            print(
                json.dumps(
                    {"ok": True, "dry_run": True, "channel": channel, "token_env": token_env, "body": body},
                    ensure_ascii=False,
                    indent=2,
                )
            )
            return 0

        if not args.video:
            raise ValueError("Informe --video com o caminho do .mp4.")
        video_path = Path(args.video).resolve()
        if not video_path.exists():
            raise FileNotFoundError(f"Vídeo não encontrado: {video_path}")
        check_video(video_path)

        creds = get_credentials(Path(args.client_secret), token_path, interactive, token_env=token_env)
        response = upload_video(video_path, body, creds)

        video_id = response["id"]
        final_privacy = response.get("status", {}).get("privacyStatus")
        returned_publish_at = response.get("status", {}).get("publishAt")
        record: dict[str, Any] = {
            "channel": channel,
            "video_id": video_id,
            "url": f"https://youtube.com/shorts/{video_id}" if (project_data.get("aspect") or "9:16") == "9:16" else f"https://youtube.com/watch?v={video_id}",
            "requested_privacy": body["status"]["privacyStatus"],
            "returned_privacy": final_privacy,
            "publish_at": publish_at,
            "returned_publish_at": returned_publish_at,
            "uploaded_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "title": body["snippet"]["title"],
        }
        if prev_record is not None:
            prev_channel = str(prev_record.get("channel") or "roblox").strip().lower()
            if prev_channel != channel:
                legacy_history = list(prev_record.get("legacy_uploads") or [])
                prev_snapshot = {k: v for k, v in prev_record.items() if k != "legacy_uploads"}
                prev_snapshot.setdefault("channel", prev_channel)
                legacy_history.append(prev_snapshot)
                record["legacy_uploads"] = legacy_history
        record_path.write_text(json.dumps(record, ensure_ascii=False, indent=2), encoding="utf-8")
        if publish_at and not returned_publish_at:
            print(
                f"[aviso] YouTube não confirmou status.publishAt na resposta (solicitado={publish_at}); "
                "verifique o agendamento no YouTube Studio.",
                file=sys.stderr,
            )
        if args.privacy != "private" and final_privacy == "private" and not publish_at:
            print("[aviso] YouTube devolveu o vídeo como PRIVADO. Projeto de API não auditado pode travar uploads em privado.",
                  file=sys.stderr)
        print(json.dumps({"ok": True, **record}, ensure_ascii=False))
        return 0

    except Exception as exc:
        print(json.dumps({"ok": False, "error": str(exc)}, ensure_ascii=False))
        print(f"[erro] {exc}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
