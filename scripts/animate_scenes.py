#!/usr/bin/env python3
"""
Animador automático de cenas (Image-to-Video) via Hugging Face Inference (HF_TOKEN gratuito).
Converte cada scene.image de um project.json em um clipe animado .mp4 (personagens 3D se movendo)
e grava um project_animated.json pronto para o render_short.py.
Se alguma cena falhar por fila/cota gratuita, faz fallback silencioso para a imagem estática (Ken Burns).
"""

from __future__ import annotations

import argparse
import json
import os
import sys
from pathlib import Path
from typing import Any

DEFAULT_MODEL = "Wan-AI/Wan2.1-I2V-14B-480P"


def animate_project(
    project_path: Path,
    out_project_path: Path,
    model: str,
    hf_token: str,
) -> int:
    from huggingface_hub import InferenceClient  # type: ignore

    data: dict[str, Any] = json.loads(project_path.read_text(encoding="utf-8"))
    project_dir = project_path.parent
    clips_dir = project_dir / "assets" / "animated"
    clips_dir.mkdir(parents=True, exist_ok=True)

    client = InferenceClient(provider="auto", api_key=hf_token)
    animated_count = 0

    for idx, scene in enumerate(data.get("scenes", []), start=1):
        if scene.get("video") and (project_dir / scene["video"]).exists():
            continue
        img_rel = scene.get("image")
        if not img_rel:
            continue
        img_path = (project_dir / img_rel).resolve()
        if not img_path.exists():
            continue

        out_clip = clips_dir / f"cena_{idx:02d}.mp4"
        if out_clip.exists() and out_clip.stat().st_size > 10_000:
            scene["video"] = str(out_clip.relative_to(project_dir))
            animated_count += 1
            continue

        prompt = (
            scene.get("motion_prompt")
            or f"Smooth lively 3D Roblox game character animation, subtle walking and expressive hand gestures, dynamic camera, crisp lighting. {scene.get('caption', '')}"
        )
        print(f"[animate] Cena {idx}: gerando vídeo via {model}...")
        try:
            video_bytes = client.image_to_video(
                image=img_path.read_bytes(),
                prompt=prompt,
                model=model,
            )
            out_clip.write_bytes(video_bytes)
            scene["video"] = str(out_clip.relative_to(project_dir))
            animated_count += 1
            print(f"[ok] Cena {idx} animada em {out_clip.name}")
        except Exception as exc:
            print(f"[aviso] Cena {idx} caiu no fallback Ken Burns ({exc})", file=sys.stderr)

    out_project_path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[ok] Animação concluída: {animated_count}/{len(data.get('scenes', []))} cenas animadas.")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Anima cenas de um project.json via Hugging Face Image-to-Video.")
    parser.add_argument("--project", required=True, help="Caminho do project.json original")
    parser.add_argument("--out-project", required=True, help="Caminho do project.json de saída com clipes .mp4")
    parser.add_argument("--model", default=os.environ.get("HF_I2V_MODEL", DEFAULT_MODEL))
    args = parser.parse_args()

    hf_token = os.environ.get("HF_TOKEN", "").strip()
    if not hf_token:
        print("[aviso] HF_TOKEN não definido; mantendo imagens originais com Ken Burns.")
        Path(args.out_project).write_text(Path(args.project).read_text(encoding="utf-8"), encoding="utf-8")
        return 0

    return animate_project(Path(args.project).resolve(), Path(args.out_project).resolve(), args.model, hf_token)


if __name__ == "__main__":
    raise SystemExit(main())
