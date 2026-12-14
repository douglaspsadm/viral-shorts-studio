#!/usr/bin/env python3
"""
Animador automático de cenas (Image-to-Video) via Hugging Face ZeroGPU Spaces GRATUITOS (gradio_client + HF_TOKEN).
Evita Inference Providers pagos (402 Payment Required) chamando diretamente Spaces gratuitos Running on Zero.
Se alguma cena bater cota diária do ZeroGPU ou fila, faz fallback seguro para Ken Burns na imagem estática.
"""

from __future__ import annotations

import argparse
import json
import os
import shutil
import sys
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent
PREDICT_TIMEOUT_SEC = int(os.environ.get("HF_PREDICT_TIMEOUT", "420"))

DEFAULT_SPACES = [
    "zerogpu-aoti/wan2-2-fp8da-aoti-faster",
    "r3gm/wan2-2-fp8da-aoti-preview2",
    "prithivMLmods/Wan2.2-Fast",
]


def _extract_video_path(result: Any) -> Path | None:
    if isinstance(result, str) and Path(result).exists():
        return Path(result)
    if isinstance(result, dict):
        for key in ("video", "path", "url", "value"):
            val = result.get(key)
            found = _extract_video_path(val)
            if found:
                return found
    if isinstance(result, (list, tuple)):
        for item in result:
            found = _extract_video_path(item)
            if found:
                return found
    return None


def _call_zerogpu_space(space_id: str, img_path: Path, prompt: str, hf_token: str) -> Path | None:
    import inspect
    from gradio_client import Client, handle_file  # type: ignore

    sig = inspect.signature(Client.__init__)
    if "token" in sig.parameters:
        client = Client(space_id, token=hf_token)
    elif "hf_token" in sig.parameters:
        client = Client(space_id, hf_token=hf_token)
    else:
        client = Client(space_id)
    api = client.view_api(return_format="dict")
    named = api.get("named_endpoints", {})

    # Procura o endpoint principal de geração de vídeo (com parâmetro de imagem + prompt)
    target_ep = None
    target_params: list[dict[str, Any]] = []
    for ep_name, ep_info in named.items():
        params = ep_info.get("parameters", [])
        param_names = [str(p.get("parameter_name", "")).lower() for p in params]
        has_img = any("image" in n or "img" in n for n in param_names)
        has_prompt = any("prompt" in n for n in param_names)
        if has_img and has_prompt:
            target_ep = ep_name
            target_params = params
            break

    if not target_ep:
        raise RuntimeError(f"Endpoint image-to-video não encontrado em {space_id}: {list(named.keys())}")

    kwargs: dict[str, Any] = {}
    for p in target_params:
        pname = str(p.get("parameter_name", ""))
        low = pname.lower()
        if ("input_image" in low or low == "image" or ("image" in low and "last" not in low and "end" not in low)):
            kwargs[pname] = handle_file(str(img_path))
        elif "negative" in low:
            kwargs[pname] = "blurry, distorted, low quality, text artifacts, watermark"
        elif "prompt" in low:
            kwargs[pname] = prompt
        elif "duration" in low:
            kwargs[pname] = 3.5
        elif "step" in low:
            kwargs[pname] = 4
        elif p.get("parameter_has_default"):
            kwargs[pname] = p.get("parameter_default")

    # submit + timeout: fila do ZeroGPU pode travar o job do Actions por horas sem isso
    job = client.submit(api_name=target_ep, **kwargs)
    result = job.result(timeout=PREDICT_TIMEOUT_SEC)
    return _extract_video_path(result)


def _rel(path: str) -> str:
    """Normaliza caminhos do project.json para '/' (funciona em Windows e no Linux do Actions)."""
    return str(path).replace("\\", "/")


def resolve_asset(project_dir: Path, rel: str | None) -> Path | None:
    """Resolve caminho relativo primeiro na pasta do projeto e depois na raiz do repositório (compilados/biblioteca)."""
    if not rel:
        return None
    norm = _rel(rel)
    local = (project_dir / norm).resolve()
    if local.exists():
        return local
    shared = (REPO_ROOT / norm).resolve()
    if shared.exists():
        return shared
    return local


def select_animated_indices(scenes: list[dict[str, Any]], max_clips: int = 0) -> set[int]:
    """Define quais cenas (índices 0-based) devem ser animadas no ZeroGPU.
    - Se alguma cena declarar 'animate' (bool), respeita explicitamente animate=False e anima as demais (até max_clips se > 0).
    - Se nenhuma cena declarar 'animate' e max_clips > 0, seleciona até max_clips cenas intercaladas (começando pela cena 1).
    """
    n = len(scenes)
    if n == 0:
        return set()
    has_explicit = any(isinstance(s.get("animate"), bool) for s in scenes)
    if has_explicit:
        eligible = [i for i, s in enumerate(scenes) if s.get("animate") is not False]
        if max_clips > 0:
            eligible = eligible[:max_clips]
        return set(eligible)
    if max_clips <= 0 or max_clips >= n:
        return set(range(n))
    return {(i * n) // max_clips for i in range(max_clips)}


def animate_project(
    project_path: Path,
    out_project_path: Path,
    spaces: list[str],
    hf_token: str,
    max_clips: int = 0,
) -> int:
    data: dict[str, Any] = json.loads(project_path.read_text(encoding="utf-8"))
    project_dir = project_path.parent
    clips_dir = project_dir / "assets" / "animated"
    clips_dir.mkdir(parents=True, exist_ok=True)

    scenes = data.get("scenes", [])
    selected = select_animated_indices(scenes, max_clips=max_clips)
    animated_count = 0

    for idx, scene in enumerate(scenes, start=1):
        if (idx - 1) not in selected:
            print(f"[info] Cena {idx}: mantida com Ken Burns (animate=false ou fora do limite --max-clips).")
            continue
        existing_vid = resolve_asset(project_dir, scene.get("video"))
        if existing_vid and existing_vid.exists():
            animated_count += 1
            continue
        img_rel = scene.get("image")
        if not img_rel:
            continue
        img_path = resolve_asset(project_dir, img_rel)
        if not img_path or not img_path.exists():
            print(f"[aviso] Cena {idx}: imagem não encontrada ({img_rel}); pulando animação.", file=sys.stderr)
            continue

        out_clip = clips_dir / f"cena_{idx:02d}.mp4"
        if out_clip.exists() and out_clip.stat().st_size > 10_000:
            scene["video"] = out_clip.relative_to(project_dir).as_posix()
            animated_count += 1
            continue

        prompt = (
            scene.get("motion_prompt")
            or f"Smooth natural animation of this exact image, subtle cinematic camera motion, keep style and composition. {scene.get('visual_prompt', '')}"
        )

        success = False
        for space_id in spaces:
            print(f"[animate] Cena {idx}: tentando ZeroGPU Space gratuito '{space_id}'...")
            try:
                generated = _call_zerogpu_space(space_id, img_path, prompt, hf_token)
                if generated and generated.exists() and generated.stat().st_size > 10_000:
                    shutil.copy2(generated, out_clip)
                    scene["video"] = out_clip.relative_to(project_dir).as_posix()
                    animated_count += 1
                    success = True
                    print(f"[ok] Cena {idx} animada via {space_id} -> {out_clip.name}")
                    break
            except Exception as exc:
                print(f"[aviso] Space '{space_id}' falhou na cena {idx}: {exc}", file=sys.stderr)

        if not success:
            print(f"[aviso] Cena {idx} mantida com Ken Burns (fallback seguro).", file=sys.stderr)

    out_project_path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[ok] Animação ZeroGPU concluída: {animated_count}/{len(scenes)} cenas animadas (alvo={len(selected)}).")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Anima cenas via Hugging Face ZeroGPU Spaces gratuitos.")
    parser.add_argument("--project", required=True, help="Caminho do project.json original")
    parser.add_argument("--out-project", required=True, help="Caminho do project.json de saída com clipes .mp4")
    parser.add_argument(
        "--spaces",
        default=os.environ.get("HF_ZEROGPU_SPACES", ",".join(DEFAULT_SPACES)),
        help="Lista de Spaces separados por vírgula",
    )
    parser.add_argument(
        "--token-file",
        default="credentials/hf_token.txt",
        help="Arquivo local contendo o HF_TOKEN (fallback quando HF_TOKEN não está no ambiente)",
    )
    parser.add_argument(
        "--max-clips",
        type=int,
        default=0,
        help="Limite máximo de cenas animadas no ZeroGPU (0 = sem limite; intercala cenas se 'animate' não estiver definido)",
    )
    args = parser.parse_args()

    hf_token = os.environ.get("HF_TOKEN", "").strip()
    if not hf_token:
        tf = Path(args.token_file)
        if tf.exists():
            hf_token = tf.read_text(encoding="utf-8").strip()

    if not hf_token:
        print(f"[aviso] HF_TOKEN não definido (nem em {args.token_file}); mantendo imagens originais com Ken Burns.")
        Path(args.out_project).write_text(Path(args.project).read_text(encoding="utf-8"), encoding="utf-8")
        return 0

    spaces = [s.strip() for s in args.spaces.split(",") if s.strip()]
    return animate_project(
        Path(args.project).resolve(),
        Path(args.out_project).resolve(),
        spaces,
        hf_token,
        max_clips=max(0, args.max_clips),
    )


if __name__ == "__main__":
    raise SystemExit(main())


