#!/usr/bin/env python3
"""
Resolvedor determinístico do próximo slot livre de publicação (UTC) e alternância 1:1.

Inspeciona `projects/*/upload.json` e `projects/*/facebook_upload.json` no diretório local
e (por padrão) nas branches remotas `refs/remotes/origin/*` para evitar colisões entre
PRs abertos e a `main`.

Slots fixos por canal (BRT = UTC-3):
  - Canal 1 (`roblox`):
    - Shorts (`9:16`, Seg–Sáb): 12h17 BRT (`15:17:00Z`) e 18h17 BRT (`21:17:00Z`)
    - Vídeo Longo (`16:9`, Domingo): 10h17 BRT (`13:17:00Z`)
  - Canal 2 (`curiosidades`):
    - Shorts (`9:16`, Seg–Sáb): 12h37 BRT (`15:37:00Z`) e 18h37 BRT (`21:37:00Z`)

Uso:
  python3 scripts/next_slot.py --aspect 9:16 --channel roblox
  python3 scripts/next_slot.py --aspect 9:16 --channel curiosidades --count 2 --json
  python3 scripts/next_slot.py --aspect 9:16 --channel roblox --validate-slot 2026-12-18T15:17:00Z
"""

from __future__ import annotations

import argparse
import json
import subprocess
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent
BRT = timezone(timedelta(hours=-3))
VALID_CHANNELS: tuple[str, ...] = ("roblox", "curiosidades")
SHORT_SLOTS_BRT: tuple[tuple[int, int], ...] = ((12, 17), (18, 17))
LONG_SLOTS_BRT: tuple[tuple[int, int], ...] = ((10, 17),)
CHANNEL_SLOTS_BRT: dict[str, dict[str, tuple[tuple[int, int], ...]]] = {
    "roblox": {
        "9:16": SHORT_SLOTS_BRT,
        "16:9": LONG_SLOTS_BRT,
    },
    "curiosidades": {
        "9:16": ((12, 37), (18, 37)),
        "16:9": ((10, 37),),
    },
}
DEFAULT_MIN_LEAD_MINUTES = 20
COLLISION_WINDOW_SEC = 7200
MAX_LOOKAHEAD_DAYS = 45


def parse_iso_utc(raw: str | None) -> datetime | None:
    if not raw or not isinstance(raw, str):
        return None
    text = raw.strip()
    if not text:
        return None
    try:
        dt = datetime.fromisoformat(text.replace("Z", "+00:00"))
    except ValueError:
        return None
    if dt.tzinfo is None:
        return None
    return dt.astimezone(timezone.utc)


def resolve_item_channel(item: dict[str, Any]) -> str:
    ch = str(item.get("channel") or "").strip().lower()
    if ch in VALID_CHANNELS:
        return ch
    low = str(item.get("slug") or "").strip().lower()
    if low.startswith(("roblox-", "especial-", "longo-roblox")):
        return "roblox"
    if low.startswith(("curiosidade-", "papercraft-", "longo-")) or "-curiosidade" in low:
        return "curiosidades"
    return "roblox"


def detect_niche(slug: str) -> str:
    low = slug.strip().lower()
    if low.startswith(("roblox-", "especial-", "longo-roblox")):
        return "roblox"
    if low.startswith(("curiosidade-", "papercraft-")) or "-curiosidade" in low:
        return "curiosidade"
    return "other"


def _run_git(repo_root: Path, args: list[str]) -> str | None:
    try:
        proc = subprocess.run(
            ["git", *args],
            cwd=repo_root,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=15,
        )
    except Exception:
        return None
    if proc.returncode != 0:
        return None
    return proc.stdout


def collect_uploads(repo_root: Path = REPO_ROOT, include_remote_refs: bool = True) -> list[dict[str, Any]]:
    records: list[dict[str, Any]] = []
    seen: set[tuple[str, str, str, str]] = set()

    def _add(slug: str, raw_text: str, source: str) -> None:
        try:
            data = json.loads(raw_text)
        except Exception:
            return
        if not isinstance(data, dict):
            return
        pub = str(data.get("publish_at") or "")
        up_at = str(data.get("uploaded_at") or "")
        vid = str(data.get("video_id") or "")
        key = (slug, pub, up_at, vid)
        if key in seen:
            return
        seen.add(key)
        records.append({
            "slug": slug,
            "channel": data.get("channel"),
            "source": source,
            "video_id": data.get("video_id"),
            "publish_at": data.get("publish_at"),
            "uploaded_at": data.get("uploaded_at"),
            "aspect": data.get("aspect"),
            "title": data.get("title"),
        })

    projects_dir = repo_root / "projects"
    if projects_dir.exists():
        for fname in ("upload.json", "facebook_upload.json"):
            for fpath in sorted(projects_dir.glob(f"*/{fname}")):
                try:
                    _add(fpath.parent.name, fpath.read_text(encoding="utf-8"), "local")
                except Exception:
                    continue

    if include_remote_refs:
        refs_out = _run_git(repo_root, ["for-each-ref", "--format=%(refname)", "refs/remotes/origin/"])
        if refs_out:
            for ref in [line.strip() for line in refs_out.splitlines() if line.strip()]:
                if ref.endswith("/HEAD"):
                    continue
                tree_out = _run_git(repo_root, ["ls-tree", "-r", "--name-only", ref, "--", "projects"])
                if not tree_out:
                    continue
                for rel_line in tree_out.splitlines():
                    rel_path = rel_line.strip()
                    parts = Path(rel_path).parts
                    if len(parts) == 3 and parts[0] == "projects" and parts[2] in ("upload.json", "facebook_upload.json"):
                        blob = _run_git(repo_root, ["show", f"{ref}:{rel_path}"])
                        if blob:
                            _add(parts[1], blob, ref)

    return records


def extract_occupied_datetimes(
    uploads: list[dict[str, Any]],
    channel: str | None = None,
) -> list[datetime]:
    occupied: list[datetime] = []
    filter_channel = channel if channel in VALID_CHANNELS else None
    for item in uploads:
        if filter_channel is not None and resolve_item_channel(item) != filter_channel:
            continue
        dt = parse_iso_utc(item.get("publish_at"))
        if dt is None:
            dt = parse_iso_utc(item.get("uploaded_at"))
        if dt is not None:
            occupied.append(dt)
    return occupied


def is_slot_occupied(
    slot_utc: datetime,
    occupied: list[datetime],
    window_sec: int = COLLISION_WINDOW_SEC,
) -> bool:
    for occ in occupied:
        if abs((slot_utc - occ).total_seconds()) <= window_sec:
            return True
    return False


def count_occupied_on_brt_date(occupied: list[datetime], target_date) -> int:
    return sum(1 for occ in occupied if occ.astimezone(BRT).date() == target_date)


def find_next_slots(
    aspect: str,
    now_utc: datetime,
    uploads: list[dict[str, Any]],
    count: int = 1,
    min_lead_minutes: int = DEFAULT_MIN_LEAD_MINUTES,
    max_days: int = MAX_LOOKAHEAD_DAYS,
    channel: str | None = None,
    max_per_day: int = 0,
) -> list[str]:
    if now_utc.tzinfo is None:
        now_utc = now_utc.replace(tzinfo=timezone.utc)
    else:
        now_utc = now_utc.astimezone(timezone.utc)

    target_channel = channel if channel in VALID_CHANNELS else None
    slot_map = CHANNEL_SLOTS_BRT[target_channel] if target_channel else {
        "9:16": SHORT_SLOTS_BRT,
        "16:9": LONG_SLOTS_BRT,
    }
    min_dt = now_utc + timedelta(minutes=min_lead_minutes)
    occupied = list(extract_occupied_datetimes(uploads, channel=target_channel))
    today_brt = now_utc.astimezone(BRT).date()
    results: list[str] = []

    for day_offset in range(0, max_days + 1):
        day_date = today_brt + timedelta(days=day_offset)
        wd = day_date.weekday()
        if aspect == "16:9":
            day_slots = slot_map["16:9"] if wd == 6 else ()
        else:
            day_slots = slot_map["9:16"] if wd in range(0, 6) else ()

        for hour, minute in day_slots:
            if max_per_day > 0 and count_occupied_on_brt_date(occupied, day_date) >= max_per_day:
                break
            cand_brt = datetime(day_date.year, day_date.month, day_date.day, hour, minute, tzinfo=BRT)
            cand_utc = cand_brt.astimezone(timezone.utc)
            if cand_utc < min_dt:
                continue
            if is_slot_occupied(cand_utc, occupied):
                continue
            results.append(cand_utc.strftime("%Y-%m-%dT%H:%M:%SZ"))
            occupied.append(cand_utc)
            if len(results) >= count:
                return results

    if not results:
        raise RuntimeError(
            f"Nenhum slot livre encontrado para channel={target_channel or 'roblox'} aspect={aspect} nos próximos {max_days} dias."
        )
    return results


def resolve_slot(
    aspect: str,
    now_utc: datetime,
    uploads: list[dict[str, Any]],
    requested: str | None = None,
    min_lead_minutes: int = DEFAULT_MIN_LEAD_MINUTES,
    channel: str | None = None,
    max_per_day: int = 0,
) -> tuple[str, str | None]:
    if now_utc.tzinfo is None:
        now_utc = now_utc.replace(tzinfo=timezone.utc)
    else:
        now_utc = now_utc.astimezone(timezone.utc)

    if requested and requested.strip():
        req_str = requested.strip()
        req_dt = parse_iso_utc(req_str)
        if req_dt is None:
            fallback = find_next_slots(
                aspect, now_utc, uploads, count=1, min_lead_minutes=min_lead_minutes, channel=channel, max_per_day=max_per_day
            )[0]
            return fallback, f"Slot solicitado inválido ({req_str!r}); reagendado automaticamente para {fallback}."
        if (req_dt - now_utc) < timedelta(minutes=min_lead_minutes):
            fallback = find_next_slots(
                aspect, now_utc, uploads, count=1, min_lead_minutes=min_lead_minutes, channel=channel, max_per_day=max_per_day
            )[0]
            return fallback, (
                f"Slot solicitado ({req_str}) tem menos de {min_lead_minutes} min de antecedência ou está no passado; "
                f"reagendado automaticamente para {fallback}."
            )
        occupied = extract_occupied_datetimes(uploads, channel=channel)
        if is_slot_occupied(req_dt, occupied):
            fallback = find_next_slots(
                aspect, now_utc, uploads, count=1, min_lead_minutes=min_lead_minutes, channel=channel, max_per_day=max_per_day
            )[0]
            return fallback, f"Slot solicitado ({req_str}) já está ocupado (±2h); reagendado automaticamente para {fallback}."
        if max_per_day > 0 and count_occupied_on_brt_date(occupied, req_dt.astimezone(BRT).date()) >= max_per_day:
            fallback = find_next_slots(
                aspect, now_utc, uploads, count=1, min_lead_minutes=min_lead_minutes, channel=channel, max_per_day=max_per_day
            )[0]
            return fallback, f"Dia {req_dt.astimezone(BRT).date()} já atingiu o teto de {max_per_day}/dia; reagendado automaticamente para {fallback}."
        return req_dt.strftime("%Y-%m-%dT%H:%M:%SZ"), None

    return (
        find_next_slots(aspect, now_utc, uploads, count=1, min_lead_minutes=min_lead_minutes, channel=channel, max_per_day=max_per_day)[0],
        None,
    )


def recommend_next_niche(uploads: list[dict[str, Any]]) -> dict[str, Any]:
    latest_dt: datetime | None = None
    latest_item: dict[str, Any] | None = None

    for item in uploads:
        slug = str(item.get("slug") or "")
        low = slug.lower()
        if low.startswith(("especial-", "longo-")) or item.get("aspect") == "16:9":
            continue
        niche = detect_niche(slug)
        if niche not in ("roblox", "curiosidade"):
            continue
        dt = parse_iso_utc(item.get("publish_at")) or parse_iso_utc(item.get("uploaded_at"))
        if dt is None:
            continue
        if latest_dt is None or dt > latest_dt:
            latest_dt = dt
            latest_item = {
                "slug": slug,
                "niche": niche,
                "scheduled_or_uploaded_at": dt.strftime("%Y-%m-%dT%H:%M:%SZ"),
                "source": item.get("source"),
            }

    if latest_item is None:
        return {"last_short": None, "recommended_next_niche": "curiosidade"}

    next_niche = "roblox" if latest_item["niche"] == "curiosidade" else "curiosidade"
    return {"last_short": latest_item, "recommended_next_niche": next_niche}


def main() -> int:
    parser = argparse.ArgumentParser(description="Calcula o próximo slot livre de publicação (UTC) por canal.")
    parser.add_argument("--aspect", choices=["9:16", "16:9"], default="9:16")
    parser.add_argument(
        "--channel",
        choices=list(VALID_CHANNELS),
        default=None,
        help="Canal alvo: roblox (:17) ou curiosidades (:37)",
    )
    parser.add_argument("--count", type=int, default=1, help="Quantidade de slots livres a retornar (padrão 1)")
    parser.add_argument("--max-per-day", type=int, default=0, help="Limite máximo de vídeos por dia BRT no canal (0 = sem limite extra; 1 = 1 vídeo/dia)")
    parser.add_argument("--min-lead-minutes", type=int, default=DEFAULT_MIN_LEAD_MINUTES)
    parser.add_argument("--now", default=None, help="Timestamp UTC de referência (ISO-8601, para testes)")
    parser.add_argument("--validate-slot", default=None, help="Valida slot solicitado ou faz fallback automático")
    parser.add_argument("--no-remote-refs", action="store_true", help="Não lê branches remotas refs/remotes/origin/*")
    parser.add_argument("--repo-root", default=str(REPO_ROOT))
    parser.add_argument("--json", action="store_true", help="Imprime diagnóstico completo em JSON")
    args = parser.parse_args()

    now_utc = parse_iso_utc(args.now) if args.now else datetime.now(timezone.utc)
    if now_utc is None:
        print(f"[erro] --now inválido: {args.now}", file=sys.stderr)
        return 2

    repo_root = Path(args.repo_root).resolve()
    uploads = collect_uploads(repo_root, include_remote_refs=not args.no_remote_refs)
    count = max(1, args.count)
    max_per_day = max(0, args.max_per_day)

    fallback_reason: str | None = None
    if args.validate_slot:
        resolved, fallback_reason = resolve_slot(
            args.aspect,
            now_utc,
            uploads,
            requested=args.validate_slot,
            min_lead_minutes=args.min_lead_minutes,
            channel=args.channel,
            max_per_day=max_per_day,
        )
        slots = [resolved]
        if fallback_reason and not args.json:
            print(f"[aviso] {fallback_reason}", file=sys.stderr)
    else:
        slots = find_next_slots(
            args.aspect,
            now_utc,
            uploads,
            count=count,
            min_lead_minutes=args.min_lead_minutes,
            channel=args.channel,
            max_per_day=max_per_day,
        )

    if args.json:
        niche_info = recommend_next_niche(uploads)
        future_occupied = sorted(
            {
                dt.strftime("%Y-%m-%dT%H:%M:%SZ")
                for dt in extract_occupied_datetimes(uploads, channel=args.channel)
                if dt >= now_utc - timedelta(hours=2)
            }
        )
        payload = {
            "ok": True,
            "channel": args.channel or "roblox",
            "aspect": args.aspect,
            "next_slot": slots[0],
            "next_slots": slots,
            "fallback_reason": fallback_reason,
            "last_short": niche_info["last_short"],
            "recommended_next_niche": niche_info["recommended_next_niche"],
            "occupied_future_slots": future_occupied,
        }
        print(json.dumps(payload, ensure_ascii=False, indent=2))
    else:
        print("\n".join(slots))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
