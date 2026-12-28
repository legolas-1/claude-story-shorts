#!/usr/bin/env python3
"""The Ricks kit's commands without bash, and without recording a voice: runs on Windows, macOS and Linux.

It does what ./ricks does for the picture: the timeline from the script (from a given voice and its word times, or
estimated when there is none; it never records a voice), the checks, the stills and their light and wall checks, the
flicker gate and the render. Run it from this folder:

    python run.py setup [--install]          what is missing (Node, ffmpeg, node_modules, .venv); --install fixes it
    python run.py new <video>                copy src/videos/_template to src/videos/<video> (e.g. 20_coney_trains)
    python run.py script <video>             check src/videos/<video>/script.txt ([shot] lines, unique, 150-260 words)
    python run.py voice <video> <folder>     use a given voice: <folder>/voice.wav + words.json (its timed words) become
                                             the video's voice, and timeline.ts is built from them and script.txt
    python run.py time <video> [--sps 5.1]   no voice given: timeline.ts from script.txt, every word timed at the
                                             channel's voice pace (the render is then silent)
    python run.py check <video>              typecheck + every gate (exit 1 on a hard fail)
    python run.py stills <video> [frames]    Full-light stills one at a time + out/<video>_stills/sheet.jpg + LIGHT
    python run.py walls <video> [frames]     bare-wall gate on blur-free stills (out/<video>_walls)
    python run.py light <video> [label]      LIGHT v10 check on the stills, or on out/<video>_<label>.mp4
    python run.py flicker <video> [frames]   flicker gate on 20-frame windows (exit 1 on a fail)
    python run.py render <video> <label> [--preview] [--frames A-B]
                                             out/<video>_<label>.mp4 + out/<video>_<label>_sheet.png, with the
                                             voice when the video has one (--silent leaves it out);
                                             --preview renders 540x960 (about 4x faster) to try a version,
                                             --frames only that part (e.g. 0-149 = the first 5 s)
    python run.py frames <file.mp4> <time> [<time> ...]
                                             one picture of frames at those times (12, 0:49, or a range 0:49-0:52 =
                                             8 frames across it) in out/look/: look at a render the way a viewer does
    python run.py look <video> <label>       the render's measured checks: length, size, black or frozen picture
    python run.py status <video>             which steps are done, as JSON

Every Node tool is run with node itself (node_modules/...), never through npx, so Windows needs no bash and no
.cmd quoting. Props go to Remotion as a JSON file for the same reason.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

KIT = Path(__file__).resolve().parent
WIN = os.name == "nt"
PY = KIT / ".venv" / ("Scripts/python.exe" if WIN else "bin/python")
FPS = 30
SPS = 5.1                    # syllables a second: the channel voice's pace, measured on videos 17-19 (real/estimate)
SCRIPT_WORDS = (150, 260)    # a 45-65 s Short
RENDER_MIN_FREE_GB = 3.5     # a render fills the disk with frames and swap; it stops itself under 1.2 GB on the Mac
PART_MIN_FREE_GB = 1.0       # a few seconds (--frames) to try a part
PY_PACKAGES = ["numpy", "pillow"]
RANGE_FRAMES, MAX_FRAMES, FRAME_WIDTH, COLUMNS = 8, 24, 360, 8   # frames: a range gives 8 frames; 360 px each
BLACK_MIN, FROZEN_MIN = 0.25, 1.0   # seconds of black / frozen picture that are a fault (the camera never stops)
TIME = re.compile(r"^(?:(\d+):)?(\d+(?:\.\d+)?)$")
VIDEO_NAME = re.compile(r"^\d{2}_[a-z0-9_]+$")
SHOT_LINE = re.compile(r"^\[(\w+)\]\s+(.+)$")
NODE_TOOLS = {
    "remotion": "node_modules/@remotion/cli/remotion-cli.js",
    "tsc": "node_modules/typescript/bin/tsc",
    "tsx": "node_modules/tsx/dist/cli.mjs",
}


# ---------------- small helpers ----------------
def die(message: str, code: int = 2) -> None:
    print(f"run.py: {message}", file=sys.stderr)
    sys.exit(code)


def python() -> str:
    """The kit's Python (.venv) when it is set up, else this one (the timeline needs only the standard library)."""
    return str(PY) if PY.is_file() else sys.executable


def node_tool(name: str) -> list[str]:
    script = KIT / NODE_TOOLS[name]
    if not script.is_file():
        die(f"{NODE_TOOLS[name]} is missing: run  python run.py setup --install")
    node = shutil.which("node")
    if not node:
        die("Node.js is not installed (Windows: winget install OpenJS.NodeJS.LTS)")
    return [node, str(script)]


def run(args: list[str], env: dict | None = None, capture: bool = False) -> subprocess.CompletedProcess:
    full_env = {**os.environ, "PYTHONUTF8": "1", **(env or {})}   # the scripts' ° and … read the same on Windows
    return subprocess.run(args, cwd=KIT, env=full_env, text=True, capture_output=capture,
                          encoding="utf-8", errors="replace")


def video_env(video: str, look: str = "full") -> dict:
    return {"VIDEO": video, "REMOTION_LOOK": os.environ.get("REMOTION_LOOK", look)}


def need_video(video: str) -> Path:
    if not video:
        die("name the video, e.g. 20_coney_trains")
    folder = KIT / "src" / "videos" / video
    if not folder.is_dir():
        die(f"no src/videos/{video} (run: python run.py new {video})")
    return folder


def free_gb() -> float:
    return shutil.disk_usage(KIT).free / 1e9


def props_file(props: dict, workdir: Path) -> str:
    path = workdir / "props.json"
    path.write_text(json.dumps(props))
    return str(path)


def bundle(video: str, workdir: Path, look: str = "full") -> Path:
    out = workdir / "bundle"
    done = run([*node_tool("remotion"), "bundle", "src/index.ts", "--out-dir", str(out), "--log=error"],
               env=video_env(video, look))
    if done.returncode != 0:
        die("remotion bundle failed (see above)", 1)
    return out


def frame_count(video: str, bundle_dir: Path) -> int:
    done = run([*node_tool("remotion"), "compositions", str(bundle_dir)], env=video_env(video), capture=True)
    for line in done.stdout.splitlines():
        parts = line.split()
        if parts and parts[0] == "Video" and len(parts) >= 4 and parts[3].isdigit():
            return int(parts[3])
    die(f"could not read the length of {video}: {done.stdout[-400:]}{done.stderr[-400:]}", 1)
    return 0


def default_frames(video: str) -> list[int]:
    """A frame 0.5 s into every shot and one 0.5 s before it ends."""
    src = (KIT / "src" / "videos" / video / "timeline.ts").read_text(encoding="utf-8")
    starts = sorted(json.loads(re.search(r"SHOT_START[^=]*=\s*(\{.*?\});", src).group(1)).values())
    end = round(float(re.search(r"END_REAL\s*=\s*([\d.]+)", src).group(1)) * FPS)
    frames: set[int] = set()
    for a, b in zip(starts, starts[1:] + [end]):
        frames |= {a + 15, max(a + 15, b - 15)}
    return sorted(frames)


def render_stills(video: str, folder: Path, props: dict, frames: list[int]) -> list[Path]:
    """Full-light stills, one at a time (parallel stills fail without a word)."""
    shutil.rmtree(folder, ignore_errors=True)
    folder.mkdir(parents=True)
    with tempfile.TemporaryDirectory() as tmp:
        work = Path(tmp)
        b = bundle(video, work)
        props_path = props_file(props, work)
        for f in frames:
            done = run([*node_tool("remotion"), "still", str(b), "Video", str(folder / f"f{f:05d}.jpg"),
                        f"--frame={f}", f"--props={props_path}", "--timeout=240000", "--log=error"],
                       env=video_env(video))
            if done.returncode != 0:
                print(f"still {f} failed")
    stills = sorted(folder.glob("f*.jpg"))
    if not stills:
        die("no stills were made", 1)
    return stills


def contact_sheet(stills: list[Path], out: Path) -> None:
    rows = (len(stills) + 7) // 8
    pattern = str(stills[0].parent / "f*.jpg")
    args = ["ffmpeg", "-v", "error", "-y"]
    if WIN:   # ffmpeg on Windows has no glob: a numbered list instead
        listing = stills[0].parent / "list.txt"
        listing.write_text("".join(f"file '{p.name}'\n" for p in stills))
        args += ["-f", "concat", "-safe", "0", "-i", str(listing)]
    else:
        args += ["-pattern_type", "glob", "-i", pattern]
    done = run([*args, "-vf", f"scale=270:480,tile=8x{rows}", "-frames:v", "1", str(out)])
    if done.returncode != 0:
        print("could not make the contact sheet")


def kit_python_tool(script: str, *args: str) -> int:
    if not PY.is_file():
        die("the kit's Python is missing: run  python run.py setup --install")
    return run([str(PY), str(KIT / "tools" / script), *args]).returncode


# ---------------- commands ----------------
def cmd_setup(install: bool) -> int:
    ok = True
    for name, hint in (("node", "winget install OpenJS.NodeJS.LTS"), ("ffmpeg", "winget install Gyan.FFmpeg"),
                       ("ffprobe", "comes with ffmpeg")):
        found = shutil.which(name)
        print(f"{'ok  ' if found else 'MISS'} {name}{'' if found else f'  ({hint})'}")
        ok &= bool(found)
    if install and shutil.which("npm") and not (KIT / "node_modules" / "remotion").is_dir():
        npm = shutil.which("npm")
        print("installing node_modules (a few minutes) ...")
        run([npm, "ci" if (KIT / "package-lock.json").is_file() else "install", "--no-audit", "--no-fund"])
    has_modules = (KIT / "node_modules" / "remotion").is_dir()
    print(f"{'ok  ' if has_modules else 'MISS'} node_modules{'' if has_modules else '  (python run.py setup --install)'}")
    ok &= has_modules
    if install and not PY.is_file():
        print("making .venv ...")
        run([sys.executable, "-m", "venv", str(KIT / ".venv")])
    if install and PY.is_file():
        run([str(PY), "-m", "pip", "install", "--quiet", *PY_PACKAGES])
    has_py = PY.is_file() and run([str(PY), "-c", "import numpy, PIL"], capture=True).returncode == 0
    print(f"{'ok  ' if has_py else 'MISS'} .venv (numpy, pillow){'' if has_py else '  (python run.py setup --install)'}")
    ok &= has_py
    print(f"disk {free_gb():.1f} GB free (a render needs {RENDER_MIN_FREE_GB} GB)")
    return 0 if ok else 1


def cmd_new(video: str) -> int:
    if not VIDEO_NAME.match(video or ""):
        die("video names look like 20_coney_trains")
    dst = KIT / "src" / "videos" / video
    if dst.exists():
        die(f"src/videos/{video} already exists")
    shutil.copytree(KIT / "src" / "videos" / "_template", dst)
    (KIT / "public" / video).mkdir(parents=True, exist_ok=True)
    print(f"made src/videos/{video} and public/{video}")
    return 0


def script_problems(text: str) -> list[str]:
    lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
    problems = [f"not a shot line (must start [name]): {ln[:60]}" for ln in lines if not SHOT_LINE.match(ln)]
    shots = [m.group(1) for m in map(SHOT_LINE.match, lines) if m]
    twice = sorted({s for s in shots if shots.count(s) > 1})
    if twice:
        problems.append("two beats share a shot name: " + ", ".join(twice))
    words = len(re.sub(r"\[[^\]]*\]", " ", text).split())
    if not SCRIPT_WORDS[0] <= words <= SCRIPT_WORDS[1]:
        problems.append(f"{words} words; a 45-65 s Short has {SCRIPT_WORDS[0]}-{SCRIPT_WORDS[1]}")
    if len(shots) < 8:
        problems.append(f"only {len(shots)} shots; the kit's videos have 12-20 (a new picture every 3-5 s)")
    return problems


def cmd_script(video: str) -> int:
    path = need_video(video) / "script.txt"
    if not path.is_file():
        die(f"write src/videos/{video}/script.txt first")
    problems = script_problems(path.read_text(encoding="utf-8"))
    for p in problems:
        print("SCRIPT:", p)
    print("SCRIPT: PASS" if not problems else f"SCRIPT: FAIL ({len(problems)})")
    return 1 if problems else 0


def cmd_time(video: str, sps: float) -> int:
    folder = need_video(video)
    if cmd_script(video):
        return 1
    done = run([python(), "src/engine/tools/estimate_timeline.py", str(folder / "script.txt"),
                str(folder / "timeline.ts"), str(sps)])
    return done.returncode


def voice_file(video: str) -> Path:
    return KIT / "public" / video / "voice.wav"


def cmd_voice(video: str, given: str) -> int:
    """Make the given voice this video's: copy it in, check script.txt has its words exactly, build timeline.ts."""
    folder = need_video(video)
    src = Path(given) if Path(given).is_absolute() else KIT / given
    wav, words_path = src / "voice.wav", src / "words.json"
    for need in (wav, words_path):
        if not need.is_file():
            die(f"no {need}")
    if cmd_script(video):
        return 1
    words = [w["w"] for w in json.loads(words_path.read_text(encoding="utf-8"))]
    script = [t for t in (folder / "script.txt").read_text(encoding="utf-8").split() if not re.fullmatch(r"\[\w+\]", t)]
    if script != words:
        i = next((k for k, (a, b) in enumerate(zip(script, words)) if a != b), min(len(script), len(words)))
        print(f"VOICE: FAIL script.txt must hold the voice's words exactly, only split into [shot] lines "
              f"({len(script)} words, the voice has {len(words)}). First difference at word {i + 1}: "
              f"script {' '.join(script[i:i + 4])!r}, voice {' '.join(words[i:i + 4])!r}")
        return 1
    dest = voice_file(video)
    dest.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(wav, dest)
    shutil.copyfile(words_path, folder / "words.json")
    done = run([python(), "src/engine/tools/timeline.py", str(folder / "script.txt"), str(folder / "words.json"),
                str(dest), str(folder / "timeline.ts")])
    if done.returncode != 0:
        return done.returncode
    set_file = folder / "set.tsx"
    text = set_file.read_text(encoding="utf-8") if set_file.is_file() else ""
    line = re.search(r"export const AUDIO\b.*", text)
    if line and "voice: null" in line.group(0):
        set_file.write_text(text.replace(line.group(0), line.group(0).replace("voice: null", f"voice: '{video}/voice.wav'"), 1),
                            encoding="utf-8")
    elif f"'{video}/voice.wav'" not in text:
        print(f"set AUDIO.voice to '{video}/voice.wav' in src/videos/{video}/set.tsx")
    print(f"VOICE: PASS {len(words)} words, public/{video}/voice.wav, timeline.ts from the voice")
    return 0


def cmd_check(video: str) -> int:
    folder = need_video(video)
    done = run([*node_tool("tsc"), "--noEmit", "-p", str(folder / "tsconfig.json")], capture=True)
    errors = [ln for ln in (done.stdout + done.stderr).splitlines()
              if "error TS" in ln and "IntrinsicElements" not in ln and "TS2591" not in ln]
    if errors:
        print("TYPECHECK: FAIL")
        print("\n".join(errors[:30]))
        return 1
    print("TYPECHECK: PASS")
    return run([*node_tool("tsx"), "--tsconfig", str(folder / "tsconfig.json"), "src/engine/check/gates.ts"],
               env=video_env(video)).returncode


def cmd_stills(video: str, frames: list[int]) -> int:
    need_video(video)
    folder = KIT / "out" / f"{video}_stills"
    stills = render_stills(video, folder, {}, frames or default_frames(video))
    contact_sheet(stills, folder / "sheet.jpg")
    print(f"{len(stills)} stills, sheet: out/{video}_stills/sheet.jpg")
    kit_python_tool("check_light.py", *map(str, stills))   # LIGHT v10 (kit-docs 19): reported, the stills stay
    print(f"walls: run  python run.py walls {video}")
    return 0


def cmd_walls(video: str, frames: list[int]) -> int:
    need_video(video)
    stills = render_stills(video, KIT / "out" / f"{video}_walls", {"exp": "dof=0"}, frames or default_frames(video))
    return kit_python_tool("check_walls.py", *map(str, stills))


def cmd_light(video: str, label: str) -> int:
    need_video(video)
    if label:
        path = KIT / "out" / f"{video}_{label}.mp4"
        if not path.is_file():
            die(f"no out/{video}_{label}.mp4")
        return kit_python_tool("check_light.py", str(path))
    stills = sorted((KIT / "out" / f"{video}_stills").glob("f*.jpg"))
    if not stills:
        die(f"no stills (run: python run.py stills {video})")
    return kit_python_tool("check_light.py", *map(str, stills))


def cmd_flicker(video: str, frames: list[int]) -> int:
    """Each 20-frame window rendered as made and with converged ink and no shadows (the reference); only flicker the
    reference does not have counts. Pass: excess at most +10 % and no flicker spot."""
    need_video(video)
    failed = False
    with tempfile.TemporaryDirectory() as tmp:
        work = Path(tmp)
        b = bundle(video, work)
        n = frame_count(video, b)
        firsts = frames or [n * (2 * k + 1) // 12 - 10 for k in range(6)]
        for first in firsts:
            last = min(first + 19, n - 1)
            for kind, exp in (("made", os.environ.get("MADE_EXP", "")), ("ref", "inkss=2+inkjit=16+noshadow")):
                props_path = props_file({"exp": exp}, work)
                run([*node_tool("remotion"), "render", str(b), "Video", str(work / kind), "--sequence",
                     "--image-format=png", f"--frames={first}-{last}", "--concurrency=1", f"--props={props_path}",
                     "--log=error"], env=video_env(video), capture=True)
            print(f"== frames {first}-{last} ({first / FPS:.1f}-{last / FPS:.1f} s)")
            done = run([str(PY), "tools/check_flicker.py", "--seq", str(work / "made"), "--ref", str(work / "ref"),
                        "--first", str(first), "--last", str(last), "--quiet"], capture=True)
            out = done.stdout + done.stderr
            print("\n".join("   " + ln for ln in out.splitlines()))
            excess = re.search(r"excess ([-+0-9]+) %", out)
            spots = re.search(r"flicker spots (\d+)", out)
            if not excess or not spots:
                print("   ERROR: the check did not run (see above)")
                failed = True
            elif int(excess.group(1)) > 10 or int(spots.group(1)) > 0:
                print("   FAIL")
                failed = True
            else:
                print("   ok")
            for kind in ("made", "ref"):
                shutil.rmtree(work / kind, ignore_errors=True)
    print("FLICKER: FAIL" if failed else "FLICKER: PASS")
    return 1 if failed else 0


def render_parts(n: int, frames: str) -> list[tuple[int, int]]:
    """The frame ranges to render: the asked part, or the whole video in two halves (one long render runs out of
    memory on an 8 GB machine)."""
    if frames:
        m = re.fullmatch(r"(\d+)-(\d+)", frames)
        if not m or int(m.group(1)) > int(m.group(2)):
            die("--frames looks like 0-149")
        return [(int(m.group(1)), min(int(m.group(2)), n - 1))]
    half = n // 2
    return [(0, half - 1), (half, n - 1)]


def cmd_render(video: str, label: str, preview: bool, frames: str = "", silent: bool = False) -> int:
    need_video(video)
    need = PART_MIN_FREE_GB if frames else RENDER_MIN_FREE_GB
    if free_gb() < need:
        print(f"EXIT failed: only {free_gb():.1f} GB free, need {need} GB")
        return 3
    comp = "Preview" if preview else "Video"
    out_dir = KIT / "out"
    out_dir.mkdir(exist_ok=True)
    out = out_dir / f"{video}_{label}.mp4"
    with tempfile.TemporaryDirectory() as tmp:
        work = Path(tmp)
        b = bundle(video, work)
        n = frame_count(video, b)
        ranges = render_parts(n, frames)
        print(f"== {video}: {n} frames ({n / FPS:.1f} s), {comp}, frames " + ", ".join(f"{a}-{z}" for a, z in ranges))
        props_path = props_file({"voice": False}, work)
        parts = []
        for i, (a, z) in enumerate(ranges):
            part = work / f"part{i}.mp4"
            done = run([*node_tool("remotion"), "render", str(b), comp, str(part), "--codec", "h264",
                        "--concurrency=1", f"--frames={a}-{z}", "--muted", f"--props={props_path}",
                        "--timeout=300000", "--log=error"], env=video_env(video))
            if done.returncode != 0:
                print(f"EXIT failed: render of frames {a}-{z}")
                return 1
            parts.append(part)
        listing = work / "concat.txt"
        listing.write_text("".join(f"file '{p.as_posix()}'\n" for p in parts))
        voice = voice_file(video)
        joined = out if silent or not voice.is_file() else work / "joined.mp4"
        done = run(["ffmpeg", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(listing),
                    "-c", "copy", "-an", str(joined)])
        if done.returncode != 0:
            print("EXIT failed: joining the halves")
            return 1
        if joined != out:   # the voice, from the first rendered frame's moment
            done = run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(joined), "-ss", f"{ranges[0][0] / FPS:.3f}",
                        "-i", str(voice), "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
                        "-shortest", str(out)])
            if done.returncode != 0:
                print("EXIT failed: adding the voice")
                return 1
    seconds = sum(z - a + 1 for a, z in ranges) // FPS
    rows = (seconds + 12) // 12
    run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(out), "-vf", f"fps=1,scale=216:-1,tile=12x{rows}",
         "-frames:v", "1", str(out_dir / f"{video}_{label}_sheet.png")])
    if PY.is_file():
        run([str(PY), "tools/check_light.py", str(out)])   # reported, the render stays
    print(f"EXIT ok out/{video}_{label}.mp4")
    return 0


def parse_time(text: str) -> float:
    m = TIME.match(text.strip())
    if not m:
        die(f"cannot read the time {text!r}: write 12, 12.5, 0:49 or 1:02.5")
    return int(m.group(1) or 0) * 60 + float(m.group(2))


def duration_of(path: Path) -> float:
    done = run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
               capture=True)
    try:
        return float(done.stdout.strip())
    except ValueError:
        die(f"cannot read {path}: {done.stderr.strip()[-200:]}", 1)
        return 0.0


def cmd_frames(file: str, specs: list[str]) -> int:
    path = Path(file) if Path(file).is_absolute() else KIT / file
    if not path.is_file():
        die(f"no {file}")
    last = max(duration_of(path) - 0.05, 0.0)
    times: list[float] = []
    for spec in specs:
        if "-" in spec.strip()[1:]:
            a, b = sorted(map(parse_time, spec.split("-", 1)))
            times += [a + i * (b - a) / (RANGE_FRAMES - 1) for i in range(RANGE_FRAMES)]
        else:
            times.append(parse_time(spec))
    if not times or len(times) > MAX_FRAMES:
        die(f"name 1-{MAX_FRAMES} frames")
    out_dir = KIT / "out" / "look"
    out_dir.mkdir(parents=True, exist_ok=True)
    out = out_dir / f"{path.stem}_{'_'.join(f'{min(t, last):.2f}' for t in times[:3])}_{len(times)}.jpg"
    with tempfile.TemporaryDirectory() as tmp:
        for i, t in enumerate(times):
            run(["ffmpeg", "-v", "error", "-y", "-ss", f"{min(t, last):.3f}", "-i", str(path), "-frames:v", "1",
                 "-vf", f"scale={FRAME_WIDTH}:-2", f"{tmp}/f{i:02d}.jpg"])
        cols = min(len(times), COLUMNS)
        rows = (len(times) + cols - 1) // cols
        run(["ffmpeg", "-v", "error", "-y", "-framerate", "1", "-i", f"{tmp}/f%02d.jpg",
             "-vf", f"tile={cols}x{rows}:padding=6:color=white", "-frames:v", "1", str(out)])
    print(f"{out}  times: " + ", ".join(f"{int(t // 60)}:{t % 60:05.2f}" for t in times))
    return 0


def cmd_look(video: str, label: str) -> int:
    """Black or frozen picture and the size of a render (no sound check: these videos are silent)."""
    path = KIT / "out" / f"{video}_{label}.mp4"
    if not path.is_file():
        die(f"no out/{video}_{label}.mp4")
    done = run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-vf",
                f"blackdetect=d={BLACK_MIN}:pix_th=0.08,freezedetect=n=0.001:d={FROZEN_MIN}", "-an", "-f", "null",
                "-"], capture=True)
    log = done.stderr
    black = re.findall(r"black_start:\s*([\d.]+).*?black_duration:\s*([\d.]+)", log)
    starts = re.findall(r"freeze_start:\s*([\d.]+)", log)
    lengths = re.findall(r"freeze_duration:\s*([\d.]+)", log)
    probe = run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height,r_frame_rate",
                 "-of", "csv=p=0", str(path)], capture=True).stdout.strip()
    print(f"length {duration_of(path):.1f} s · {probe}")
    problems = [f"black picture at {float(s):.2f} s for {float(d):.2f} s" for s, d in black]
    problems += [f"frozen picture at {float(s):.2f} s for {float(d):.2f} s" for s, d in zip(starts, lengths)]
    print("\n".join(problems) if problems else "LOOK: no black or frozen picture")
    return 1 if problems else 0


def cmd_status(video: str) -> int:
    d, out = KIT / "src" / "videos" / video, KIT / "out"
    renders = sorted(p.name for p in out.glob(f"{video}_v*.mp4")) if out.is_dir() else []
    print(json.dumps({"video": video, "folder": d.is_dir(), "script": (d / "script.txt").is_file(),
                      "timeline": (d / "timeline.ts").is_file(), "voice": voice_file(video).is_file(),
                      "stills": (out / f"{video}_stills" / "sheet.jpg").is_file(), "renders": renders}))
    return 0


def main(argv: list[str]) -> int:
    sys.stdout.reconfigure(line_buffering=True)   # our lines and the tools' lines stay in order when piped
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("setup").add_argument("--install", action="store_true")
    for name in ("new", "script", "check", "status"):
        sub.add_parser(name).add_argument("video")
    p = sub.add_parser("frames")
    p.add_argument("file")
    p.add_argument("times", nargs="+")
    p = sub.add_parser("look")
    p.add_argument("video")
    p.add_argument("label")
    p = sub.add_parser("time")
    p.add_argument("video")
    p.add_argument("--sps", type=float, default=SPS)
    for name in ("stills", "walls", "flicker"):
        p = sub.add_parser(name)
        p.add_argument("video")
        p.add_argument("frames", nargs="*", type=int)
    p = sub.add_parser("light")
    p.add_argument("video")
    p.add_argument("label", nargs="?", default="")
    p = sub.add_parser("render")
    p.add_argument("video")
    p.add_argument("label")
    p.add_argument("--preview", action="store_true")
    p.add_argument("--frames", default="")
    p.add_argument("--silent", action="store_true")
    p = sub.add_parser("voice")
    p.add_argument("video")
    p.add_argument("folder")
    a = ap.parse_args(argv)
    if a.cmd == "setup":
        return cmd_setup(a.install)
    if a.cmd == "new":
        return cmd_new(a.video)
    if a.cmd == "script":
        return cmd_script(a.video)
    if a.cmd == "time":
        return cmd_time(a.video, a.sps)
    if a.cmd == "check":
        return cmd_check(a.video)
    if a.cmd == "stills":
        return cmd_stills(a.video, a.frames)
    if a.cmd == "walls":
        return cmd_walls(a.video, a.frames)
    if a.cmd == "light":
        return cmd_light(a.video, a.label)
    if a.cmd == "flicker":
        return cmd_flicker(a.video, a.frames)
    if a.cmd == "render":
        return cmd_render(a.video, a.label, a.preview, a.frames, a.silent)
    if a.cmd == "voice":
        return cmd_voice(a.video, a.folder)
    if a.cmd == "frames":
        return cmd_frames(a.file, a.times)
    if a.cmd == "look":
        return cmd_look(a.video, a.label)
    return cmd_status(a.video)


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
