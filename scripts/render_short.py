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
REPO_ROOT = Path(__file__).resolve().parent.parent
FONTS_DIR = REPO_ROOT / "assets" / "fonts"  # opcional: coloque aqui .ttf/.otf para legenda idêntica em Windows e Linux
CMD_TIMEOUT_SEC = 900
ASPECT_SPECS: dict[str, dict[str, int]] = {
    "9:16": {"w": 1080, "h": 1920, "font_size": 74, "margin_v": 430},
    "16:9": {"w": 1920, "h": 1080, "font_size": 58, "margin_v": 90},
}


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


def resolve_asset(project_dir: Path, rel: str | None) -> Path | None:
    """Aceita caminhos com '\\' (Windows) ou '/' e resolve igual em Windows e Linux (GitHub Actions).
    Se não existir em project_dir, faz fallback para REPO_ROOT (permite compilados reaproveitarem assets de Shorts)."""
    if not rel:
        return None
    norm = str(rel).replace("\\", "/")
    local = (project_dir / norm).resolve()
    if local.exists():
        return local
    shared = (REPO_ROOT / norm).resolve()
    if shared.exists():
        return shared
    return local


def resolve_bgm(project_dir: Path, rel: str | None) -> Path | None:
    """Procura a trilha primeiro na pasta do projeto; se não existir, faz fallback para a raiz do repositório."""
    if not rel:
        return None
    norm = str(rel).replace("\\", "/")
    local = (project_dir / norm).resolve()
    if local.exists():
        return local
    shared = (REPO_ROOT / norm).resolve()
    if shared.exists():
        return shared
    return local


def check_assets(data: dict[str, Any], project_dir: Path, warnings: list[str] | None = None) -> list[str]:
    """Retorna só os problemas FATAIS. Clipe animado ausente com imagem válida vira aviso
    (o render usa Ken Burns na imagem) - é o caso normal no GitHub Actions, onde *.mp4 não é versionado."""
    missing: list[str] = []
    for idx, scene in enumerate(data.get("scenes", []), start=1):
        img = resolve_asset(project_dir, scene.get("image"))
        vid = resolve_asset(project_dir, scene.get("video"))
        img_ok = img is not None and img.exists()
        vid_ok = vid is not None and vid.exists()
        if img is None and vid is None:
            missing.append(f"Cena {idx}: sem 'image' nem 'video' (viraria fundo liso)")
        elif not img_ok and not vid_ok:
            alvo = img if img is not None else vid
            missing.append(f"Cena {idx}: nenhum asset encontrado -> {alvo}")
        elif vid is not None and not vid_ok and warnings is not None:
            warnings.append(f"Cena {idx}: clipe animado ausente ({vid.name}); usando a imagem com Ken Burns")
    bgm = resolve_bgm(project_dir, data.get("bgm"))
    if bgm is not None and not bgm.exists():
        missing.append(f"bgm não encontrado -> {bgm}")
    return missing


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
    scene_word_timings: list[list[tuple[float, float, str]]],
    out_path: Path,
    words_per_block: int = 3,
    font_name: str = "Arial",
    aspect: str = "9:16",
) -> None:
    spec = ASPECT_SPECS[aspect]
    header = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {spec["w"]}
PlayResY: {spec["h"]}
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Viral,{font_name},{spec["font_size"]},&H0000FFFF,&H00FFFFFF,&H00000000,&H96000000,-1,0,0,0,100,100,0,0,1,7,2,2,90,90,{spec["margin_v"]},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    lines = [header]
    # Agrupa sem misturar palavras de cenas diferentes (evita bloco "DIA. TODO MUNDO" na troca de cena).
    groups: list[list[tuple[float, float, str]]] = []
    for scene_words in scene_word_timings:
        for i in range(0, len(scene_words), words_per_block):
            groups.append(scene_words[i : i + words_per_block])
    for group in groups:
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


def run_cmd(cmd: list[str], cwd: Path | None = None) -> None:
    if cmd and cmd[0] == "ffmpeg":
        cmd = [cmd[0], "-hide_banner", *cmd[1:]]
    try:
        proc = subprocess.run(
            cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True,
            encoding="utf-8", errors="replace", cwd=cwd, timeout=CMD_TIMEOUT_SEC,
        )
    except subprocess.TimeoutExpired as exc:
        raise RuntimeError(f"Comando excedeu {CMD_TIMEOUT_SEC}s: {' '.join(cmd)}") from exc
    if proc.returncode != 0:
        raise RuntimeError(f"Comando falhou ({proc.returncode}): {' '.join(cmd)}\n{proc.stderr[-1500:]}")


def probe_duration(media_path: Path) -> float:
    proc = subprocess.run(
        [
            "ffprobe", "-v", "error", "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1", str(media_path),
        ],
        stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True,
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


# Áudio intermediário em WAV (PCM): sem perda e sem o atraso de "priming" do AAC,
# então a soma das durações bate exatamente com o áudio concatenado (legenda não escorrega).
PCM_ARGS = ["-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le"]


def synthesize_audio(
    text: str,
    voice: str,
    out_audio: Path,
    engine: str,
    rate: str,
    pitch: str,
    fallback_sec: float,
    strict: bool = False,
) -> tuple[float, list[tuple[float, float, str]]]:
    if engine == "edge":
        last_exc: Exception | None = None
        for attempt in range(1, 4):  # edge-tts às vezes falha por rede; tenta 3x
            try:
                mp3_tmp = out_audio.with_suffix(".mp3")
                timings = asyncio.run(synthesize_edge_tts(text, voice, mp3_tmp, rate=rate, pitch=pitch))
                run_cmd(["ffmpeg", "-y", "-i", str(mp3_tmp), *PCM_ARGS, str(out_audio)])
                dur = probe_duration(out_audio)
                if not timings:
                    timings = fallback_word_timings(text, dur)
                return dur, timings
            except Exception as exc:
                last_exc = exc
                print(f"[aviso] edge-tts tentativa {attempt}/3 falhou: {exc}", file=sys.stderr)
        if strict:
            raise RuntimeError(f"edge-tts indisponível e --strict ativo (não gera vídeo mudo): {last_exc}")
        print("[aviso] edge-tts indisponível; tentando fallback offline...", file=sys.stderr)

    if shutil.which("espeak-ng"):
        wav_tmp = out_audio.with_name(out_audio.stem + "_espeak.wav")
        run_cmd(["espeak-ng", "-v", "pt-br", "-w", str(wav_tmp), text])
        run_cmd(["ffmpeg", "-y", "-i", str(wav_tmp), *PCM_ARGS, str(out_audio)])
        dur = probe_duration(out_audio)
        return dur, fallback_word_timings(text, dur)

    if strict:
        raise RuntimeError("Nenhum TTS disponível e --strict ativo (não gera vídeo mudo).")

    dur = max(2.0, fallback_sec)
    run_cmd(["ffmpeg", "-y", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo",
             "-t", f"{dur:.2f}", *PCM_ARGS, str(out_audio)])
    return dur, fallback_word_timings(text, dur)


def probe_dimensions(media_path: Path) -> tuple[int, int] | None:
    """Retorna (width, height) da imagem/vídeo via ffprobe, ou None se não conseguir ler."""
    proc = subprocess.run(
        [
            "ffprobe", "-v", "error", "-select_streams", "v:0",
            "-show_entries", "stream=width,height", "-of", "csv=s=x:p=0", str(media_path),
        ],
        stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True,
    )
    if proc.returncode != 0:
        return None
    parts = proc.stdout.strip().splitlines()[0].split("x") if proc.stdout.strip() else []
    if len(parts) == 2 and parts[0].isdigit() and parts[1].isdigit():
        return int(parts[0]), int(parts[1])
    return None


def _build_zoompan(motion: str, frames: int, out_w: int, out_h: int, fps: int) -> str:
    if motion == "zoom_out":
        return f"zoompan=z='max(1.0,1.18-0.18*on/{frames})':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={frames}:s={out_w}x{out_h}:fps={fps}"
    if motion == "pan_left":
        return f"zoompan=z='1.12':x='(iw-iw/zoom)*(1-on/{frames})':y='ih/2-(ih/zoom/2)':d={frames}:s={out_w}x{out_h}:fps={fps}"
    if motion == "pan_right":
        return f"zoompan=z='1.12':x='(iw-iw/zoom)*(on/{frames})':y='ih/2-(ih/zoom/2)':d={frames}:s={out_w}x{out_h}:fps={fps}"
    if motion == "static":
        return f"zoompan=z='1.0':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={frames}:s={out_w}x{out_h}:fps={fps}"
    return f"zoompan=z='min(1.18,1.0+0.18*on/{frames})':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={frames}:s={out_w}x{out_h}:fps={fps}"


def render_scene_clip(
    image_path: Path | None,
    video_path: Path | None,
    duration: float,
    motion: str,
    bg_color: str,
    out_mp4: Path,
    fps: int = 30,
    aspect: str = "9:16",
) -> None:
    spec = ASPECT_SPECS[aspect]
    w, h = spec["w"], spec["h"]
    sw, sh = w * 2, h * 2
    frames = max(1, int(math.ceil(duration * fps)))
    if video_path and video_path.exists():
        dims = probe_dimensions(video_path)
        is_vertical_in_landscape = aspect == "16:9" and dims is not None and dims[1] > dims[0]
        if is_vertical_in_landscape:
            fc = (
                f"[0:v]fps={fps},split=2[bg_in][fg_in];"
                f"[bg_in]scale={w}:{h}:force_original_aspect_ratio=increase,crop={w}:{h},"
                f"gblur=sigma=28,eq=brightness=-0.12:saturation=0.85[bg];"
                f"[fg_in]scale=-2:{h}:force_original_aspect_ratio=decrease[fg];"
                f"[bg][fg]overlay=(W-w)/2:(H-h)/2,format=yuv420p[out]"
            )
            run_cmd([
                "ffmpeg", "-y", "-stream_loop", "-1", "-i", str(video_path),
                "-t", f"{duration:.3f}", "-an", "-filter_complex", fc, "-map", "[out]",
                "-c:v", "libx264", "-preset", "veryfast", "-pix_fmt", "yuv420p", str(out_mp4),
            ])
        else:
            vf = f"scale={w}:{h}:force_original_aspect_ratio=increase,crop={w}:{h},fps={fps},format=yuv420p"
            run_cmd([
                "ffmpeg", "-y", "-stream_loop", "-1", "-i", str(video_path),
                "-t", f"{duration:.3f}", "-an", "-vf", vf,
                "-c:v", "libx264", "-preset", "veryfast", "-pix_fmt", "yuv420p", str(out_mp4),
            ])
    elif image_path and image_path.exists():
        dims = probe_dimensions(image_path)
        is_vertical_in_landscape = aspect == "16:9" and dims is not None and dims[1] > dims[0]
        if is_vertical_in_landscape:
            # Quadro 9:16 centralizado (608x1080) com Ken Burns suave sobre fundo 16:9 desfocado e escurecido.
            fg_w, fg_h = 608, h
            zp = _build_zoompan(motion, frames, fg_w, fg_h, fps)
            fc = (
                f"[0:v]split=2[bg_in][fg_in];"
                f"[bg_in]scale={w}:{h}:force_original_aspect_ratio=increase,crop={w}:{h},"
                f"gblur=sigma=28,eq=brightness=-0.12:saturation=0.85,fps={fps}[bg];"
                f"[fg_in]scale={fg_w * 2}:{fg_h * 2}:force_original_aspect_ratio=increase,"
                f"crop={fg_w * 2}:{fg_h * 2},{zp}[fg];"
                f"[bg][fg]overlay=(W-w)/2:(H-h)/2:shortest=1,format=yuv420p[out]"
            )
            run_cmd([
                "ffmpeg", "-y", "-loop", "1", "-i", str(image_path),
                "-t", f"{duration:.3f}", "-filter_complex", fc, "-map", "[out]",
                "-c:v", "libx264", "-preset", "veryfast", "-pix_fmt", "yuv420p", str(out_mp4),
            ])
        else:
            zp = _build_zoompan(motion, frames, w, h, fps)
            # Escala 2x antes do zoompan: elimina o "tremido" (jitter) do Ken Burns,
            # que acontece porque o zoompan arredonda x/y para pixels inteiros.
            vf = f"scale={sw}:{sh}:force_original_aspect_ratio=increase,crop={sw}:{sh},{zp},format=yuv420p"
            run_cmd([
                "ffmpeg", "-y", "-loop", "1", "-i", str(image_path),
                "-t", f"{duration:.3f}", "-vf", vf,
                "-c:v", "libx264", "-preset", "veryfast", "-pix_fmt", "yuv420p", str(out_mp4),
            ])
    else:
        run_cmd([
            "ffmpeg", "-y", "-f", "lavfi",
            "-i", f"color=c={bg_color}:s={w}x{h}:r={fps}:d={duration:.3f}",
            "-c:v", "libx264", "-preset", "veryfast", "-pix_fmt", "yuv420p", str(out_mp4),
        ])


def render_project(
    project_path: Path,
    output_path: Path,
    tts_engine: str,
    strict: bool = False,
    aspect: str = "9:16",
) -> dict[str, Any]:
    data = json.loads(project_path.read_text(encoding="utf-8"))
    errors = validate_project(data)
    if errors:
        raise ValueError("Projeto inválido:\n- " + "\n- ".join(errors))

    if not shutil.which("ffmpeg") or not shutil.which("ffprobe"):
        raise RuntimeError(
            "FFmpeg/ffprobe não encontrados no PATH. "
            "Windows: winget install --id Gyan.FFmpeg -e | Linux: sudo apt-get install -y ffmpeg"
        )

    project_dir = project_path.parent
    warnings: list[str] = []
    missing = check_assets(data, project_dir, warnings)
    for w in warnings:
        print(f"[aviso] {w}", file=sys.stderr)
    if missing:
        msg = "Assets ausentes:\n- " + "\n- ".join(missing)
        if strict:
            raise FileNotFoundError(msg)
        print(f"[aviso] {msg}\n(as cenas sem asset viram fundo liso)", file=sys.stderr)

    voice = data.get("voice", "pt-BR-AntonioNeural")
    rate = data.get("voice_rate", "+0%")
    pitch = data.get("voice_pitch", "+0Hz")
    font_name = data.get("caption_font", "Arial")
    palette = ["#0F172A", "#1E1B4B", "#172554", "#1F2937", "#31102F", "#111827"]
    spec = ASPECT_SPECS[aspect]

    output_path.parent.mkdir(parents=True, exist_ok=True)

    with tempfile.TemporaryDirectory(prefix="viral_shorts_") as tmp:
        tmp_dir = Path(tmp)
        video_clips: list[Path] = []
        audio_clips: list[Path] = []
        all_word_timings: list[list[tuple[float, float, str]]] = []
        cursor = 0.0

        for idx, scene in enumerate(data["scenes"], start=1):
            narration = scene["narration"].strip()
            motion = scene.get("motion", "zoom_in")
            est_sec = float(scene.get("duration_sec") or max(2.5, len(narration.split()) / 2.6))

            audio_path = tmp_dir / f"scene_{idx:02d}.wav"
            dur, word_timings = synthesize_audio(narration, voice, audio_path, tts_engine, rate, pitch, est_sec, strict)

            img_path = resolve_asset(project_dir, scene.get("image"))
            vid_path = resolve_asset(project_dir, scene.get("video"))
            clip_path = tmp_dir / f"scene_{idx:02d}.mp4"
            bg = scene.get("bg_color", palette[(idx - 1) % len(palette)])
            render_scene_clip(img_path, vid_path, dur, motion, bg, clip_path, aspect=aspect)

            video_clips.append(clip_path)
            audio_clips.append(audio_path)
            all_word_timings.append([(cursor + ws, cursor + we, w) for ws, we, w in word_timings])
            cursor += dur

        if aspect == "9:16" and cursor > 60.0:
            print(f"[aviso] Duração total {cursor:.1f}s ultrapassa 60s.", file=sys.stderr)

        v_list = tmp_dir / "v_concat.txt"
        a_list = tmp_dir / "a_concat.txt"
        v_list.write_text("".join(f"file '{p.as_posix()}'\n" for p in video_clips), encoding="utf-8")
        a_list.write_text("".join(f"file '{p.as_posix()}'\n" for p in audio_clips), encoding="utf-8")

        merged_v = tmp_dir / "merged_v.mp4"
        merged_a = tmp_dir / "merged_a.wav"
        run_cmd(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(v_list), "-c", "copy", str(merged_v)])
        run_cmd(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(a_list), "-c", "copy", str(merged_a)])

        ass_path = tmp_dir / "subtitles.ass"
        build_ass_subtitles(all_word_timings, ass_path, words_per_block=3, font_name=font_name, aspect=aspect)

        # Legenda por caminho RELATIVO (cwd=tmp_dir): elimina todo o problema de escape de "C:\" no filtro ass.
        ass_filter = "ass=subtitles.ass"
        if FONTS_DIR.is_dir() and any(FONTS_DIR.iterdir()):
            shutil.copytree(FONTS_DIR, tmp_dir / "fonts")
            ass_filter += ":fontsdir=fonts"

        # Normaliza volume para o padrão do YouTube (~ -14 LUFS).
        loudnorm = "loudnorm=I=-14:TP=-1.5:LRA=11"

        bgm_path = resolve_bgm(project_dir, data.get("bgm"))
        if bgm_path and bgm_path.exists():
            cmd = [
                "ffmpeg", "-y", "-i", str(merged_v), "-i", str(merged_a),
                "-stream_loop", "-1", "-i", str(bgm_path),
                "-filter_complex",
                f"[0:v]{ass_filter}[v];[2:a]volume=0.14[bg];"
                f"[1:a][bg]amix=inputs=2:duration=first:dropout_transition=2:normalize=0,{loudnorm}[a]",
                "-map", "[v]", "-map", "[a]",
            ]
        else:
            cmd = [
                "ffmpeg", "-y", "-i", str(merged_v), "-i", str(merged_a),
                "-vf", ass_filter, "-af", loudnorm,
                "-map", "0:v:0", "-map", "1:a:0",
            ]
        cmd += [
            "-c:v", "libx264", "-preset", "medium", "-crf", "20",
            "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
            "-shortest", "-movflags", "+faststart", str(output_path),
        ]
        run_cmd(cmd, cwd=tmp_dir)

    final_dur = probe_duration(output_path)
    result = {
        "ok": True,
        "project": str(project_path),
        "output": str(output_path),
        "aspect": aspect,
        "duration_sec": round(final_dur, 2),
        "scenes": len(data["scenes"]),
        "missing_assets": missing,
        "warnings": warnings,
    }
    # Sidecar para o agente/workflow ler sem precisar parsear stdout.
    output_path.with_suffix(".render.json").write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[ok] Short renderizado em: {output_path} ({final_dur:.1f}s, {spec['w']}x{spec['h']})")
    return result


def main() -> int:
    parser = argparse.ArgumentParser(description="Renderizador local de YouTube Shorts (sem créditos OpenArt).")
    parser.add_argument("--project", required=True, help="Caminho para o arquivo project.json")
    parser.add_argument("--output", default="output/short.mp4", help="Caminho do vídeo .mp4 de saída")
    parser.add_argument("--tts-engine", choices=["edge", "offline"], default="edge", help="Motor de narração (edge ou offline)")
    parser.add_argument("--aspect", choices=["9:16", "16:9"], default="9:16",
                        help="Proporção de saída (9:16 para Shorts, 16:9 para vídeos horizontais)")
    parser.add_argument("--validate-only", action="store_true", help="Valida apenas o JSON sem renderizar vídeo")
    parser.add_argument("--strict", action="store_true",
                        help="Modo automação: falha se faltar asset ou se não houver TTS (nunca gera vídeo mudo/fundo liso)")
    args = parser.parse_args()

    project_path = Path(args.project).resolve()
    if not project_path.exists():
        print(f"[erro] Arquivo não encontrado: {project_path}", file=sys.stderr)
        return 1

    data = json.loads(project_path.read_text(encoding="utf-8"))
    errors = validate_project(data)
    if args.strict:
        errors += check_assets(data, project_path.parent)
    if errors:
        print("[erro] Falha na validação do projeto:", file=sys.stderr)
        for err in errors:
            print(f" - {err}", file=sys.stderr)
        return 1

    if args.validate_only:
        print(f"[ok] Manifesto válido: '{data['title']}' ({len(data['scenes'])} cenas, voz={data['voice']})")
        return 0

    try:
        render_project(project_path, Path(args.output).resolve(), args.tts_engine, args.strict, args.aspect)
    except Exception as exc:
        print(f"[erro] {exc}", file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
