"""The Sound step (kit-docs 32, process step 7): the voice on top, a music bed 27 LU under it with
ducking, recorded effects only on their events, and the whole mix at the Shorts loudness.

    .venv/bin/python tools/sound.py options <video> <label> [--under 27]   2-3 mixes to listen to first
    .venv/bin/python tools/sound.py final <video> <label> <option> [--picture FILE]   the picked mix on the picture
    .venv/bin/python tools/sound.py measure <file>                         integrated loudness and true peak
    .venv/bin/python tools/sound.py review <video> <label> [--picture FILE] [--start S]
                                             the voice and the effects, no music, on the render the user reviews

- The voice (public/<video>/voice.wav) is never changed: no pitch, no pace, no filter; only the one gain of the whole
  mix (the user's rule, 2026-12-06).
- Music: a track from music/ (your own files; see music/README.md), looped to the voice, UNDER LU
  under the voice while it speaks and PAUSE_LIFT dB higher in pauses of PAUSE_MIN s or more, faded in and out.
- Effects: the production table's `sfx` on its word (production.json), a whoosh on every camera whip and a low hit on
  every strong camera kick (out/<video>_events.json, written by ./ricks check), from the recorded no-credit Mixkit
  files in sfx/ only (your own; see sfx/README.md), each FX_UNDER dB under the voice.
- The mix: TARGET_LUFS integrated, true peak at most CEILING_DBTP, 48 kHz stereo (measured with ffmpeg's ebur128).
- Options: each library track at UNDER, and the first track UNDER_LOUDER LU under (a louder bed), as
  out/<video>_<label>_mix<k>.wav with out/<video>_<label>_sound.json. `final` puts the picked mix on the full-size
  picture (out/<video>_<label>full.mp4 when it exists) as out/<video>_<label>_final.mp4, the file Upload uses.
- Review (kit-docs 44 H3: every clip shown to the user has the voice and the effects): `review` lays the voice and
  the same effects, with no music, on out/<video>_<label>.mp4 in place (the picture is copied, never re-encoded) and
  writes out/<video>_<label>_review_sound.json. --picture names another clip and --start the second of the voice
  that clip begins at (a chunk of the video). The music is picked later, from `options`, by the user.
numpy and ffmpeg only.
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
ROOT = RICKS.parent
MUSIC = RICKS / "music"
SFX = RICKS / "sfx"
SR = 48000
UNDER = 27.0                 # LU the music sits under the voice while it speaks (the user's pick, 2026-12-16; was 30)
UNDER_LOUDER = 24.0          # the louder option (the dossier bed the user picked sat 18.5 under)
PAUSE_LIFT = 6.0             # dB the bed comes up in pauses (the user's pick for the dossier, 2026-12-06)
PAUSE_MIN = 1.0              # seconds of silence that count as a pause
WORD_GAP = 0.5               # words closer than this are one spoken stretch
RAMP = 0.25                  # seconds of each lift and dip
FADE_IN, FADE_OUT, TAIL = 0.5, 1.5, 1.5
FX_UNDER = 16.0              # dB an effect's loudest 400 ms sits under the voice's speech level
FX_MAX = 3.0                 # seconds an effect may last
KICK_HIT = 1.0               # camera kicks this strong or stronger get the low hit
NEAR = 0.3                   # seconds: an auto effect this close to a table effect is skipped
AUTO = {"whip": "air_woosh", "kick": "deep_hit"}
TARGET_LUFS = -14.0
CEILING_DBTP = -1.0
LIMIT = 0.841                # alimiter ceiling, -1.5 dBFS sample peak, leaves room for the true peak
AUDIO = (".mp3", ".wav", ".m4a", ".flac", ".ogg", ".aac")


class SoundError(RuntimeError):
    pass


def _run(args: list[str], data: bytes | None = None) -> subprocess.CompletedProcess:
    done = subprocess.run(args, input=data, capture_output=True, check=False)
    if done.returncode != 0:
        raise SoundError(f"{args[0]} failed: {done.stderr.decode(errors='ignore').strip()[-400:]}")
    return done


def read(path: Path) -> np.ndarray:
    """Any audio file as float32 stereo at SR, shape (n, 2)."""
    raw = _run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"]).stdout
    return np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).astype(np.float64)


def loudness(x: np.ndarray) -> tuple[float, float]:
    """(integrated LUFS, true peak dBTP) of float stereo audio, by ffmpeg's ebur128 (BS.1770)."""
    log = _run(["ffmpeg", "-hide_banner", "-nostats", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-",
                "-af", "ebur128=peak=true", "-f", "null", "-"], data=x.astype(np.float32).tobytes()).stderr.decode()
    lufs = re.findall(r"I:\s+(-?[\d.]+|-inf) LUFS", log)
    peak = re.findall(r"Peak:\s+(-?[\d.]+|-inf) dBFS", log)
    if not lufs:
        raise SoundError(f"no loudness in ffmpeg's answer: {log[-300:]}")
    as_float = lambda v: float("-inf") if v == "-inf" else float(v)
    return as_float(lufs[-1]), as_float(peak[-1]) if peak else float("-inf")


def db(v: float) -> float:
    return 10 ** (v / 20)


def speech_spans(words: list[dict]) -> list[tuple[float, float]]:
    """Spoken stretches: words closer than WORD_GAP joined."""
    spans: list[list[float]] = []
    for w in words:
        s, e = float(w["s"]), float(w["e"])
        if spans and s - spans[-1][1] < WORD_GAP:
            spans[-1][1] = max(spans[-1][1], e)
        else:
            spans.append([s, e])
    return [(a, b) for a, b in spans]


def bed_envelope(n: int, words: list[dict], lift_db: float = PAUSE_LIFT) -> np.ndarray:
    """The music's gain per sample (1 = the base level): lifted lift_db in pauses of PAUSE_MIN s or more (before the
    first word, between stretches and after the last), ramps of RAMP s, faded in and out."""
    lifted = np.ones(n, dtype=bool)
    for a, b in speech_spans(words):
        lifted[int(max(0, a - 0.15) * SR): int((b + 0.15) * SR)] = False
    # a pause shorter than PAUSE_MIN stays at the base level
    edges = np.flatnonzero(np.diff(np.concatenate([[0], lifted.view(np.int8), [0]])))
    for a, b in zip(edges[::2], edges[1::2]):
        if (b - a) / SR < PAUSE_MIN:
            lifted[a:b] = False
    target = np.where(lifted, db(lift_db), 1.0)
    k = max(1, int(RAMP * SR))
    smooth = np.convolve(np.pad(target, (k // 2, k - k // 2 - 1), mode="edge"), np.ones(k) / k, mode="valid")
    fade = np.ones(n)
    fi, fo = int(FADE_IN * SR), int(FADE_OUT * SR)
    fade[:fi] = np.linspace(0, 1, fi) if fi else 1
    fade[n - fo:] = np.linspace(1, 0, fo) if fo else 1
    return smooth * fade


def loop_to(x: np.ndarray, n: int) -> np.ndarray:
    reps = int(np.ceil(n / max(1, len(x))))
    return np.tile(x, (reps, 1))[:n]


def peak_window_db(x: np.ndarray, win: float = 0.4) -> float:
    """RMS level (dBFS) of the loudest `win` seconds."""
    mono = (x ** 2).mean(axis=1)
    k = max(1, int(win * SR))
    if len(mono) < k:
        return 10 * np.log10(mono.mean() + 1e-12)
    c = np.concatenate([[0], np.cumsum(mono)])
    return float(10 * np.log10(((c[k:] - c[:-k]) / k).max() + 1e-12))


def speech_db(voice: np.ndarray, words: list[dict]) -> float:
    """RMS level (dBFS) of the voice while it speaks."""
    mask = np.zeros(len(voice), dtype=bool)
    for a, b in speech_spans(words):
        mask[int(a * SR): int(b * SR)] = True
    part = voice[mask] if mask.any() else voice
    return float(10 * np.log10((part ** 2).mean() + 1e-12))


def events(video: str, table: list[dict] | None = None) -> list[dict]:
    """[{t, sfx, why}] in time order: the production table's sounds, then the whips and strong kicks of
    out/<video>_events.json that no table sound is near."""
    rows = table if table is not None else _table_times(video)
    found = [{"t": float(r["t"]), "sfx": r["sfx"], "why": f'[{r["beat"]}] "{r["on"]}"'} for r in rows if r.get("sfx")]
    path = RICKS / "out" / f"{video}_events.json"
    try:
        ev = json.loads(path.read_text()) if path.is_file() and path.read_text().strip() else {}
    except ValueError:
        ev = {}
    whips = sorted(float(t) for t in ev.get("whips", []))
    merge = float(os.environ.get("RICKS_WHIP_MERGE", "0") or 0)   # opt-in (video 21): one woosh per run of whip marks
    if merge > 0:
        runs: list[list[float]] = []
        for t in whips:
            if runs and t - runs[-1][-1] < merge:
                runs[-1].append(t)
            else:
                runs.append([t])
        whips = [r[-1] for r in runs]
    auto = [{"t": t, "sfx": AUTO["whip"], "why": "camera whip"} for t in whips]
    auto += [{"t": float(k["t"]), "sfx": AUTO["kick"], "why": "camera kick"} for k in ev.get("kicks", [])
             if float(k.get("a", 0)) >= KICK_HIT]
    taken = [e["t"] for e in found]
    found += [e for e in auto if all(abs(e["t"] - t) > NEAR for t in taken)]
    return sorted(found, key=lambda e: e["t"])


def _table_times(video: str) -> list[dict]:
    done = subprocess.run([sys.executable, str(RICKS / "tools" / "production.py"), "times", video],
                          capture_output=True, text=True, check=False)
    try:
        return json.loads(done.stdout) if done.returncode == 0 else []
    except ValueError:
        return []


def effects_track(n: int, evs: list[dict], level_db: float) -> tuple[np.ndarray, list[dict]]:
    """All effects placed on their times, each at level_db for its loudest 400 ms; the ones placed."""
    out, placed = np.zeros((n, 2)), []
    for e in evs:
        path = SFX / f"{e['sfx']}.wav"
        if not path.is_file():   # no effects ship with the kit: a missing one is skipped, never guessed
            print(f"SOUND: no {path.name} in {SFX.name}/ (see sfx/README.md): effect skipped", file=sys.stderr)
            continue
        x = read(path)[: int(FX_MAX * SR)]
        fade = min(len(x), int(0.05 * SR))
        if fade:
            x[-fade:] *= np.linspace(1, 0, fade)[:, None]
        x *= db(level_db - peak_window_db(x))
        i = int(max(0.0, e["t"]) * SR)
        if i >= n:
            continue
        j = min(n, i + len(x))
        out[i:j] += x[: j - i]
        placed.append({**e, "t": round(e["t"], 2)})
    return out, placed


def master(mix: np.ndarray, gain: float | None = None) -> np.ndarray:
    """The mix at TARGET_LUFS with its peaks limited (ffmpeg alimiter), as float stereo. `gain` (dB) replaces the
    measured one: a clip of the video gets the gain of the whole voice, so every clip sits at one level."""
    if gain is None:
        lufs, _ = loudness(mix)
        gain = TARGET_LUFS - lufs if np.isfinite(lufs) else 0.0
    raw = _run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-af",
                f"volume={gain:.3f}dB,alimiter=limit={LIMIT}:attack=5:release=50:level=0", "-f", "f32le", "-"],
               data=mix.astype(np.float32).tobytes()).stdout
    return np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).astype(np.float64)


def write_wav(path: Path, x: np.ndarray) -> None:
    _run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "pcm_s16le",
          str(path)], data=x.astype(np.float32).tobytes())


def tracks() -> list[Path]:
    return sorted(p for p in MUSIC.glob("*") if p.suffix.lower() in AUDIO) if MUSIC.is_dir() else []


def plan(under: float) -> list[dict]:
    """The options: each track at `under`, and the first track at the louder level."""
    found = tracks()
    if not found:
        raise SoundError(f"no music in {MUSIC}: add a YouTube Audio Library track (no credit) and its README row")
    # opt-in (video 21): RICKS_MUSIC_TRACKS="a,b" picks the option tracks by file stem, in order;
    # RICKS_THIRD_UNDER sets the third option's level (LU under) instead of the louder bed. Defaults unchanged.
    pick = [s.strip() for s in os.environ.get("RICKS_MUSIC_TRACKS", "").split(",") if s.strip()]
    if pick:
        by_stem = {p.stem: p for p in found}
        missing = [s for s in pick if s not in by_stem]
        if missing:
            raise SoundError(f"RICKS_MUSIC_TRACKS names tracks not in {MUSIC}: {', '.join(missing)}")
        found = [by_stem[s] for s in pick]
    opts = [{"track": t, "under": under} for t in found[:2]]
    louder = UNDER_LOUDER if under > UNDER_LOUDER else under - 6     # always a louder bed than `under`
    third = float(os.environ["RICKS_THIRD_UNDER"]) if os.environ.get("RICKS_THIRD_UNDER") else louder
    return [*opts, {"track": found[0], "under": third}]


def mix_one(voice: np.ndarray, words: list[dict], track: Path, under: float, fx: np.ndarray) -> tuple[np.ndarray, dict]:
    n = len(fx)
    v = np.zeros((n, 2))
    v[: len(voice)] = voice[:n]
    v_lufs, _ = loudness(v)
    music = loop_to(read(track), n)
    m_lufs, _ = loudness(music)
    bed = music * db(v_lufs - under - m_lufs) * bed_envelope(n, words)[:, None]
    out = master(v + bed + fx)
    lufs, tp = loudness(out)
    gap = v_lufs - loudness(bed)[0]
    return out, {"lufs": round(lufs, 1), "true_peak": round(tp, 1), "music_under": round(gap, 1)}


def options(video: str, label: str, under: float = UNDER) -> dict:
    voice_path = RICKS / "public" / video / "voice.wav"
    words_path = RICKS / "src" / "videos" / video / "words.json"
    if not voice_path.is_file() or not words_path.is_file():
        raise SoundError(f"{video} has no voice.wav and words.json yet (./ricks voice, ./ricks words)")
    voice, words = read(voice_path), json.loads(words_path.read_text())
    n = len(voice) + int(TAIL * SR)
    v_db = speech_db(voice, words)
    fx, placed = effects_track(n, events(video), v_db - FX_UNDER)
    made = []
    for k, opt in enumerate(plan(under), 1):
        out, measured = mix_one(voice, words, opt["track"], opt["under"], fx)
        path = RICKS / "out" / f"{video}_{label}_mix{k}.wav"
        write_wav(path, out)
        made.append({"option": k, "track": opt["track"].name, "under": opt["under"], "file": path.name, **measured})
    report = {"video": video, "label": label, "target_lufs": TARGET_LUFS, "ceiling_dbtp": CEILING_DBTP,
              "effects": placed, "options": made}
    (RICKS / "out" / f"{video}_{label}_sound.json").write_text(json.dumps(report, indent=1) + "\n")
    return report


def problems(report: dict) -> list[str]:
    """What breaks the sound rules in an options report: loudness off target, true peak over the ceiling, music not
    about `under` LU under the voice (2 LU of room)."""
    found = []
    for o in report.get("options", []):
        k = o["option"]
        if abs(o["lufs"] - TARGET_LUFS) > 1.0:
            found.append(f"option {k}: {o['lufs']} LUFS, want {TARGET_LUFS} +-1")
        if o["true_peak"] > CEILING_DBTP + 0.05:
            found.append(f"option {k}: true peak {o['true_peak']} dBTP, want <= {CEILING_DBTP}")
        if abs(o["music_under"] - o["under"]) > 2.0:
            found.append(f"option {k}: music {o['music_under']} LU under the voice, want about {o['under']}")
    return found


def final(video: str, label: str, option: int, picture: Path | None = None) -> Path:
    """The picked mix on the picture: out/<video>_<label>_final.mp4 (video stream copied, never re-encoded)."""
    mix = RICKS / "out" / f"{video}_{label}_mix{option}.wav"
    if not mix.is_file():
        raise SoundError(f"no option {option}: run sound.py options {video} {label} first")
    full = RICKS / "out" / f"{video}_{label}full.mp4"
    pic = picture or (full if full.is_file() else RICKS / "out" / f"{video}_{label}.mp4")
    if not pic.is_file():
        raise SoundError(f"no picture {pic.name}")
    dst = RICKS / "out" / f"{video}_{label}_final.mp4"
    _run(["ffmpeg", "-v", "error", "-y", "-i", str(pic), "-i", str(mix), "-map", "0:v", "-map", "1:a", "-c:v", "copy",
          "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", str(dst)])
    return dst


def picture_seconds(path: Path) -> float:
    """Seconds of the picture stream itself; the file's length only when the stream does not say (a longer sound
    track must not stretch the clip)."""
    for entry in ("stream=duration", "format=duration"):
        said = _run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", entry, "-of", "csv=p=0",
                     str(path)]).stdout.decode().strip()
        try:
            seconds = float(said.splitlines()[0].strip(","))
        except (ValueError, IndexError):
            continue
        if seconds > 0:
            return seconds
    raise SoundError(f"{path.name} has no picture ffprobe can read")


def clip_events(evs: list[dict], start: float, seconds: float) -> list[dict]:
    """The effects that begin inside a clip of `seconds` that starts at `start` s of the video, on the clip's clock."""
    return [{**e, "t": float(e["t"]) - start} for e in evs if start <= float(e["t"]) < start + seconds]


def review_mix(voice: np.ndarray, words: list[dict], evs: list[dict], start: float, seconds: float) -> tuple[np.ndarray, list[dict]]:
    """The voice and the effects of one clip, no music: (the mix, the effects placed). The voice is cut to the clip and
    gets the one gain of the whole voice; nothing else about it changes."""
    n, a = int(round(seconds * SR)), int(round(start * SR))
    v = np.zeros((n, 2))
    part = voice[a: a + n]
    v[: len(part)] = part
    fx, placed = effects_track(n, clip_events(evs, start, seconds), speech_db(voice, words) - FX_UNDER)
    whole, _ = loudness(voice)
    return master(v + fx, TARGET_LUFS - whole if np.isfinite(whole) else 0.0), placed


def review(video: str, label: str, picture: Path | None = None, start: float = 0.0) -> dict:
    """The voice and the effects on the review render, in place (the picture stream is copied): the report."""
    voice_path = RICKS / "public" / video / "voice.wav"
    words_path = RICKS / "src" / "videos" / video / "words.json"
    if not voice_path.is_file() or not words_path.is_file():
        raise SoundError(f"{video} has no voice.wav and words.json yet (./ricks voice, ./ricks words)")
    pic = picture or RICKS / "out" / f"{video}_{label}.mp4"
    if not pic.is_file():
        raise SoundError(f"no picture {pic.name}")
    if start < 0:
        raise SoundError("--start is 0 or more seconds")
    seconds, voice = picture_seconds(pic), read(voice_path)
    if start >= len(voice) / SR:
        raise SoundError(f"--start {start:g} s is past the end of the voice ({len(voice) / SR:.1f} s): the clip would be silent")
    mix, placed = review_mix(voice, json.loads(words_path.read_text()), events(video), start, seconds)
    lufs, tp = loudness(mix)
    own = f".review{os.getpid()}"       # this run's own scratch names: a stopped run that lives on cannot swap its half-made file in
    wav, tmp = pic.with_name(pic.stem + own + ".wav"), pic.with_name(pic.stem + own + ".tmp.mp4")
    try:
        write_wav(wav, mix)
        _run(["ffmpeg", "-v", "error", "-y", "-i", str(pic), "-i", str(wav), "-map", "0:v", "-map", "1:a", "-c:v", "copy",
              "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", str(tmp)])
        os.replace(tmp, pic)
    finally:
        for left in (wav, tmp):
            left.unlink(missing_ok=True)
    report = {"video": video, "label": label, "picture": pic.name, "start": round(start, 2), "seconds": round(seconds, 2),
              "music": None, "lufs": round(lufs, 1) if np.isfinite(lufs) else None, "true_peak": round(tp, 1) if np.isfinite(tp) else None,
              "effects": placed}
    (RICKS / "out" / f"{video}_{label}_review_sound.json").write_text(json.dumps(report, indent=1) + "\n")
    return report


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    o = sub.add_parser("options")
    o.add_argument("video")
    o.add_argument("label")
    o.add_argument("--under", type=float, default=UNDER)
    f = sub.add_parser("final")
    f.add_argument("video")
    f.add_argument("label")
    f.add_argument("option", type=int)
    f.add_argument("--picture", type=Path)
    r = sub.add_parser("review")
    r.add_argument("video")
    r.add_argument("label")
    r.add_argument("--picture", type=Path)
    r.add_argument("--start", type=float, default=0.0)
    m = sub.add_parser("measure")
    m.add_argument("file", type=Path)
    a = ap.parse_args(argv)
    try:
        if a.cmd == "options":
            rep = options(a.video, a.label, a.under)
            for e in rep["effects"]:
                print(f"fx     {e['t']:6.2f} s  {e['sfx']:<14} {e['why']}")
            for opt in rep["options"]:
                print(f"option {opt['option']}  {opt['file']}  {opt['track']} {opt['under']:g} LU under: "
                      f"{opt['lufs']} LUFS, true peak {opt['true_peak']} dBTP, music {opt['music_under']} LU under")
            bad = problems(rep)
            for p in bad:
                print(f"FAIL   {p}")
            print(f"SOUND: {'PASS' if not bad else 'FAIL'}  {len(rep['options'])} options, {len(rep['effects'])} effects")
            return 0 if not bad else 1
        if a.cmd == "review":
            rep = review(a.video, a.label, a.picture, a.start)
            for e in rep["effects"]:
                print(f"fx     {e['t']:6.2f} s  {e['sfx']:<14} {e['why']}")
            print(f"SOUND REVIEW: {rep['picture']}  voice and {len(rep['effects'])} effects, no music: "
                  f"{rep['lufs']} LUFS, true peak {rep['true_peak']} dBTP")
            return 0
        if a.cmd == "final":
            print(f"SOUND FINAL: {final(a.video, a.label, a.option, a.picture)}")
            return 0
        lufs, tp = loudness(read(a.file))
        print(f"{a.file}: {lufs:.1f} LUFS integrated, true peak {tp:.1f} dBTP")
        return 0
    except SoundError as err:
        print(f"SOUND: FAIL {err}")
        return 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
