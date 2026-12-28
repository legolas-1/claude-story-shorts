"""Time every spoken word of a video's voice and build its timeline.

    .venv/bin/python tools/words.py <video> [--fix "A sleep=>Asleep" ...]

Reads public/<video>/voice.wav and src/videos/<video>/script.txt, writes src/videos/<video>/words.json and
src/videos/<video>/timeline.ts (src/engine/tools/timeline.py). Uses faster-whisper small.en on the CPU, with
ffmpeg doing the decoding; the model is downloaded once into the Hugging Face cache.

Fixes: "12" ",000" is merged into "12,000" on its own. Each --fix "old=>new" replaces one word, or several words
in a row when old has spaces ("A sleep=>Asleep" joins Whisper's two words into one).
"""
from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
from pathlib import Path

import numpy as np

RICKS = Path(__file__).resolve().parents[1]
MODEL = os.environ.get("RICKS_WHISPER_MODEL", "small.en")   # e.g. base.en when small.en is not cached


def transcribe(audio: Path) -> list[dict]:
    from faster_whisper import WhisperModel   # slow import: only when needed
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(audio), "-f", "f32le", "-ac", "1", "-ar", "16000", "-"],
                         capture_output=True, check=True).stdout
    samples = np.frombuffer(raw, dtype=np.float32)
    try:   # the cached model first: the hub check can hang on a slow network
        model = WhisperModel(MODEL, device="cpu", compute_type="int8", local_files_only=True)
    except Exception:   # not cached yet (any error the hub raises): download it once
        model = WhisperModel(MODEL, device="cpu", compute_type="int8")
    segments, _ = model.transcribe(samples, word_timestamps=True, beam_size=5)
    return [{"w": w.word.strip(), "s": round(w.start, 2), "e": round(w.end, 2)} for s in segments for w in s.words]


def merge_numbers(words: list[dict]) -> list[dict]:
    out: list[dict] = []
    for w in words:
        if out and re.match(r"^[.,]\d", w["w"]) and re.search(r"\d$", out[-1]["w"]):
            out[-1] = {**out[-1], "w": out[-1]["w"] + w["w"], "e": w["e"]}
        else:
            out.append(dict(w))
    return out


def apply_fix(words: list[dict], old: str, new: str) -> tuple[list[dict], int]:
    parts, out, i, hits = old.split(), [], 0, 0
    while i < len(words):
        run = words[i:i + len(parts)]
        if len(run) == len(parts) and [w["w"] for w in run] == parts:
            out.append({"w": new, "s": run[0]["s"], "e": run[-1]["e"]})
            i, hits = i + len(parts), hits + 1
        else:
            out.append(words[i])
            i += 1
    return out, hits


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("video")
    ap.add_argument("--fix", action="append", default=[], help='"old=>new"; old may be several words')
    ap.add_argument("--keep", action="store_true", help="reuse words.json instead of listening again")
    a = ap.parse_args()
    vdir, voice = RICKS / "src/videos" / a.video, RICKS / "public" / a.video / "voice.wav"
    script, words_path = vdir / "script.txt", vdir / "words.json"
    for need in (vdir, voice, script):
        if not need.exists():
            raise SystemExit(f"missing {need.relative_to(RICKS)}")
    words = json.loads(words_path.read_text()) if a.keep and words_path.exists() else transcribe(voice)
    words = merge_numbers(words)
    for fix in a.fix:
        if "=>" not in fix:
            raise SystemExit(f'--fix needs "old=>new", got {fix!r}')
        old, new = fix.split("=>", 1)
        words, hits = apply_fix(words, old.strip(), new.strip())
        print(f"fix {old.strip()!r} => {new.strip()!r}: {hits}x")
    words_path.write_text(json.dumps(words))
    subprocess.run([sys.executable, str(RICKS / "src/engine/tools/timeline.py"), str(script), str(words_path),
                    str(voice), str(vdir / "timeline.ts")], check=True)
    print(f"{len(words)} words  {words_path.relative_to(RICKS)}  timeline.ts")
    print(" ".join(w["w"] for w in words))


if __name__ == "__main__":
    main()
