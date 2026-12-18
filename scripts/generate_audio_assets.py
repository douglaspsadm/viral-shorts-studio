#!/usr/bin/env python3
"""
Gerador determinístico e 100% gratuito (FFmpeg lavfi) do pacote de áudios compartilhados (2 canais):
- assets/sfx/: 6 efeitos de transição (whoosh, impacto, pop, riser, swoosh cinematográfico, sub-drop revelação)
- assets/bgm/: 5 trilhas ambientes por canal (Roblox, Curiosidades Cinematográfico, Documentário 16:9, Especial 16:9, Papercraft legado)

Uso:
  python3 scripts/generate_audio_assets.py
  python3 scripts/generate_audio_assets.py --force
"""

from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
SFX_DIR = REPO_ROOT / "assets" / "sfx"
BGM_DIR = REPO_ROOT / "assets" / "bgm"


AUDIO_SPECS: list[dict[str, str]] = [
    # --- Transition SFX (assets/sfx/) ---
    {
        "rel_path": "assets/sfx/whoosh_suave.mp3",
        "kind": "sfx",
        "label": "Whoosh Suave (transição lateral)",
        "duration": "0.38",
        "lavfi": (
            "anoisesrc=color=pink:amplitude=0.55:duration=0.38,"
            "bandpass=f=820:width_type=h:width=900,"
            "afade=t=in:st=0:d=0.14:curve=qsin,"
            "afade=t=out:st=0.18:d=0.20:curve=exp,"
            "volume=0.85"
        ),
    },
    {
        "rel_path": "assets/sfx/impacto_seco.mp3",
        "kind": "sfx",
        "label": "Impacto Seco (virada/revelação)",
        "duration": "0.48",
        "lavfi": (
            "aevalsrc=exprs='0.65*sin(2*PI*(115-75*t)*t)*exp(-7.5*t)+0.20*sin(2*PI*55*t)*exp(-5.0*t)':s=44100:d=0.48,"
            "lowpass=f=260,"
            "afade=t=in:st=0:d=0.01,"
            "afade=t=out:st=0.30:d=0.18,"
            "volume=0.95"
        ),
    },
    {
        "rel_path": "assets/sfx/pop_virada.mp3",
        "kind": "sfx",
        "label": "Pop Curto (troca de item/legenda)",
        "duration": "0.22",
        "lavfi": (
            "aevalsrc=exprs='0.55*sin(2*PI*(320+900*t)*t)*exp(-18*t)':s=44100:d=0.22,"
            "highpass=f=180,lowpass=f=2400,"
            "afade=t=in:st=0:d=0.008,"
            "afade=t=out:st=0.12:d=0.10,"
            "volume=0.85"
        ),
    },
    {
        "rel_path": "assets/sfx/riser_tensao.mp3",
        "kind": "sfx",
        "label": "Riser de Tensão (pré-clímax)",
        "duration": "0.85",
        "lavfi": (
            "aevalsrc=exprs='0.35*sin(2*PI*(140+340*t*t)*t)*(t/0.85)+0.18*sin(2*PI*(280+680*t*t)*t)*(t/0.85)':s=44100:d=0.85,"
            "bandpass=f=680:width_type=h:width=1100,"
            "afade=t=in:st=0:d=0.65:curve=qsin,"
            "afade=t=out:st=0.76:d=0.09,"
            "volume=0.80"
        ),
    },
    {
        "rel_path": "assets/sfx/swoosh_cinematico.mp3",
        "kind": "sfx",
        "label": "Swoosh Cinematográfico (transição fadeblack · Canal 2)",
        "duration": "0.42",
        "lavfi": (
            "anoisesrc=color=brown:amplitude=0.75:duration=0.42,"
            "bandpass=f=360:width_type=h:width=480,"
            "afade=t=in:st=0:d=0.18:curve=qsin,"
            "afade=t=out:st=0.20:d=0.22:curve=exp,"
            "volume=0.90"
        ),
    },
    {
        "rel_path": "assets/sfx/sub_drop_revelacao.mp3",
        "kind": "sfx",
        "label": "Sub-Drop Revelação (quebra de padrão · Canal 2)",
        "duration": "0.65",
        "lavfi": (
            "aevalsrc=exprs='0.72*sin(2*PI*(95-62*t)*t)*exp(-4.2*t)+0.25*sin(2*PI*42*t)*exp(-3.2*t)':s=44100:d=0.65,"
            "lowpass=f=180,"
            "afade=t=in:st=0:d=0.012,"
            "afade=t=out:st=0.40:d=0.25,"
            "volume=0.95"
        ),
    },
    # --- Shared BGM Loops (assets/bgm/) ---
    {
        "rel_path": "assets/bgm/roblox_tensao_loop.mp3",
        "kind": "bgm",
        "label": "Roblox Tensão & Mistério (loop 30s)",
        "duration": "30",
        "lavfi": (
            "aevalsrc=exprs='"
            "0.22*sin(2*PI*73.42*t)*(0.75+0.25*sin(2*PI*0.25*t))"
            "+0.14*sin(2*PI*110.00*t)*(0.6+0.4*sin(2*PI*0.50*t))"
            "+0.09*sin(2*PI*174.61*t)*(0.5+0.5*sin(2*PI*1.00*t))*exp(-1.2*mod(t,2))"
            "+0.06*sin(2*PI*220.00*t)*exp(-2.5*mod(t,1))"
            "':s=44100:d=30,"
            "lowpass=f=950,"
            "afade=t=in:st=0:d=1.5,"
            "afade=t=out:st=28.0:d=2.0,"
            "volume=0.45"
        ),
    },
    {
        "rel_path": "assets/bgm/curiosidade_papercraft_loop.mp3",
        "kind": "bgm",
        "label": "Curiosidade Editorial Papercraft (loop 30s)",
        "duration": "30",
        "lavfi": (
            "aevalsrc=exprs='"
            "0.16*sin(2*PI*130.81*t)*(0.8+0.2*sin(2*PI*0.20*t))"
            "+0.12*sin(2*PI*196.00*t)*(0.7+0.3*sin(2*PI*0.33*t))"
            "+0.10*sin(2*PI*329.63*t)*exp(-2.2*mod(t,1.5))"
            "+0.08*sin(2*PI*392.00*t)*exp(-2.8*mod(t+0.75,1.5))"
            "+0.05*sin(2*PI*523.25*t)*exp(-3.5*mod(t,3.0))"
            "':s=44100:d=30,"
            "lowpass=f=1800,"
            "afade=t=in:st=0:d=1.5,"
            "afade=t=out:st=28.0:d=2.0,"
            "volume=0.45"
        ),
    },
    {
        "rel_path": "assets/bgm/especial_longo_ambiente.mp3",
        "kind": "bgm",
        "label": "Especial Documental 16:9 (loop 45s)",
        "duration": "45",
        "lavfi": (
            "aevalsrc=exprs='"
            "0.20*sin(2*PI*82.41*t)*(0.8+0.2*sin(2*PI*0.12*t))"
            "+0.14*sin(2*PI*123.47*t)*(0.7+0.3*sin(2*PI*0.18*t))"
            "+0.10*sin(2*PI*246.94*t)*(0.6+0.4*sin(2*PI*0.25*t))"
            "+0.06*sin(2*PI*293.66*t)*exp(-1.5*mod(t,3.0))"
            "':s=44100:d=45,"
            "lowpass=f=1200,"
            "afade=t=in:st=0:d=2.0,"
            "afade=t=out:st=42.5:d=2.5,"
            "volume=0.42"
        ),
    },
    {
        "rel_path": "assets/bgm/curiosidade_cinematic_loop.mp3",
        "kind": "bgm",
        "label": "Curiosidade Cinematográfico Sombrio (loop 30s · Canal 2)",
        "duration": "30",
        "lavfi": (
            "aevalsrc=exprs='"
            "0.24*sin(2*PI*55.00*t)*(0.78+0.22*sin(2*PI*0.16*t))"
            "+0.15*sin(2*PI*110.00*t)*(0.68+0.32*sin(2*PI*0.25*t))"
            "+0.10*sin(2*PI*130.81*t)*(0.60+0.40*sin(2*PI*0.12*t))"
            "+0.07*sin(2*PI*164.81*t)*exp(-1.6*mod(t,2.5))"
            "+0.05*sin(2*PI*261.63*t)*exp(-2.4*mod(t+1.25,2.5))"
            "':s=44100:d=30,"
            "lowpass=f=760,"
            "afade=t=in:st=0:d=1.6,"
            "afade=t=out:st=28.0:d=2.0,"
            "volume=0.46"
        ),
    },
    {
        "rel_path": "assets/bgm/curiosidade_longo_doc_loop.mp3",
        "kind": "bgm",
        "label": "Documentário Sombrio 16:9 (loop 45s · Canal 2)",
        "duration": "45",
        "lavfi": (
            "aevalsrc=exprs='"
            "0.22*sin(2*PI*65.41*t)*(0.82+0.18*sin(2*PI*0.09*t))"
            "+0.14*sin(2*PI*98.00*t)*(0.74+0.26*sin(2*PI*0.14*t))"
            "+0.10*sin(2*PI*155.56*t)*(0.65+0.35*sin(2*PI*0.11*t))"
            "+0.06*sin(2*PI*196.00*t)*exp(-1.3*mod(t,4.0))"
            "+0.04*sin(2*PI*233.08*t)*(0.5+0.5*sin(2*PI*0.07*t))"
            "':s=44100:d=45,"
            "lowpass=f=880,"
            "afade=t=in:st=0:d=2.2,"
            "afade=t=out:st=42.2:d=2.8,"
            "volume=0.44"
        ),
    },
]


def ensure_audio_pack(force: bool = False, repo_root: Path = REPO_ROOT) -> list[dict[str, object]]:
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        raise RuntimeError("FFmpeg não encontrado no PATH.")

    results: list[dict[str, object]] = []
    for spec in AUDIO_SPECS:
        out_path = repo_root / spec["rel_path"]
        out_path.parent.mkdir(parents=True, exist_ok=True)
        if out_path.exists() and out_path.stat().st_size > 1024 and not force:
            results.append({"path": spec["rel_path"], "status": "existing", "bytes": out_path.stat().st_size})
            continue

        cmd = [
            ffmpeg,
            "-y",
            "-hide_banner",
            "-loglevel",
            "error",
            "-f",
            "lavfi",
            "-i",
            spec["lavfi"],
            "-ac",
            "2",
            "-ar",
            "44100",
            "-c:a",
            "libmp3lame",
            "-b:a",
            "128k",
            str(out_path),
        ]
        subprocess.run(cmd, check=True, timeout=60)
        results.append({"path": spec["rel_path"], "status": "generated", "bytes": out_path.stat().st_size})

    return results


def main() -> int:
    parser = argparse.ArgumentParser(description="Gera pacote gratuito inicial de SFX e BGM via FFmpeg.")
    parser.add_argument("--force", action="store_true", help="Regera arquivos mesmo se já existirem.")
    args = parser.parse_args()

    try:
        items = ensure_audio_pack(force=args.force)
    except Exception as exc:
        print(json.dumps({"ok": False, "error": str(exc)}, ensure_ascii=False), file=sys.stderr)
        return 1

    print(json.dumps({"ok": True, "count": len(items), "items": items}, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
