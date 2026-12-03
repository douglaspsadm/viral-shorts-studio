#!/usr/bin/env python3
"""
Analisador gratuito de vídeos virais (URL do YouTube Shorts ou arquivo .mp4 local).
- Para URLs do YouTube: extrai metadados e transcrição/legendas (via yt-dlp quando disponível ou oEmbed) e calcula ritmo narrativo.
- Para arquivos .mp4 locais: extrai duração, resolução, FPS via ffprobe e extrai keyframes a cada N segundos via ffmpeg.
"""

from __future__ import annotations

import argparse
import json
import re
import shutil
import subprocess
import sys
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any


def extract_youtube_id(url: str) -> str | None:
    patterns = [
        r"youtube\.com/shorts/([a-zA-Z0-9_-]{11})",
        r"youtube\.com/watch\?v=([a-zA-Z0-9_-]{11})",
        r"youtu\.be/([a-zA-Z0-9_-]{11})",
    ]
    for pat in patterns:
        m = re.search(pat, url)
        if m:
            return m.group(1)
    return None


def analyze_transcript_pacing(transcript: str, duration_sec: float | None = None) -> dict[str, Any]:
    clean = re.sub(r"\s+", " ", transcript).strip()
    words = clean.split() if clean else []
    sentences = [s.strip() for s in re.split(r"[.!?]+", clean) if s.strip()]
    word_count = len(words)
    wps = round(word_count / duration_sec, 2) if (duration_sec and duration_sec > 0 and word_count) else None
    return {
        "word_count": word_count,
        "sentence_count": len(sentences),
        "words_per_second": wps,
        "estimated_scenes": max(4, min(14, round(word_count / 14))) if word_count else 0,
        "opening_hook_preview": " ".join(words[:18]),
    }


def _vtt_to_text(vtt: str) -> str:
    lines: list[str] = []
    for line in vtt.splitlines():
        line = line.strip()
        if not line or line.startswith(("WEBVTT", "Kind:", "Language:", "NOTE")) or "-->" in line or line.isdigit():
            continue
        line = re.sub(r"<[^>]+>", "", line)  # remove tags de tempo por palavra
        if not lines or lines[-1] != line:  # auto-legendas repetem a linha anterior
            lines.append(line)
    return " ".join(lines)


def fetch_subtitles(url: str) -> str:
    """Baixa legenda (manual ou automática) PT/EN via yt-dlp e devolve texto puro."""
    import tempfile

    with tempfile.TemporaryDirectory() as tmp:
        proc = subprocess.run(
            ["yt-dlp", "--skip-download", "--write-subs", "--write-auto-subs",
             "--sub-langs", "pt.*,pt,en.*,en", "--sub-format", "vtt",
             "--no-warnings", "-o", str(Path(tmp) / "sub"), url],
            stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, timeout=120,
        )
        if proc.returncode != 0:
            return ""
        subs = sorted(Path(tmp).glob("sub*.vtt"), key=lambda p: (not p.name.split(".")[-2].startswith("pt"), p.name))
        if not subs:
            return ""
        return _vtt_to_text(subs[0].read_text(encoding="utf-8", errors="ignore"))


def analyze_youtube_url(url: str) -> dict[str, Any]:
    vid = extract_youtube_id(url)
    report: dict[str, Any] = {
        "source_type": "youtube_url",
        "url": url,
        "video_id": vid,
        "title": "",
        "channel": "",
        "duration_sec": None,
        "transcript": "",
    }

    if shutil.which("yt-dlp"):
        proc = subprocess.run(
            ["yt-dlp", "--dump-single-json", "--skip-download", "--no-warnings", url],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            timeout=120,
        )
        if proc.returncode == 0 and proc.stdout.strip():
            info = json.loads(proc.stdout)
            report["title"] = info.get("title", "")
            report["channel"] = info.get("uploader") or info.get("channel") or ""
            report["duration_sec"] = info.get("duration")
            report["views"] = info.get("view_count")
            report["likes"] = info.get("like_count")
            report["description"] = info.get("description", "")
    else:
        # Fallback leve via oEmbed público do YouTube
        oembed = f"https://www.youtube.com/oembed?url={urllib.parse.quote(url, safe='')}&format=json"
        try:
            with urllib.request.urlopen(oembed, timeout=10) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                report["title"] = data.get("title", "")
                report["channel"] = data.get("author_name", "")
        except Exception as exc:
            report["warning"] = f"Não foi possível consultar oEmbed ({exc}). Instale yt-dlp para extração completa."

    if shutil.which("yt-dlp"):
        report["transcript"] = fetch_subtitles(url)
        if not report["transcript"]:
            report["warning"] = "Vídeo sem legenda/auto-legenda disponível; ritmo calculado sem transcrição."

    report["pacing"] = analyze_transcript_pacing(report.get("transcript", ""), report.get("duration_sec"))
    return report


def analyze_local_video(video_path: Path, frames_dir: Path | None, every_sec: int) -> dict[str, Any]:
    if not video_path.exists():
        raise FileNotFoundError(f"Vídeo não encontrado: {video_path}")
    if not shutil.which("ffprobe"):
        raise RuntimeError("ffprobe não encontrado no PATH. Instale FFmpeg.")

    proc = subprocess.run(
        [
            "ffprobe",
            "-v",
            "error",
            "-print_format",
            "json",
            "-show_format",
            "-show_streams",
            str(video_path),
        ],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
    )
    if proc.returncode != 0:
        raise RuntimeError(f"ffprobe falhou: {proc.stderr}")

    meta = json.loads(proc.stdout)
    v_stream = next((s for s in meta.get("streams", []) if s.get("codec_type") == "video"), {})
    duration = float(meta.get("format", {}).get("duration") or 0)
    width = int(v_stream.get("width") or 0)
    height = int(v_stream.get("height") or 0)

    extracted_frames: list[str] = []
    if frames_dir and shutil.which("ffmpeg"):
        frames_dir.mkdir(parents=True, exist_ok=True)
        out_pattern = str(frames_dir / "frame_%03d.jpg")
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-i",
                str(video_path),
                "-vf",
                f"fps=1/{max(1, every_sec)}",
                "-q:v",
                "3",
                out_pattern,
            ],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            check=False,
        )
        extracted_frames = sorted(str(p) for p in frames_dir.glob("frame_*.jpg"))

    return {
        "source_type": "local_video",
        "path": str(video_path),
        "duration_sec": round(duration, 2),
        "width": width,
        "height": height,
        "aspect_ratio": "9:16" if height > width else "16:9",
        "extracted_frames": extracted_frames,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Analisador gratuito de vídeos virais (YouTube URL ou .mp4 local).")
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--url", help="URL de um YouTube Short ou vídeo")
    group.add_argument("--video", help="Caminho de um arquivo de vídeo local (.mp4)")
    group.add_argument("--transcript-file", help="Analisa o ritmo de uma transcrição em arquivo .txt")
    parser.add_argument("--duration", type=float, default=None, help="Duração em segundos (para --transcript-file)")
    parser.add_argument("--extract-frames", default=None, help="Pasta para salvar keyframes do vídeo local")
    parser.add_argument("--every-sec", type=int, default=3, help="Intervalo em segundos entre keyframes (padrão: 3)")
    args = parser.parse_args()

    if args.url:
        report = analyze_youtube_url(args.url)
    elif args.video:
        frames_dir = Path(args.extract_frames) if args.extract_frames else None
        report = analyze_local_video(Path(args.video).resolve(), frames_dir, args.every_sec)
    else:
        txt = Path(args.transcript_file).read_text(encoding="utf-8")
        report = {
            "source_type": "transcript",
            "pacing": analyze_transcript_pacing(txt, args.duration),
        }

    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())


