"""Settings for the Ricks kit, read from .env (copy .env.example to .env and fill it in).

The kit reads nothing outside its own folder. Values already in the environment win over the file.
Secrets are never printed: use has_key() to check, get_key() only to send in a request.
"""
from __future__ import annotations

import os
from pathlib import Path

RICKS = Path(__file__).resolve().parents[1]
ENV_FILE = RICKS / ".env"


def _load() -> dict[str, str]:
    values: dict[str, str] = {}
    if not ENV_FILE.is_file():
        return values
    for raw in ENV_FILE.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        name, value = line.split("=", 1)
        values[name.strip()] = value.strip().strip('"').strip("'")
    return values


def setting(name: str, default: str = "") -> str:
    return os.environ.get(name) or _load().get(name, default)


def get_key() -> str:
    """The ElevenLabs API key; stops with a clear message when it is missing (the key itself is never shown)."""
    key = setting("ELEVENLABS_API_KEY")
    if not key:
        raise SystemExit(f"ELEVENLABS_API_KEY is not set: copy .env.example to {ENV_FILE} and fill it in")
    return key


def has_key() -> bool:
    return bool(setting("ELEVENLABS_API_KEY"))
