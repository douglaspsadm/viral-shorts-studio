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
import re
import shutil
import struct
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import Any


REQUIRED_TOP_KEYS = ("title", "voice", "scenes")
VALID_MOTIONS = {"zoom_in", "zoom_out", "pan_left", "pan_right", "static", "snap_zoom"}
VALID_TRANSITIONS = {"none", "fade", "dissolve", "smoothleft", "smoothright", "wipeleft", "wiperight", "circleopen", "fadeblack"}
VALID_CAPTION_STYLES = {"word_highlight", "static"}
REPO_ROOT = Path(__file__).resolve().parent.parent
FONTS_DIR = REPO_ROOT / "assets" / "fonts"  # opcional: coloque aqui .ttf/.otf para legenda idêntica em Windows e Linux
CMD_TIMEOUT_SEC = 900
ASPECT_SPECS: dict[str, dict[str, int]] = {
    "9:16": {"w": 1080, "h": 1920, "font_size": 74, "margin_v": 430},
    "16:9": {"w": 1920, "h": 1080, "font_size": 58, "margin_v": 90},
}
VALID_CHANNELS = {"roblox", "curiosidades"}
# Cores em formato ASS (&HAABBGGRR)
CAPTION_PRESETS: dict[str, dict[str, Any]] = {
    "default": {"base": "&H00FFFFFF", "highlight": "&H0000FFFF", "outline": "&H00000000", "outline_w": 7},
    "roblox": {"base": "&H00FFFFFF", "highlight": "&H0000EAFF", "outline": "&H00000000", "outline_w": 8},
    "cinematic": {"base": "&H00FFFFFF", "highlight": "&H0000C8FF", "outline": "&H000D1117", "outline_w": 8},
    "papercraft": {"base": "&H00F5F9FC", "highlight": "&H0000D4FF", "outline": "&H00181D26", "outline_w": 7},
    "vox": {"base": "&H00FFFFFF", "highlight": "&H0000D8FF", "outline": "&H0014171F", "outline_w": 7},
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

    transition = str(data.get("transition", "none")).lower()
    if transition not in VALID_TRANSITIONS:
        errors.append(f"transition inválido '{transition}'. Use: {sorted(VALID_TRANSITIONS)}")

    cap_style = str(data.get("caption_style", "word_highlight")).lower()
    if cap_style not in VALID_CAPTION_STYLES:
        errors.append(f"caption_style inválido '{cap_style}'. Use: {sorted(VALID_CAPTION_STYLES)}")

    return errors


def validate_editorial_rules(data: dict[str, Any], project_dir: Path) -> list[str]:
    """Regras fixas dos 2 canais (AGENTS.md):
    - Nunca falar a palavra 'Roblox' na narração (narration).
    - Projetos roblox-* (Canal 1) não podem usar estética papercraft no prompt visual.
    - Projetos curiosidade-* / canal curiosidades (Canal 2) não podem usar papercraft (salvo legado papercraft-*),
      nem usar #roblox / category_id '20' (Gaming).
    - Quando o bloco 'youtube' existir, made_for_kids deve ser booleano explícito.
    """
    issues: list[str] = []
    slug = project_dir.name.lower()

    raw_channel = data.get("channel")
    explicit_channel = ""
    if raw_channel is not None and str(raw_channel).strip():
        explicit_channel = str(raw_channel).strip().lower()
        if explicit_channel not in VALID_CHANNELS:
            issues.append(f"Canal inválido '{raw_channel}'. Use: roblox ou curiosidades.")

    channel = (
        explicit_channel
        if explicit_channel in VALID_CHANNELS
        else (
            "roblox"
            if slug.startswith(("roblox-", "especial-", "longo-roblox"))
            else ("curiosidades" if (slug.startswith(("curiosidade-", "longo-")) or "-curiosidade" in slug) else "roblox")
        )
    )
    is_roblox = channel == "roblox"
    is_curiosidade = channel == "curiosidades"

    for idx, scene in enumerate(data.get("scenes", []), start=1):
        if not isinstance(scene, dict):
            continue
        narration = str(scene.get("narration", ""))
        if re.search(r"\broblox\b", narration, re.I):
            issues.append(f"Cena {idx}: proibição de falar a palavra 'Roblox' na narração.")
        prompts = f"{scene.get('visual_prompt', '')} {scene.get('motion_prompt', '')}".lower()
        if is_roblox and ("papercraft" in prompts or "paper craft" in prompts):
            issues.append(f"Cena {idx}: projeto Roblox não pode usar estética papercraft (use 3D blocky).")
        if is_curiosidade and not slug.startswith("papercraft-"):
            if "papercraft" in prompts or "paper craft" in prompts:
                issues.append(f"Cena {idx}: canal de Curiosidades não usa mais papercraft (use cinematográfico sombrio).")
            if re.search(r"\broblox\b", prompts, re.I):
                issues.append(f"Cena {idx}: canal de Curiosidades não pode mencionar Roblox no prompt visual.")

    yt = data.get("youtube")
    if isinstance(yt, dict):
        if not isinstance(yt.get("made_for_kids"), bool):
            issues.append("youtube.made_for_kids (booleano) é obrigatório.")
        if is_curiosidade:
            if str(yt.get("category_id") or "").strip() == "20":
                issues.append("Canal de Curiosidades não deve usar category_id '20' (Jogos); use '27' (Educação) ou '24' (Entretenimento).")
            tags_str = " ".join(str(t) for t in (yt.get("tags") or []))
            yt_text = f"{yt.get('title', '')} {yt.get('description', '')} {tags_str}"
            if re.search(r"(?:\broblox\b|#roblox)", yt_text, re.I):
                issues.append("Canal de Curiosidades não pode usar tags ou menções #roblox nos metadados do YouTube.")

    return issues


def detect_caption_preset(data: dict[str, Any], project_dir: Path) -> str:
    explicit = str(data.get("caption_preset") or "").strip().lower()
    if explicit in CAPTION_PRESETS:
        return explicit
    slug = project_dir.name.lower()
    if slug.startswith(("roblox-", "especial-", "longo-roblox")):
        return "roblox"
    if "-vox-" in slug or slug.startswith("vox-"):
        return "vox"
    if slug.startswith("papercraft-"):
        return "papercraft"
    if slug.startswith(("curiosidade-", "longo-")):
        return "cinematic"
    return "default"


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
    if norm.startswith(("assets/bgm/", "assets/sfx/", "assets/library/")):
        return shared
    return local


def probe_image_dimensions(img_path: Path) -> tuple[int, int] | None:
    """Retorna (width, height) via Pillow, header PNG/JPEG (zero-deps) ou ffprobe."""
    try:
        from PIL import Image  # type: ignore

        with Image.open(img_path) as im:
            return int(im.width), int(im.height)
    except Exception:
        pass

    try:
        raw = img_path.read_bytes()
        if raw.startswith(b"\x89PNG\r\n\x1a\n") and len(raw) >= 24:
            w, h = struct.unpack(">II", raw[16:24])
            if w > 0 and h > 0:
                return int(w), int(h)
        if raw.startswith(b"\xff\xd8"):
            idx = 2
            size = len(raw)
            while idx + 4 <= size:
                if raw[idx] != 0xFF:
                    idx += 1
                    continue
                while idx < size and raw[idx] == 0xFF:
                    idx += 1
                if idx >= size:
                    break
                marker = raw[idx]
                idx += 1
                if marker in (0xD8, 0xD9):
                    continue
                if idx + 2 > size:
                    break
                seg_len = struct.unpack(">H", raw[idx : idx + 2])[0]
                if seg_len < 2 or idx + seg_len > size:
                    break
                if marker in (0xC0, 0xC1, 0xC2) and seg_len >= 7:
                    h, w = struct.unpack(">HH", raw[idx + 3 : idx + 7])
                    if w > 0 and h > 0:
                        return int(w), int(h)
                idx += seg_len
    except Exception:
        pass

    if shutil.which("ffprobe"):
        return probe_dimensions(img_path)
    return None


def check_assets(
    data: dict[str, Any],
    project_dir: Path,
    warnings: list[str] | None = None,
    enforce_min_resolution: bool = False,
) -> list[str]:
    """Retorna só os problemas FATAIS. Clipe animado ausente com imagem válida vira aviso
    (o render usa Ken Burns na imagem) - é o caso normal no GitHub Actions, onde *.mp4 não é versionado."""
    missing: list[str] = []
    min_short, min_long = 512, 768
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
        if enforce_min_resolution and img_ok and img is not None and not vid_ok:
            dims = probe_image_dimensions(img)
            if dims is not None:
                w, h = dims
                if min(w, h) < min_short or max(w, h) < min_long:
                    missing.append(
                        f"Cena {idx}: imagem em baixa resolução ({w}x{h}, mínimo {min_short}x{min_long}) -> {img.name}. "
                        "Regenere via .github/workflows/generate-images.yml (-f force=true)."
                    )
    bgm = resolve_bgm(project_dir, data.get("bgm"))
    if bgm is not None and not bgm.exists():
        missing.append(f"bgm não encontrado -> {bgm}")
    sfx = resolve_bgm(project_dir, data.get("transition_sfx"))
    if sfx is not None and not sfx.exists():
        missing.append(f"transition_sfx não encontrado -> {sfx}")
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
    caption_style: str = "word_highlight",
    preset_name: str = "default",
) -> None:
    spec = ASPECT_SPECS[aspect]
    preset = CAPTION_PRESETS.get(preset_name, CAPTION_PRESETS["default"])
    primary_color = preset["highlight"] if caption_style == "static" else preset["base"]
    highlight_tag = preset["highlight"].replace("&H00", "&H")
    base_tag = preset["base"].replace("&H00", "&H")
    outline_w = preset["outline_w"]

    header = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {spec["w"]}
PlayResY: {spec["h"]}
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Viral,{font_name},{spec["font_size"]},{primary_color},{preset["base"]},{preset["outline"]},&H96000000,-1,0,0,0,100,100,0,0,1,{outline_w},2,2,90,90,{spec["margin_v"]},1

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
        if caption_style == "word_highlight":
            words_upper = [escape_ass_text(w[2].upper()) for w in group]
            for active_idx, (w_start, w_end, _w_text) in enumerate(group):
                seg_start = w_start
                # Fecha exatamente no início da próxima palavra do bloco para não piscar
                seg_end = group[active_idx + 1][0] if active_idx + 1 < len(group) else max(w_start + 0.14, w_end)
                seg_end = max(seg_start + 0.08, seg_end)
                rendered_tokens: list[str] = []
                for tok_idx, tok in enumerate(words_upper):
                    if tok_idx == active_idx:
                        rendered_tokens.append(f"{{\\c{highlight_tag}&\\fscx108\\fscy108}}{tok}{{\\c{base_tag}&\\fscx100\\fscy100}}")
                    else:
                        rendered_tokens.append(tok)
                # Quebra em 2 linhas se o bloco exceder 16 caracteres
                plain_len = sum(len(t) for t in words_upper) + max(0, len(words_upper) - 1)
                if plain_len > 16 and len(rendered_tokens) >= 2:
                    mid = (len(rendered_tokens) + 1) // 2
                    text_line = " ".join(rendered_tokens[:mid]) + r"\N" + " ".join(rendered_tokens[mid:])
                else:
                    text_line = " ".join(rendered_tokens)
                lines.append(
                    f"Dialogue: 0,{format_ass_time(seg_start)},{format_ass_time(seg_end)},Viral,,0,0,0,,{text_line}\n"
                )
        else:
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
    trim_silence: bool = False,
) -> tuple[float, list[tuple[float, float, str]]]:
    af_args = (
        ["-af", "silenceremove=start_periods=1:start_duration=0.02:start_threshold=-42dB:stop_periods=-1:stop_duration=0.18:stop_threshold=-42dB"]
        if trim_silence
        else []
    )
    if engine == "edge":
        last_exc: Exception | None = None
        for attempt in range(1, 4):  # edge-tts às vezes falha por rede; tenta 3x
            try:
                mp3_tmp = out_audio.with_suffix(".mp3")
                timings = asyncio.run(synthesize_edge_tts(text, voice, mp3_tmp, rate=rate, pitch=pitch))
                raw_dur = probe_duration(mp3_tmp)
                run_cmd(["ffmpeg", "-y", "-i", str(mp3_tmp), *af_args, *PCM_ARGS, str(out_audio)])
                dur = probe_duration(out_audio)
                if dur < 0.35 and trim_silence:
                    # Fallback seguro caso o filtro de silêncio tenha cortado demais um trecho muito curto
                    run_cmd(["ffmpeg", "-y", "-i", str(mp3_tmp), *PCM_ARGS, str(out_audio)])
                    dur = probe_duration(out_audio)
                if not timings:
                    timings = fallback_word_timings(text, dur)
                elif trim_silence and raw_dur > 0.1 and abs(raw_dur - dur) > 0.03:
                    # Re-alinha word_timings proporcionalmente à duração pós-silenceremove
                    first_start = timings[0][0]
                    last_end = max(timings[-1][1], first_start + 0.1)
                    span = last_end - first_start
                    scale = dur / span if span > 0.05 else 1.0
                    timings = [
                        (max(0.0, (ws - first_start) * scale), min(dur, (we - first_start) * scale), w)
                        for ws, we, w in timings
                    ]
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
        run_cmd(["ffmpeg", "-y", "-i", str(wav_tmp), *af_args, *PCM_ARGS, str(out_audio)])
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


def _build_zoompan(
    motion: str,
    frames: int,
    out_w: int,
    out_h: int,
    fps: int,
    auto_punch_in: bool = False,
) -> str:
    if motion == "snap_zoom":
        # Impacto rápido nos primeiros 0.35s (~10 frames a 30fps) seguido de drift suave
        snap_f = max(4, int(round(fps * 0.35)))
        rem_f = max(1, frames - snap_f)
        z_expr = f"if(lte(on,{snap_f}),1.0+0.14*on/{snap_f},min(1.22,1.14+0.08*(on-{snap_f})/{rem_f}))"
        return f"zoompan=z='{z_expr}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={frames}:s={out_w}x{out_h}:fps={fps}"
    punch_expr = f"+0.08*gte(on,{max(1, frames // 2)})" if (auto_punch_in and frames >= int(fps * 3.5)) else ""
    if motion == "zoom_out":
        return f"zoompan=z='max(1.0,1.18-0.18*on/{frames}{punch_expr})':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={frames}:s={out_w}x{out_h}:fps={fps}"
    if motion == "pan_left":
        z_val = f"1.12{punch_expr}"
        return f"zoompan=z='{z_val}':x='(iw-iw/zoom)*(1-on/{frames})':y='ih/2-(ih/zoom/2)':d={frames}:s={out_w}x{out_h}:fps={fps}"
    if motion == "pan_right":
        z_val = f"1.12{punch_expr}"
        return f"zoompan=z='{z_val}':x='(iw-iw/zoom)*(on/{frames})':y='ih/2-(ih/zoom/2)':d={frames}:s={out_w}x{out_h}:fps={fps}"
    if motion == "static":
        return f"zoompan=z='1.0':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={frames}:s={out_w}x{out_h}:fps={fps}"
    return f"zoompan=z='min(1.26,1.0+0.16*on/{frames}{punch_expr})':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={frames}:s={out_w}x{out_h}:fps={fps}"


def render_scene_clip(
    image_path: Path | None,
    video_path: Path | None,
    duration: float,
    motion: str,
    bg_color: str,
    out_mp4: Path,
    fps: int = 30,
    aspect: str = "9:16",
    auto_punch_in: bool = False,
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
            zp = _build_zoompan(motion, frames, fg_w, fg_h, fps, auto_punch_in=False)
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
            zp = _build_zoompan(motion, frames, w, h, fps, auto_punch_in=auto_punch_in)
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


def merge_video_clips_with_transitions(
    video_clips: list[Path],
    scene_durations: list[float],
    out_path: Path,
    transition: str = "none",
    transition_dur: float = 0.22,
    tmp_dir: Path | None = None,
) -> None:
    """Concatena clipes sem perda (transition='none') ou aplica transições xfade sincronizadas sem deslocar o áudio."""
    if transition == "none" or len(video_clips) <= 1:
        assert tmp_dir is not None
        v_list = tmp_dir / "v_concat.txt"
        v_list.write_text("".join(f"file '{p.as_posix()}'\n" for p in video_clips), encoding="utf-8")
        run_cmd(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(v_list), "-c", "copy", str(out_path)])
        return

    inputs: list[str] = []
    for clip in video_clips:
        inputs += ["-i", str(clip)]

    filter_parts: list[str] = []
    # Normaliza timebase antes do xfade para evitar mismatch entre clipes animados e estáticos
    for i in range(len(video_clips)):
        filter_parts.append(f"[{i}:v]settb=AVTB,fps=30,format=yuv420p[v{i}]")

    prev_label = "v0"
    offset = 0.0
    for i in range(1, len(video_clips)):
        offset += max(0.2, scene_durations[i - 1])
        out_label = f"xf{i}" if i < len(video_clips) - 1 else "vout"
        xf_offset = max(0.05, offset - transition_dur)
        filter_parts.append(
            f"[{prev_label}][v{i}]xfade=transition={transition}:duration={transition_dur:.3f}:offset={xf_offset:.3f}[{out_label}]"
        )
        prev_label = out_label

    run_cmd([
        "ffmpeg", "-y", *inputs,
        "-filter_complex", ";".join(filter_parts),
        "-map", f"[{prev_label}]",
        "-c:v", "libx264", "-preset", "veryfast", "-pix_fmt", "yuv420p", str(out_path),
    ])


def generate_contact_sheet(
    video_path: Path,
    scene_midpoints: list[float],
    out_jpg: Path,
    tmp_dir: Path,
) -> Path | None:
    """Extrai 1 frame por cena do vídeo renderizado e monta uma grade contact_sheet.jpg para revisão visual."""
    if not scene_midpoints:
        return None
    thumbs: list[Path] = []
    for idx, ts in enumerate(scene_midpoints, start=1):
        frame_path = tmp_dir / f"qa_frame_{idx:02d}.jpg"
        try:
            run_cmd([
                "ffmpeg", "-y", "-ss", f"{max(0.1, ts):.2f}", "-i", str(video_path),
                "-frames:v", "1", "-vf", "scale=360:-2", "-q:v", "3", str(frame_path),
            ])
            if frame_path.exists():
                thumbs.append(frame_path)
        except Exception:
            continue
    if not thumbs:
        return None

    cols = min(3, len(thumbs))
    rows = math.ceil(len(thumbs) / cols)
    try:
        from PIL import Image, ImageDraw  # type: ignore

        opened = [Image.open(p).convert("RGB") for p in thumbs]
        tw, th = opened[0].size
        sheet = Image.new("RGB", (cols * tw, rows * th), (15, 23, 42))
        draw = ImageDraw.Draw(sheet)
        for i, im in enumerate(opened):
            r, c = divmod(i, cols)
            resized = im.resize((tw, th))
            sheet.paste(resized, (c * tw, r * th))
            draw.rectangle([c * tw + 8, r * th + 8, c * tw + 96, r * th + 34], fill=(15, 23, 42))
            draw.text((c * tw + 16, r * th + 14), f"CENA {i + 1}", fill=(255, 255, 255))
            im.close()
        out_jpg.parent.mkdir(parents=True, exist_ok=True)
        sheet.save(out_jpg, format="JPEG", quality=88)
        return out_jpg
    except Exception:
        # Fallback puro em FFmpeg se Pillow não estiver instalado
        pattern = str(tmp_dir / "qa_frame_%02d.jpg")
        try:
            run_cmd([
                "ffmpeg", "-y", "-i", pattern,
                "-vf", f"tile={cols}x{rows}:padding=6:color=0x0F172A",
                "-q:v", "3", str(out_jpg),
            ])
            return out_jpg if out_jpg.exists() else None
        except Exception:
            return None


def render_project(
    project_path: Path,
    output_path: Path,
    tts_engine: str,
    strict: bool = False,
    aspect: str = "9:16",
    contact_sheet: bool = True,
    enforce_editorial: bool = False,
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
    editorial_issues = validate_editorial_rules(data, project_dir)
    is_legacy_published = (project_dir / "upload.json").exists()
    if editorial_issues:
        if enforce_editorial or (strict and not is_legacy_published):
            raise ValueError("Violação de regra editorial do canal:\n- " + "\n- ".join(editorial_issues))
        warnings.extend(editorial_issues)

    missing = check_assets(
        data,
        project_dir,
        warnings,
        enforce_min_resolution=(strict and not is_legacy_published),
    )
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
    caption_style = str(data.get("caption_style", "word_highlight")).lower()
    caption_preset = detect_caption_preset(data, project_dir)
    transition = str(data.get("transition", "none")).lower()
    transition_dur = float(data.get("transition_duration", 0.22))
    trim_silence = bool(data.get("trim_silence", aspect == "9:16"))
    auto_punch_in = bool(data.get("auto_punch_in", aspect == "9:16"))
    palette = ["#0F172A", "#1E1B4B", "#172554", "#1F2937", "#31102F", "#111827"]
    spec = ASPECT_SPECS[aspect]

    output_path.parent.mkdir(parents=True, exist_ok=True)
    contact_sheet_path: Path | None = None

    with tempfile.TemporaryDirectory(prefix="viral_shorts_") as tmp:
        tmp_dir = Path(tmp)
        video_clips: list[Path] = []
        audio_clips: list[Path] = []
        scene_durations: list[float] = []
        scene_boundaries: list[float] = []
        scene_midpoints: list[float] = []
        all_word_timings: list[list[tuple[float, float, str]]] = []
        cursor = 0.0
        total_scenes = len(data["scenes"])

        for idx, scene in enumerate(data["scenes"], start=1):
            narration = scene["narration"].strip()
            motion = scene.get("motion", "zoom_in")
            est_sec = float(scene.get("duration_sec") or max(2.5, len(narration.split()) / 2.6))

            audio_path = tmp_dir / f"scene_{idx:02d}.wav"
            dur, word_timings = synthesize_audio(
                narration, voice, audio_path, tts_engine, rate, pitch, est_sec, strict, trim_silence=trim_silence
            )

            img_path = resolve_asset(project_dir, scene.get("image"))
            vid_path = resolve_asset(project_dir, scene.get("video"))
            clip_path = tmp_dir / f"scene_{idx:02d}.mp4"
            bg = scene.get("bg_color", palette[(idx - 1) % len(palette)])
            # Quando xfade está ativo, estende os clipes pelo tempo de sobreposição para que a cena final não seja cortada por -shortest
            clip_dur = dur + (transition_dur if (transition != "none" and total_scenes > 1) else 0.0)
            render_scene_clip(
                img_path, vid_path, clip_dur, motion, bg, clip_path,
                aspect=aspect, auto_punch_in=auto_punch_in,
            )

            video_clips.append(clip_path)
            audio_clips.append(audio_path)
            scene_durations.append(dur)
            scene_midpoints.append(cursor + dur * 0.5)
            all_word_timings.append([(cursor + ws, cursor + we, w) for ws, we, w in word_timings])
            cursor += dur
            if idx < total_scenes:
                scene_boundaries.append(cursor)

        if aspect == "9:16" and cursor > 60.0:
            print(f"[aviso] Duração total {cursor:.1f}s ultrapassa 60s.", file=sys.stderr)

        a_list = tmp_dir / "a_concat.txt"
        a_list.write_text("".join(f"file '{p.as_posix()}'\n" for p in audio_clips), encoding="utf-8")

        merged_v = tmp_dir / "merged_v.mp4"
        merged_a = tmp_dir / "merged_a.wav"
        merge_video_clips_with_transitions(
            video_clips, scene_durations, merged_v, transition=transition, transition_dur=transition_dur, tmp_dir=tmp_dir
        )
        run_cmd(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(a_list), "-c", "copy", str(merged_a)])

        ass_path = tmp_dir / "subtitles.ass"
        build_ass_subtitles(
            all_word_timings,
            ass_path,
            words_per_block=3,
            font_name=font_name,
            aspect=aspect,
            caption_style=caption_style,
            preset_name=caption_preset,
        )

        # Legenda por caminho RELATIVO (cwd=tmp_dir): elimina todo o problema de escape de "C:\" no filtro ass.
        ass_filter = "ass=subtitles.ass"
        if FONTS_DIR.is_dir() and any(FONTS_DIR.iterdir()):
            shutil.copytree(FONTS_DIR, tmp_dir / "fonts")
            ass_filter += ":fontsdir=fonts"

        # Normaliza volume para o padrão do YouTube (~ -14 LUFS).
        loudnorm = "loudnorm=I=-14:TP=-1.5:LRA=11"

        bgm_path = resolve_bgm(project_dir, data.get("bgm"))
        sfx_path = resolve_bgm(project_dir, data.get("transition_sfx"))
        raw_hook_sfx = data.get("hook_sfx")
        if raw_hook_sfx is None and aspect == "9:16":
            # Retenção v2: impacto sonoro automático em 0.0s nos Shorts 9:16 (pode ser desativado com "hook_sfx": "")
            default_hook = (
                "assets/sfx/sub_drop_revelacao.mp3"
                if str(data.get("channel", "")).lower() == "curiosidades" or caption_preset == "cinematic"
                else "assets/sfx/impacto_seco.mp3"
            )
            hook_sfx_path = resolve_bgm(project_dir, default_hook)
        elif raw_hook_sfx:
            hook_sfx_path = resolve_bgm(project_dir, str(raw_hook_sfx))
        else:
            hook_sfx_path = None
        has_bgm = bool(bgm_path and bgm_path.exists())
        has_sfx = bool(sfx_path and sfx_path.exists() and scene_boundaries)
        has_hook_sfx = bool(hook_sfx_path and hook_sfx_path.exists())

        cmd = ["ffmpeg", "-y", "-i", str(merged_v), "-i", str(merged_a)]
        next_idx = 2
        audio_mix_labels = ["[1:a]"]
        fc_parts = [f"[0:v]{ass_filter}[v]"]

        if has_bgm and bgm_path is not None:
            cmd += ["-stream_loop", "-1", "-i", str(bgm_path)]
            fc_parts.append(f"[{next_idx}:a]volume=0.14[bg]")
            audio_mix_labels.append("[bg]")
            next_idx += 1

        if has_hook_sfx and hook_sfx_path is not None:
            cmd += ["-i", str(hook_sfx_path)]
            fc_parts.append(f"[{next_idx}:a]volume=0.28[hsfx]")
            audio_mix_labels.append("[hsfx]")
            next_idx += 1

        if has_sfx and sfx_path is not None:
            cmd += ["-i", str(sfx_path)]
            sfx_idx = next_idx
            split_labels = [f"sfxin{i}" for i in range(len(scene_boundaries))]
            fc_parts.append(f"[{sfx_idx}:a]volume=0.22,asplit={len(scene_boundaries)}" + "".join(f"[{l}]" for l in split_labels))
            for i, boundary in enumerate(scene_boundaries):
                delay_ms = max(0, int(round((boundary - 0.08) * 1000)))
                fc_parts.append(f"[{split_labels[i]}]adelay={delay_ms}|{delay_ms}[sfxd{i}]")
                audio_mix_labels.append(f"[sfxd{i}]")
            next_idx += 1

        if len(audio_mix_labels) > 1:
            fc_parts.append(
                f"{''.join(audio_mix_labels)}amix=inputs={len(audio_mix_labels)}:duration=first:dropout_transition=2:normalize=0,{loudnorm}[a]"
            )
            cmd += ["-filter_complex", ";".join(fc_parts), "-map", "[v]", "-map", "[a]"]
        else:
            cmd += ["-vf", ass_filter, "-af", loudnorm, "-map", "0:v:0", "-map", "1:a:0"]

        cmd += [
            "-c:v", "libx264", "-preset", "medium", "-crf", "20",
            "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
            "-shortest", "-movflags", "+faststart", str(output_path),
        ]
        run_cmd(cmd, cwd=tmp_dir)

        if contact_sheet:
            sheet_target = output_path.with_suffix(".contact_sheet.jpg")
            contact_sheet_path = generate_contact_sheet(output_path, scene_midpoints, sheet_target, tmp_dir)

    final_dur = probe_duration(output_path)
    result = {
        "ok": True,
        "project": str(project_path),
        "output": str(output_path),
        "aspect": aspect,
        "caption_style": caption_style,
        "caption_preset": caption_preset,
        "transition": transition,
        "hook_sfx": str(hook_sfx_path) if has_hook_sfx and hook_sfx_path else None,
        "trim_silence": trim_silence,
        "auto_punch_in": auto_punch_in,
        "contact_sheet": str(contact_sheet_path) if contact_sheet_path else None,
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
                        help="Modo automação: falha se faltar asset, se não houver TTS ou se violar regra editorial em projeto novo")
    parser.add_argument("--enforce-editorial-rules", action="store_true",
                        help="Força erro em regras editoriais (proibição 'Roblox' na narração e papercraft em roblox-*) mesmo em projetos legados")
    parser.add_argument("--no-contact-sheet", action="store_true",
                        help="Desativa a geração da folha de revisão visual (.contact_sheet.jpg)")
    args = parser.parse_args()

    project_path = Path(args.project).resolve()
    if not project_path.exists():
        print(f"[erro] Arquivo não encontrado: {project_path}", file=sys.stderr)
        return 1

    data = json.loads(project_path.read_text(encoding="utf-8"))
    errors = validate_project(data)
    editorial_issues = validate_editorial_rules(data, project_path.parent)
    is_legacy_published = (project_path.parent / "upload.json").exists()
    if args.enforce_editorial_rules or (args.strict and not is_legacy_published):
        errors += editorial_issues
    elif editorial_issues:
        for issue in editorial_issues:
            print(f"[aviso] {issue}", file=sys.stderr)

    if args.strict:
        errors += check_assets(
            data,
            project_path.parent,
            enforce_min_resolution=(not is_legacy_published),
        )
    if errors:
        print("[erro] Falha na validação do projeto:", file=sys.stderr)
        for err in errors:
            print(f" - {err}", file=sys.stderr)
        return 1

    if args.validate_only:
        print(f"[ok] Manifesto válido: '{data['title']}' ({len(data['scenes'])} cenas, voz={data['voice']})")
        return 0

    try:
        render_project(
            project_path,
            Path(args.output).resolve(),
            args.tts_engine,
            args.strict,
            args.aspect,
            contact_sheet=not args.no_contact_sheet,
            enforce_editorial=args.enforce_editorial_rules,
        )
    except Exception as exc:
        print(f"[erro] {exc}", file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
