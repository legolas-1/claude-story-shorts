"""Record a reference Shorts script (or one line) with ElevenLabs.

The leading [shot] tag of each script line is dropped. Delivery tags such as [excited] are kept for Eleven v3/v4,
which follow them, and removed for other models, which would read them aloud.

Run from ricks/; the key comes from .env (tools/ricks_env.py) and is never printed:
  .venv/bin/python tools/eleven_voice.py --script <script.txt> --out <out.mp3> [--model eleven_v4]
  .venv/bin/python tools/eleven_voice.py --text "[excited] Hello" --out <out.mp3>

Pitch and pace are never changed afterwards; energy is set here, at the source.
"""
from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

import httpx

sys.path.insert(0, str(Path(__file__).resolve().parent))
from ricks_env import get_key  # noqa: E402

LIAM = "VCgLBmBjldJmfphyB8sZ"
TAGGED_MODELS = ("eleven_v3", "eleven_v4")
URL = "https://api.elevenlabs.io/v1/text-to-speech/{voice}?output_format=mp3_44100_192"
TIMEOUT = 180
SHOT_TAG = re.compile(r"^\[[^\]]+\]\s*")
ANY_TAG = re.compile(r"\[[^\]]*\]\s*")


def script_text(path: Path) -> str:
    lines = [SHOT_TAG.sub("", ln).strip() for ln in path.read_text().splitlines()]
    return " ".join(ln for ln in lines if ln)


def sendable(text: str, model: str) -> str:
    return text if model in TAGGED_MODELS else ANY_TAG.sub("", text).strip()


def record(text: str, voice: str, model: str, settings: dict[str, float | bool]) -> bytes:
    key = get_key()
    body = {"text": text, "model_id": model, "voice_settings": settings}
    resp = httpx.post(URL.format(voice=voice), json=body, timeout=TIMEOUT,
                      headers={"xi-api-key": key, "Accept": "audio/mpeg"})
    if resp.status_code != 200 or not resp.content:
        raise SystemExit(f"ElevenLabs answered {resp.status_code}: {resp.text[:400]}")
    return resp.content


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    src = ap.add_mutually_exclusive_group(required=True)
    src.add_argument("--script", type=Path)
    src.add_argument("--text")
    ap.add_argument("--out", type=Path, required=True)
    ap.add_argument("--voice", default=LIAM)
    ap.add_argument("--model", default="eleven_multilingual_v2")
    ap.add_argument("--stability", type=float, default=0.45)
    ap.add_argument("--style", type=float, default=0.3)
    ap.add_argument("--similarity", type=float, default=0.75)
    ap.add_argument("--speed", type=float, default=1.0, help="ElevenLabs speed setting, 0.7-1.2")
    a = ap.parse_args()
    raw = script_text(a.script) if a.script else a.text
    text = sendable(raw, a.model)
    settings = {"stability": a.stability, "similarity_boost": a.similarity, "style": a.style, "use_speaker_boost": True, "speed": a.speed}
    a.out.write_bytes(record(text, a.voice, a.model, settings))
    print(f"{a.out}  {len(text)} characters  {a.model}")


if __name__ == "__main__":
    main()
