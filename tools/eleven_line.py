"""Record one short line with ElevenLabs (expressive models follow [tags]).

Run from ricks/; the key comes from .env (tools/ricks_env.py) and is never printed:
  .venv/bin/python tools/eleven_line.py "<text>" <out.mp3> <voice_id> [model] [stability]

Defaults: model eleven_v4, stability 0.0 (the most expressive setting). Pitch and pace are never changed afterwards.
"""
from __future__ import annotations

import sys
from pathlib import Path

import httpx

sys.path.insert(0, str(Path(__file__).resolve().parent))
from ricks_env import get_key  # noqa: E402

URL = "https://api.elevenlabs.io/v1/text-to-speech/{voice}?output_format=mp3_44100_192"
TIMEOUT = 120


def record(text: str, voice: str, model: str, stability: float) -> bytes:
    key = get_key()
    body = {"text": text, "model_id": model, "voice_settings": {"stability": stability}}
    resp = httpx.post(URL.format(voice=voice), json=body, timeout=TIMEOUT,
                      headers={"xi-api-key": key, "Accept": "audio/mpeg"})
    if resp.status_code != 200 or not resp.content:
        raise SystemExit(f"ElevenLabs answered {resp.status_code}: {resp.text[:400]}")
    return resp.content


def main() -> None:
    if len(sys.argv) < 4:
        raise SystemExit(__doc__)
    text, out, voice = sys.argv[1], Path(sys.argv[2]), sys.argv[3]
    model = sys.argv[4] if len(sys.argv) > 4 else "eleven_v4"
    stability = float(sys.argv[5]) if len(sys.argv) > 5 else 0.0
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(record(text, voice, model, stability))
    print(f"{out}  {len(text)} characters")


if __name__ == "__main__":
    main()
