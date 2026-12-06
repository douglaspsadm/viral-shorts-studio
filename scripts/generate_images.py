#!/usr/bin/env python3
"""
Gerador automático de imagens ausentes de um project.json via Hugging Face ZeroGPU Spaces GRATUITOS
(gradio_client + HF_TOKEN). Não usa Inference Providers pagos (evita 402 Payment Required).
Pula cenas cuja imagem já exista no disco.
"""

from __future__ import annotations

import argparse
import inspect
import json
import os
import shutil
import sys
from pathlib import Path
from typing import Any

PREDICT_TIMEOUT_SEC = int(os.environ.get("HF_IMAGE_TIMEOUT", "180"))

DEFAULT_IMAGE_SPACES = [
    "black-forest-labs/FLUX.1-schnell",
    "evalstate/flux1_schnell",
    "multimodalart/FLUX.1-merged",
]

ASPECT_DIMS = {
    "9:16": (768, 1344),
    "16:9": (1344, 768),
}


def _extract_image_path(result: Any) -> Path | None:
    if isinstance(result, str) and Path(result).exists():
        return Path(result)
    if isinstance(result, dict):
        for key in ("path", "image", "url", "value"):
            found = _extract_image_path(result.get(key))
            if found:
                return found
    if isinstance(result, (list, tuple)):
        for item in result:
            found = _extract_image_path(item)
            if found:
                return found
    return None


def _call_zerogpu_image_space(space_id: str, prompt: str, width: int, height: int, hf_token: str) -> Path | None:
    from gradio_client import Client  # type: ignore

    sig = inspect.signature(Client.__init__)
    if "token" in sig.parameters:
        client = Client(space_id, token=hf_token)
    elif "hf_token" in sig.parameters:
        client = Client(space_id, hf_token=hf_token)
    else:
        client = Client(space_id)

    api = client.view_api(return_format="dict")
    named = api.get("named_endpoints", {})

    target_ep = None
    target_params: list[dict[str, Any]] = []
    for ep_name, ep_info in named.items():
        params = ep_info.get("parameters", [])
        names = [str(p.get("parameter_name", "")).lower() for p in params]
        if any("prompt" in n for n in names) and not any("video" in n for n in names):
            target_ep = ep_name
            target_params = params
            break

    if not target_ep:
        raise RuntimeError(f"Endpoint text-to-image não encontrado em {space_id}: {list(named.keys())}")

    kwargs: dict[str, Any] = {}
    for p in target_params:
        pname = str(p.get("parameter_name", ""))
        low = pname.lower()
        if "negative" in low:
            kwargs[pname] = "text, watermark, logo, blurry, low quality, glossy plastic"
        elif "prompt" in low:
            kwargs[pname] = prompt
        elif low == "width":
            kwargs[pname] = width
        elif low == "height":
            kwargs[pname] = height
        elif "randomize" in low:
            kwargs[pname] = True
        elif "step" in low:
            kwargs[pname] = 4
        elif p.get("parameter_has_default"):
            kwargs[pname] = p.get("parameter_default")

    job = client.submit(api_name=target_ep, **kwargs)
    result = job.result(timeout=PREDICT_TIMEOUT_SEC)
    return _extract_image_path(result)


def _save_as_target(src: Path, dst: Path) -> None:
    dst.parent.mkdir(parents=True, exist_ok=True)
    if src.suffix.lower() == dst.suffix.lower():
        shutil.copy2(src, dst)
        return
    try:
        from PIL import Image  # type: ignore

        with Image.open(src) as im:
            im.convert("RGB").save(dst, quality=92)
    except Exception:
        shutil.copy2(src, dst)


def generate_missing_images(
    project_path: Path,
    spaces: list[str],
    hf_token: str,
    dry_run: bool = False,
) -> int:
    data: dict[str, Any] = json.loads(project_path.read_text(encoding="utf-8"))
    project_dir = project_path.parent
    aspect = data.get("aspect") or "9:16"
    width, height = ASPECT_DIMS.get(aspect, ASPECT_DIMS["9:16"])

    scenes = data.get("scenes", [])
    missing_jobs: list[tuple[int, Path, str]] = []
    for idx, scene in enumerate(scenes, start=1):
        rel = scene.get("image")
        if not rel:
            continue
        target = (project_dir / str(rel).replace("\\", "/")).resolve()
        if target.exists() and target.stat().st_size > 10_000:
            continue
        prompt = str(scene.get("visual_prompt") or "").strip()
        if not prompt:
            print(f"[erro] Cena {idx} sem 'visual_prompt' para gerar {rel}", file=sys.stderr)
            return 1
        missing_jobs.append((idx, target, prompt))

    if dry_run:
        print(json.dumps({
            "ok": True,
            "dry_run": True,
            "aspect": aspect,
            "dimensions": [width, height],
            "missing_count": len(missing_jobs),
            "missing_scenes": [j[0] for j in missing_jobs],
        }, ensure_ascii=False, indent=2))
        return 0

    if not missing_jobs:
        print("[ok] Todas as imagens do projeto já existem; nada a gerar.")
        return 0

    generated_count = 0
    for idx, target, prompt in missing_jobs:
        ok = False
        for space_id in spaces:
            print(f"[image] Cena {idx}: gerando {width}x{height} via ZeroGPU Space '{space_id}'...")
            try:
                out_img = _call_zerogpu_image_space(space_id, prompt, width, height, hf_token)
                if out_img and out_img.exists() and out_img.stat().st_size > 10_000:
                    _save_as_target(out_img, target)
                    generated_count += 1
                    ok = True
                    print(f"[ok] Cena {idx} salva em {target.name} via {space_id}")
                    break
            except Exception as exc:
                print(f"[aviso] Space '{space_id}' falhou na cena {idx}: {exc}", file=sys.stderr)
        if not ok:
            print(f"[erro] Não foi possível gerar a imagem da cena {idx} em nenhum Space.", file=sys.stderr)
            return 2

    print(f"[ok] Imagens geradas: {generated_count}/{len(missing_jobs)} ({width}x{height}).")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Gera imagens ausentes de um project.json via Hugging Face ZeroGPU Spaces.")
    parser.add_argument("--project", required=True, help="Caminho do project.json")
    parser.add_argument(
        "--spaces",
        default=os.environ.get("HF_IMAGE_SPACES", ",".join(DEFAULT_IMAGE_SPACES)),
        help="Lista de Spaces text-to-image separados por vírgula",
    )
    parser.add_argument("--token-file", default="credentials/hf_token.txt", help="Fallback local para HF_TOKEN")
    parser.add_argument("--dry-run", action="store_true", help="Lista cenas sem imagem sem chamar a API")
    args = parser.parse_args()

    project_path = Path(args.project).resolve()
    if not project_path.exists():
        print(f"[erro] Arquivo não encontrado: {project_path}", file=sys.stderr)
        return 1

    if args.dry_run:
        return generate_missing_images(project_path, [], "", dry_run=True)

    hf_token = os.environ.get("HF_TOKEN", "").strip()
    if not hf_token:
        tf = Path(args.token_file)
        if tf.exists():
            hf_token = tf.read_text(encoding="utf-8").strip()
    if not hf_token:
        print(f"[erro] HF_TOKEN não definido (nem em {args.token_file}).", file=sys.stderr)
        return 1

    spaces = [s.strip() for s in args.spaces.split(",") if s.strip()]
    return generate_missing_images(project_path, spaces, hf_token, dry_run=False)


if __name__ == "__main__":
    raise SystemExit(main())
