#!/usr/bin/env python3
"""
Renderizador 100% local e gratuito (zero créditos OpenArt) para YouTube Shorts (9:16, 1080x1920).
Gera narração neural PT-BR (edge-tts), legendas virais (.ass) e vídeo vertical com efeito Ken Burns via FFmpeg.
"""

from __future__ import annotations

import argparse
import asyncio
import json
import math
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import Any


REQUIRED_TOP_KEYS = ("title", "voice", "scenes")
VALID_MOTIONS = {"zoom_in", "zoom_out", "pan_left", "pan_right", "static"}


def validate_project(data: dict[str, Any]) -> list[str]:
    errors: list[str] = []
    for key in REQUIRED_TOP_KEYS:
        if key not in data:
            errors.append(f"Campo obrigatório ausente: '{key}'")

    scenes = data.get("scenes")
    if not isinstance(scenes, list) or len(scenes) == 0:
        errors.append("'scenes' deve ser uma lista não vazia.")
    else:
        for idx, scene in enumerate(scenes, start=1):
            if not isinstance(scene, dict):
                errors.append(f"Cena {idx} deve ser um objeto JSON.")
                continue
            narration = str(scene.get("narration", "")).strip()
            if not narration:
                errors.append(f"Cena {idx} precisa de 'narration' não vazio.")
            motion = scene.get("motion", "zoom_in")
            if motion not in VALID_MOTIONS:
                errors.append(f"Cena {idx} tem motion inválido '{motion}'. Use: {sorted(VALID_MOTIONS)}")
            duration = scene.get("duration_sec")
            if duration is not None and (not isinstance(duration, (int, float)) or duration <= 0):
                errors.append(f"Cena {idx} tem duration_sec inválido: {duration}")

    return errors


def format_ass_time(seconds: float) -> str:
    cs_total = max(0, int(round(seconds * 100)))
    cs = cs_total % 100
    s_total = cs_total // 100
    s = s_total % 60
    m_total = s_total // 60
    m = m_total % 60
    h = m_total // 60
    return f"{h}:{m:02d}:{s:02d}.{cs:02d}"


def escape_ass_text(text: str) -> str:
    return text.replace("\\", r"\\").replace("{", r"\{").replace("}", r"\}").replace("\n", r"\N")


def split_caption_chunks(text: str, max_words: int = 4) -> list[str]:
    words = text.strip().split()
    if not words:
        return []
    return [" ".join(words[i : i + max_words]) for i in range(0, len(words), max_words)]


def wrap_subtitle_lines(text: str, max_chars: int = 16) -> str:
    words = text.strip().split()
    if not words:
        return ""
    lines: list[str] = []
    current = ""
    for w in words:
        candidate = f"{current} {w}".strip() if current else w
        if current and len(candidate) > max_chars:
            lines.append(current)
            current = w
        else:
            current = candidate
    if current:
        lines.append(current)
    return "\n".join(lines)


def build_ass_subtitles(
    word_timings: list[tuple[float, float, str]],
    out_path: Path,
    words_per_block: int = 3,
) -> None:
    header = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Viral,Arial,74,&H0000FFFF,&H00FFFFFF,&H00000000,&H96000000,-1,0,0,0,100,100,0,0,1,7,2,2,90,90,430,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    lines = [header]
    i = 0
    while i < len(word_timings):
        group = word_timings[i : i + words_per_block]
        i += words_per_block
        if not group:
            continue
        c_start = group[0][0]
        c_end = max(c_start + 0.12, group[-1][1])
        chunk = wrap_subtitle_lines(" ".join(w[2] for w in group).upper(), max_chars=16)
        if not chunk:
            continue
        lines.append(
            f"Dialogue: 0,{format_ass_time(c_start)},{format_ass_time(c_end)},Viral,,0,0,0,,{escape_ass_text(chunk)}\n"
        )
    out_path.write_text("".join(lines), encoding="utf-8")


def fallback_word_timings(text: str, duration: float) -> list[tuple[float, float, str]]:
    words = text.strip().split()
    if not words:
        return []
    weights = [max(2, len(w)) for w in words]
    total_w = sum(weights)
    cursor = 0.0
    out: list[tuple[float, float, str]] = []
    for word, weight in zip(words, weights):
        span = duration * (weight / total_w)
        out.append((cursor, cursor + span, word))
        cursor += span
    return out


def run_cmd(cmd: list[str]) -> None:
    proc = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    if proc.returncode != 0:
        raise RuntimeError(f"Comando falhou ({proc.returncode}): {' '.join(cmd)}\n{proc.stderr[-1000:]}")


def probe_duration(media_path: Path) -> float:
    proc = subprocess.run(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(media_path),
        ],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
    )
    if proc.returncode != 0:
        raise RuntimeError(f"ffprobe falhou para {media_path}: {proc.stderr}")
    return float(proc.stdout.strip())


async def synthesize_edge_tts(
    text: str,
    voice: str,
    out_mp3: Path,
    rate: str = "+0%",
    pitch: str = "+0Hz",
) -> list[tuple[float, float, str]]:
    import edge_tts  # type: ignore

    communicate = edge_tts.Communicate(text=text, voice=voice, rate=rate, pitch=pitch)
    timings: list[tuple[float, float, str]] = []
    with out_mp3.open("wb") as f:
        async for chunk in communicate.stream():
            ctype = chunk.get("type")
            if ctype == "audio":
                f.write(chunk["data"])
            elif ctype == "WordBoundary":
                start = chunk["offset"] / 10_000_000.0
                end = (chunk["offset"] + chunk["duration"]) / 10_000_000.0
                word = str(chunk.get("text", "")).strip()
                if word:
                    timings.append((start, end, word))
    return timings


def synthesize_audio(
    text: str,
    voice: str,
    out_audio: Path,
    engine: str,
    rate: str,
    pitch: str,
    fallback_sec: float,
) -> tuple[float, list[tuple[float, float, str]]]:
    if engine == "edge":
        try:
            mp3_tmp = out_audio.with_suffix(".mp3")
            timings = asyncio.run(synthesize_edge_tts(text, voice, mp3_tmp, rate=rate, pitch=pitch))
            run_cmd(["ffmpeg", "-y", "-i", str(mp3_tmp), "-c:a", "aac", "-b:a", "192k", str(out_audio)])
            dur = probe_duration(out_audio)
            if not timings:
                timings = fallback_word_timings(text, dur)
            return dur, timings
        except Exception as exc:
            print(f"[aviso] edge-tts indisponível ({exc}); tentando fallback offline...", file=sys.stderr)

    # Fallback offline: espeak-ng se instalado, senão silêncio cronometrado para preview visual
    if shutil.which("espeak-ng"):
        wav_tmp = out_audio.with_suffix(".wav")
        run_cmd(["espeak-ng", "-v", "pt-br", "-w", str(wav_tmp), text])
        run_cmd(["ffmpeg", "-y", "-i", str(wav_tmp), "-c:a", "aac", "-b:a", "128k", str(out_audio)])
        dur = probe_duration(out_audio)
        return dur, fallback_word_timings(text, dur)

    dur = max(2.0, fallback_sec)
    run_cmd(
        [
            "ffmpeg",
            "-y",
            "-f",
            "lavfi",
            "-i",
            "anullsrc=r=44100:cl=stereo",
            "-t",
            f"{dur:.2f}",
            "-c:a",
            "aac",
            "-b:a",
            "128k",
            str(out_audio),
        ]
    )
    return dur, fallback_word_timings(text, dur)


def render_scene_clip(
    image_path: Path | None,
    video_path: Path | None,
    duration: float,
    motion: str,
    bg_color: str,
    out_mp4: Path,
    fps: int = 30,
) -> None:
    frames = max(1, int(math.ceil(duration * fps)))
    if video_path and video_path.exists():
        vf = f"scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps={fps},format=yuv420p"
        run_cmd(
            [
                "ffmpeg",
                "-y",
                "-stream_loop",
                "-1",
                "-i",
                str(video_path),
                "-t",
                f"{duration:.3f}",
                "-an",
                "-vf",
                vf,
                "-c:v",
                "libx264",
                "-preset",
                "veryfast",
                "-pix_fmt",
                "yuv420p",
                str(out_mp4),
            ]
        )
    elif image_path and image_path.exists():
        if motion == "zoom_out":
            zp = f"zoompan=z='max(1.0,1.18-0.18*on/{frames})':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={frames}:s=1080x1920:fps={fps}"
        elif motion == "pan_left":
            zp = f"zoompan=z='1.12':x='(iw-iw/zoom)*(1-on/{frames})':y='ih/2-(ih/zoom/2)':d={frames}:s=1080x1920:fps={fps}"
        elif motion == "pan_right":
            zp = f"zoompan=z='1.12':x='(iw-iw/zoom)*(on/{frames})':y='ih/2-(ih/zoom/2)':d={frames}:s=1080x1920:fps={fps}"
        elif motion == "static":
            zp = f"zoompan=z='1.0':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={frames}:s=1080x1920:fps={fps}"
        else:  # zoom_in
            zp = f"zoompan=z='min(1.18,1.0+0.18*on/{frames})':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={frames}:s=1080x1920:fps={fps}"

        vf = f"scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,{zp},format=yuv420p"
        run_cmd(
            [
                "ffmpeg",
                "-y",
                "-loop",
                "1",
                "-i",
                str(image_path),
                "-t",
                f"{duration:.3f}",
                "-vf",
                vf,
                "-c:v",
                "libx264",
                "-preset",
                "veryfast",
                "-pix_fmt",
                "yuv420p",
                str(out_mp4),
            ]
        )
    else:
        run_cmd(
            [
                "ffmpeg",
                "-y",
                "-f",
                "lavfi",
                "-i",
                f"color=c={bg_color}:s=1080x1920:r={fps}:d={duration:.3f}",
                "-c:v",
                "libx264",
                "-preset",
                "veryfast",
                "-pix_fmt",
                "yuv420p",
                str(out_mp4),
            ]
        )


def render_project(project_path: Path, output_path: Path, tts_engine: str) -> None:
    data = json.loads(project_path.read_text(encoding="utf-8"))
    errors = validate_project(data)
    if errors:
        raise ValueError("Projeto inválido:\n- " + "\n- ".join(errors))

    if not shutil.which("ffmpeg") or not shutil.which("ffprobe"):
        raise RuntimeError("FFmpeg/ffprobe não encontrados no PATH. Windows: winget install --id Gyan.FFmpeg -e | Linux: sudo apt-get install -y ffmpeg")

    voice = data.get("voice", "pt-BR-AntonioNeural")
    rate = data.get("voice_rate", "+0%")
    pitch = data.get("voice_pitch", "+0Hz")
    project_dir = project_path.parent
    palette = ["#0F172A", "#1E1B4B", "#172554", "#1F2937", "#31102F", "#111827"]

    output_path.parent.mkdir(parents=True, exist_ok=True)

    with tempfile.TemporaryDirectory(prefix="viral_shorts_") as tmp:
        tmp_dir = Path(tmp)
        video_clips: list[Path] = []
        audio_clips: list[Path] = []
        all_word_timings: list[tuple[float, float, str]] = []
        cursor = 0.0

        for idx, scene in enumerate(data["scenes"], start=1):
            narration = scene["narration"].strip()
            motion = scene.get("motion", "zoom_in")
            est_sec = float(scene.get("duration_sec") or max(2.5, len(narration.split()) / 2.6))

            audio_path = tmp_dir / f"scene_{idx:02d}.m4a"
            dur, word_timings = synthesize_audio(narration, voice, audio_path, tts_engine, rate, pitch, est_sec)

            img_rel = scene.get("image")
            vid_rel = scene.get("video")
            img_path = (project_dir / img_rel).resolve() if img_rel else None
            vid_path = (project_dir / vid_rel).resolve() if vid_rel else None
            clip_path = tmp_dir / f"scene_{idx:02d}.mp4"
            bg = scene.get("bg_color", palette[(idx - 1) % len(palette)])
            render_scene_clip(img_path, vid_path, dur, motion, bg, clip_path)

            video_clips.append(clip_path)
            audio_clips.append(audio_path)
            for w_start, w_end, word in word_timings:
                all_word_timings.append((cursor + w_start, cursor + w_end, word))
            cursor += dur

        if cursor > 60.0:
            print(f"[aviso] Duração total {cursor:.1f}s ultrapassa 60s (limite clássico de Shorts).", file=sys.stderr)

        v_list = tmp_dir / "v_concat.txt"
        a_list = tmp_dir / "a_concat.txt"
        v_list.write_text("".join(f"file '{p}'\n" for p in video_clips), encoding="utf-8")
        a_list.write_text("".join(f"file '{p}'\n" for p in audio_clips), encoding="utf-8")

        merged_v = tmp_dir / "merged_v.mp4"
        merged_a = tmp_dir / "merged_a.m4a"
        run_cmd(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(v_list), "-c", "copy", str(merged_v)])
        run_cmd(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(a_list), "-c:a", "aac", "-b:a", "192k", str(merged_a)])

        ass_path = tmp_dir / "subtitles.ass"
        build_ass_subtitles(all_word_timings, ass_path, words_per_block=3)

        bgm_rel = data.get("bgm")
        bgm_path = (project_dir / bgm_rel).resolve() if bgm_rel else None
        ass_escaped = ass_path.as_posix().replace(":", r"\:")

        if bgm_path and bgm_path.exists():
            run_cmd(
                [
                    "ffmpeg",
                    "-y",
                    "-i",
                    str(merged_v),
                    "-i",
                    str(merged_a),
                    "-stream_loop",
                    "-1",
                    "-i",
                    str(bgm_path),
                    "-filter_complex",
                    f"[0:v]ass='{ass_escaped}'[v];[2:a]volume=0.14[bg];[1:a][bg]amix=inputs=2:duration=first:dropout_transition=2[a]",
                    "-map",
                    "[v]",
                    "-map",
                    "[a]",
                    "-c:v",
                    "libx264",
                    "-preset",
                    "medium",
                    "-crf",
                    "20",
                    "-c:a",
                    "aac",
                    "-b:a",
                    "192k",
                    "-shortest",
                    "-movflags",
                    "+faststart",
                    str(output_path),
                ]
            )
        else:
            run_cmd(
                [
                    "ffmpeg",
                    "-y",
                    "-i",
                    str(merged_v),
                    "-i",
                    str(merged_a),
                    "-vf",
                    f"ass='{ass_escaped}'",
                    "-map",
                    "0:v:0",
                    "-map",
                    "1:a:0",
                    "-c:v",
                    "libx264",
                    "-preset",
                    "medium",
                    "-crf",
                    "20",
                    "-c:a",
                    "aac",
                    "-b:a",
                    "192k",
                    "-shortest",
                    "-movflags",
                    "+faststart",
                    str(output_path),
                ]
            )

    print(f"[ok] Short renderizado em: {output_path} ({cursor:.1f}s, 1080x1920, zero créditos OpenArt)")


def main() -> int:
    parser = argparse.ArgumentParser(description="Renderizador local de YouTube Shorts (sem créditos OpenArt).")
    parser.add_argument("--project", required=True, help="Caminho para o arquivo project.json")
    parser.add_argument("--output", default="output/short.mp4", help="Caminho do vídeo .mp4 de saída")
    parser.add_argument("--tts-engine", choices=["edge", "offline"], default="edge", help="Motor de narração (edge ou offline)")
    parser.add_argument("--validate-only", action="store_true", help="Valida apenas o JSON sem renderizar vídeo")
    args = parser.parse_args()

    project_path = Path(args.project).resolve()
    if not project_path.exists():
        print(f"[erro] Arquivo não encontrado: {project_path}", file=sys.stderr)
        return 1

    data = json.loads(project_path.read_text(encoding="utf-8"))
    errors = validate_project(data)
    if errors:
        print("[erro] Falha na validação do projeto:", file=sys.stderr)
        for err in errors:
            print(f"  - {err}", file=sys.stderr)
        return 1

    if args.validate_only:
        print(f"[ok] Manifesto válido: '{data['title']}' ({len(data['scenes'])} cenas, voz={data['voice']})")
        return 0

    render_project(project_path, Path(args.output).resolve(), args.tts_engine)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
