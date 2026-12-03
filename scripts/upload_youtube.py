#!/usr/bin/env python3
"""
Uploader automático para YouTube Shorts via YouTube Data API v3 (OAuth 2.0 gratuito).
Suporta --dry-run, privacidade (private/unlisted/public) e agendamento (--publish-at).
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any

SCOPES = ["https://www.googleapis.com/auth/youtube.upload"]


def build_metadata(project_data: dict[str, Any], privacy: str, publish_at: str | None) -> dict[str, Any]:
    yt = project_data.get("youtube", {})
    title = str(yt.get("title") or project_data.get("title") or "Short Viral").strip()
    if "#shorts" not in title.lower():
        if len(title) + 8 <= 100:
            title = f"{title} #Shorts"
    if len(title) > 100:
        title = title[:97].rstrip() + "..."

    description = str(yt.get("description") or "").strip()
    if "#shorts" not in description.lower():
        description = (description + "\n\n#Shorts").strip()

    tags = yt.get("tags") or ["shorts", "curiosidades", "viral"]
    category_id = str(yt.get("category_id") or "22")
    made_for_kids = bool(yt.get("made_for_kids", False))

    status: dict[str, Any] = {
        "privacyStatus": "private" if publish_at else privacy,
        "selfDeclaredMadeForKids": made_for_kids,
    }
    if publish_at:
        status["publishAt"] = publish_at

    return {
        "snippet": {
            "title": title,
            "description": description,
            "tags": tags,
            "categoryId": category_id,
            "defaultLanguage": yt.get("language", "pt-BR"),
        },
        "status": status,
    }


def upload_video(
    video_path: Path,
    body: dict[str, Any],
    client_secret: Path,
    token_path: Path,
) -> str:
    from google.auth.transport.requests import Request  # type: ignore
    from google.oauth2.credentials import Credentials  # type: ignore
    from google_auth_oauthlib.flow import InstalledAppFlow  # type: ignore
    from googleapiclient.discovery import build  # type: ignore
    from googleapiclient.http import MediaFileUpload  # type: ignore

    creds = None
    if token_path.exists():
        creds = Credentials.from_authorized_user_file(str(token_path), SCOPES)

    if not creds or not creds.valid:
        if creds and creds.expired and creds.refresh_token:
            creds.refresh(Request())
        else:
            if not client_secret.exists():
                raise FileNotFoundError(
                    f"Credencial OAuth não encontrada em {client_secret}. "
                    "Baixe o JSON do Google Cloud Console (YouTube Data API v3) e salve nesse caminho."
                )
            flow = InstalledAppFlow.from_client_secrets_file(str(client_secret), SCOPES)
            creds = flow.run_local_server(port=0)
        token_path.parent.mkdir(parents=True, exist_ok=True)
        token_path.write_text(creds.to_json(), encoding="utf-8")

    youtube = build("youtube", "v3", credentials=creds)
    media = MediaFileUpload(str(video_path), chunksize=-1, resumable=True, mimetype="video/mp4")
    request = youtube.videos().insert(part="snippet,status", body=body, media_body=media)

    response = None
    while response is None:
        status, response = request.next_chunk()
        if status:
            print(f"[upload] {int(status.progress() * 100)}%")

    video_id = response["id"]
    return f"https://youtube.com/shorts/{video_id}"


def main() -> int:
    parser = argparse.ArgumentParser(description="Upload automático de YouTube Shorts via YouTube Data API v3.")
    parser.add_argument("--video", required=False, help="Caminho do arquivo .mp4 renderizado")
    parser.add_argument("--project", required=False, help="Caminho do project.json com metadados")
    parser.add_argument("--privacy", choices=["private", "unlisted", "public"], default="private")
    parser.add_argument("--publish-at", default=None, help="Data/hora ISO-8601 UTC para agendamento (ex: 2026-12-05T21:00:00Z)")
    parser.add_argument("--client-secret", default="credentials/client_secret.json")
    parser.add_argument("--token", default="credentials/youtube_token.json")
    parser.add_argument("--auth-only", action="store_true", help="Apenas autentica no Google e gera credentials/youtube_token.json")
    parser.add_argument("--dry-run", action="store_true", help="Valida e imprime payload sem enviar ao YouTube")
    args = parser.parse_args()

    if args.auth_only:
        from google.auth.transport.requests import Request  # type: ignore
        from google.oauth2.credentials import Credentials  # type: ignore
        from google_auth_oauthlib.flow import InstalledAppFlow  # type: ignore

        client_secret = Path(args.client_secret)
        token_path = Path(args.token)
        if not client_secret.exists():
            print(f"[erro] Credencial não encontrada em {client_secret}", file=sys.stderr)
            return 1
        creds = Credentials.from_authorized_user_file(str(token_path), SCOPES) if token_path.exists() else None
        if not creds or not creds.valid:
            if creds and creds.expired and creds.refresh_token:
                creds.refresh(Request())
            else:
                flow = InstalledAppFlow.from_client_secrets_file(str(client_secret), SCOPES)
                creds = flow.run_local_server(port=0)
            token_path.parent.mkdir(parents=True, exist_ok=True)
            token_path.write_text(creds.to_json(), encoding="utf-8")
        print(f"[ok] Token OAuth salvo em: {token_path}")
        return 0

    if not args.project:
        print("[erro] Informe --project (ou use --auth-only para apenas gerar o token).", file=sys.stderr)
        return 1

    project_path = Path(args.project).resolve()
    if not project_path.exists():
        print(f"[erro] project.json não encontrado: {project_path}", file=sys.stderr)
        return 1

    project_data = json.loads(project_path.read_text(encoding="utf-8"))
    body = build_metadata(project_data, args.privacy, args.publish_at)

    if args.dry_run:
        print("[dry-run] Payload pronto para YouTube Data API v3:")
        print(json.dumps(body, ensure_ascii=False, indent=2))
        return 0

    if not args.video:
        print("[erro] Informe --video com o caminho do .mp4.", file=sys.stderr)
        return 1

    video_path = Path(args.video).resolve()
    if not video_path.exists():
        print(f"[erro] Vídeo não encontrado: {video_path}", file=sys.stderr)
        return 1

    url = upload_video(video_path, body, Path(args.client_secret), Path(args.token))
    print(f"[ok] Short enviado com sucesso: {url}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
