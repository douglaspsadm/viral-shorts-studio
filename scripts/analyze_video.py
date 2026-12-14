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
import tempfile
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


def extract_keyframes_from_file(video_path: Path, frames_dir: Path, every_sec: int) -> list[str]:
    if not shutil.which("ffmpeg"):
        return []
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
    return sorted(str(p) for p in frames_dir.glob("frame_*.jpg"))


def sample_palette_from_frames(frame_paths: list[str], max_colors: int = 5) -> list[str]:
    """Amostra paleta dominante (hex) a partir dos keyframes extraídos quando Pillow está instalado."""
    if not frame_paths:
        return []
    try:
        from PIL import Image  # type: ignore

        counts: dict[tuple[int, int, int], int] = {}
        for fp in frame_paths[:8]:
            with Image.open(fp) as im:
                small = im.convert("RGB").resize((48, 48))
                for r, g, b in small.getdata():
                    bucket = ((r // 32) * 32, (g // 32) * 32, (b // 32) * 32)
                    counts[bucket] = counts.get(bucket, 0) + 1
        top = sorted(counts.items(), key=lambda kv: kv[1], reverse=True)[:max_colors]
        return [f"#{r:02X}{g:02X}{b:02X}" for (r, g, b), _ in top]
    except Exception:
        return []


def analyze_youtube_url(url: str, frames_dir: Path | None = None, every_sec: int = 3) -> dict[str, Any]:
    vid = extract_youtube_id(url)
    report: dict[str, Any] = {
        "source_type": "youtube_url",
        "url": url,
        "video_id": vid,
        "title": "",
        "channel": "",
        "duration_sec": None,
        "transcript": "",
        "extracted_frames": [],
        "palette": [],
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

        if frames_dir and shutil.which("ffmpeg"):
            with tempfile.TemporaryDirectory(prefix="analyze_dl_") as tmp:
                dl_target = Path(tmp) / "ref.mp4"
                dl_proc = subprocess.run(
                    [
                        "yt-dlp",
                        "-f",
                        "mp4/best[height<=720]/best",
                        "--no-warnings",
                        "-o",
                        str(dl_target),
                        url,
                    ],
                    stdout=subprocess.PIPE,
                    stderr=subprocess.PIPE,
                    text=True,
                    timeout=180,
                )
                if dl_proc.returncode == 0 and dl_target.exists():
                    frames = extract_keyframes_from_file(dl_target, frames_dir, every_sec)
                    report["extracted_frames"] = frames
                    report["palette"] = sample_palette_from_frames(frames)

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
        extracted_frames = extract_keyframes_from_file(video_path, frames_dir, every_sec)

    return {
        "source_type": "local_video",
        "path": str(video_path),
        "duration_sec": round(duration, 2),
        "width": width,
        "height": height,
        "aspect_ratio": "9:16" if height > width else "16:9",
        "extracted_frames": extracted_frames,
        "palette": sample_palette_from_frames(extracted_frames),
    }


def write_reference_spec(report: dict[str, Any], spec_target: Path) -> tuple[Path, Path]:
    """Salva uma especificação visual e de ritmo (spec.md + spec.json) pronta para guiar roteiros e multiplicação 1->3 ângulos."""
    if spec_target.suffix.lower() == ".md":
        md_path = spec_target
        json_path = spec_target.with_suffix(".json")
    else:
        spec_target.mkdir(parents=True, exist_ok=True)
        md_path = spec_target / "spec.md"
        json_path = spec_target / "spec.json"

    md_path.parent.mkdir(parents=True, exist_ok=True)
    pacing = report.get("pacing") or {}
    palette = report.get("palette") or []
    frames = report.get("extracted_frames") or []
    duration = report.get("duration_sec")
    est_scenes = pacing.get("estimated_scenes") or 6
    avg_cut = round(duration / max(1, est_scenes), 2) if isinstance(duration, (int, float)) and duration > 0 else 6.5

    spec_lines = [
        f"# Reference Spec — {report.get('title') or report.get('path') or report.get('source_type')}",
        "",
        "## 1. Métricas de Ritmo e Estrutura",
        f"- **Origem:** {report.get('url') or report.get('path') or report.get('source_type')}",
        f"- **Duração:** {duration if duration is not None else 'n/d'} s",
        f"- **Proporção:** {report.get('aspect_ratio') or '9:16'}",
        f"- **Palavras / Ritmo:** {pacing.get('word_count', 0)} palavras ({pacing.get('words_per_second') or 'n/d'} pal/s)",
        f"- **Cenas sugeridas / Cadência média:** {est_scenes} cenas (~{avg_cut}s por cena)",
        f"- **Abertura detectada (0–3s):** {pacing.get('opening_hook_preview') or 'Analisar frame 01'}",
        "",
        "## 2. Direção Visual & Motion Graphics",
        f"- **Paleta dominante amostrada:** {', '.join(palette) if palette else 'Sem keyframes (rodar com --extract-frames)'}",
        "- **Legendas recomendadas:** `caption_style: \"word_highlight\"` (destaque palavra a palavra com `WordBoundary`)",
        "- **Transição recomendada:** `transition: \"smoothleft\"` ou `\"fade\"` (`transition_duration: 0.22`)",
        f"- **Keyframes extraídos ({len(frames)}):**",
    ]
    for f in frames[:12]:
        spec_lines.append(f"  - `{f}`")
    spec_lines += [
        "",
        "## 3. Multiplicação em Lote (1 Referência → 3 Ângulos Originais)",
        "1. **Ângulo 1 (Consequência primeiro):** Comece pela virada visual nos primeiros 2 segundos e explique o porquê.",
        "2. **Ângulo 2 (Regra impossível / Contradição):** Abra com a regra absurda ou fato que parece mentira.",
        "3. **Ângulo 3 (Ponto de vista invertido / Escolha do espectador):** Coloque o espectador diante da decisão central.",
        "",
    ]

    md_path.write_text("\n".join(spec_lines), encoding="utf-8")
    json_path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    return md_path, json_path


def main() -> int:
    parser = argparse.ArgumentParser(description="Analisador gratuito de vídeos virais (YouTube URL ou .mp4 local).")
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--url", help="URL de um YouTube Short ou vídeo")
    group.add_argument("--video", help="Caminho de um arquivo de vídeo local (.mp4)")
    group.add_argument("--transcript-file", help="Analisa o ritmo de uma transcrição em arquivo .txt")
    parser.add_argument("--duration", type=float, default=None, help="Duração em segundos (para --transcript-file)")
    parser.add_argument("--extract-frames", default=None, help="Pasta para salvar keyframes do vídeo local ou URL")
    parser.add_argument("--every-sec", type=int, default=3, help="Intervalo em segundos entre keyframes (padrão: 3)")
    parser.add_argument("--write-spec", default=None, help="Salva spec.md e spec.json nesta pasta ou arquivo .md")
    args = parser.parse_args()

    frames_dir = Path(args.extract_frames).resolve() if args.extract_frames else None
    if args.url:
        report = analyze_youtube_url(args.url, frames_dir=frames_dir, every_sec=args.every_sec)
    elif args.video:
        report = analyze_local_video(Path(args.video).resolve(), frames_dir, args.every_sec)
    else:
        txt = Path(args.transcript_file).read_text(encoding="utf-8")
        report = {
            "source_type": "transcript",
            "duration_sec": args.duration,
            "pacing": analyze_transcript_pacing(txt, args.duration),
        }

    if args.write_spec:
        md_path, json_path = write_reference_spec(report, Path(args.write_spec).resolve())
        report["spec_md"] = str(md_path)
        report["spec_json"] = str(json_path)

    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())


