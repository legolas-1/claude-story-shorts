"""`./ricks blenderset ...`: the Blender set kit's commands (kit-docs/references/41_BLENDER_SET_KIT.md).

    init   <set> [--force]          scaffold sets/<set>/ and src/videos/<set>/blender_set.json (+ placements.ts)
    take   <set>                    the camera, sun and people per frame from the video's code -> data/take.json
    build  <set> [--quick]          the .blend, headless (the take first when it is missing or stale)
    check  <set>                    the rules before a render; last line BLENDERSET: PASS / FAIL (exit 1 on FAIL)
    frames <set> [f ...] [--samples 8] [--set-only] [--out DIR] [--ref-export DIR] [--sub K] [--query Q]
                                    a few final-look stills through the real renderer (three.js WebGPU export, the people
                                    layer, the composite) with their LOOK lines (brightness, saturation); --ref-export
                                    renders the same frames of another export and prints SSIM per frame (a proof).
                                    With the SZ switch on (kit-docs 43 section 22; off with SZ=0): the page gets --query
                                    (default sz=1), the people are the mean of --sub K sub-frame pictures (default 8;
                                    1 = one picture, no motion blur) and the captions are laid on last, unsharpened
<set> is a folder name under sets/; it is the video's name, except a test set whose set.json names its video.
"""
from __future__ import annotations

import argparse
import glob
import json
import os
import shutil
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from bsk import checks, config  # noqa: E402

RICKS = config.RICKS
TEMPLATES = os.path.join(HERE, "templates")
BLENDER = os.environ.get("BLENDER", "blender")
PY = os.path.join(RICKS, ".venv", "bin", "python")
MIN_FREE_GIB = float(os.environ.get("MIN_FREE_GIB", "6"))
STILL_SAMPLES = 32
# the story files the take is made from: one newer than data/take.json makes the take stale
TAKE_SOURCES = ("timeline.ts", "takes.ts", "stage.ts", "placements.ts", "look.ts")


def die(msg: str, code: int = 2) -> None:
    print(f"blenderset: {msg}", file=sys.stderr)
    raise SystemExit(code)


def free_gib() -> float:
    return shutil.disk_usage("/").free / 2 ** 30


def need_space(gib: float) -> None:
    if free_gib() < gib:
        die(f"only {free_gib():.1f} GB free, {gib:.0f} GB needed: free some disk first", 3)


def video_of(folder: str) -> str:
    try:
        return config.load_set(folder)["video"]
    except config.ConfigError:
        return os.path.basename(folder)


def write_new(path: str, text: str, force: bool) -> bool:
    if os.path.exists(path) and not force:
        return False
    with open(path, "w") as f:
        f.write(text)
    return True


# ---------------------------------------------------------------- init
def default_set_json(video: str) -> dict:
    return {"video": video, "blend": f"{video}.blend", "look": "bright_day", "look_over": {}, "place_key": "place",
            "snow": False, "haze": True, "people_shadows": True, "quality": True,
            "ink": {"groups": [], "occlude": [], "no_line_parts": []}, "heroes": [], "plain_ok": [], "metal_exempt": [],
            "composite": dict(config.SET_DEFAULTS["composite"])}


def default_places() -> dict:
    return {"default": "day",
            "places": {"day": {"sun": [None, 1.0], "fill": [None, 1.0], "amb": 1.0, "sky": None, "lights_on": [],
                               "outdoor": True, "sun_from": None}},
            "by_shot": {}, "ranges": []}


def blender_set_json(name: str, cfg: dict, total: int | None) -> dict:
    query = "&".join(q for q in ("kit=1" if cfg.get("kit_looks", True) else "", "" if cfg.get("snow") else "snow=0") if q)
    out = {"dir": f"sets/{name}", "blend": cfg["blend"], "pre": ["grade.py"], "scene": ".",
           "layer": "../../tools/blender_set_kit/layer", "composite": "composite.py", "query": query}
    if total:
        out["frames"] = [0, total - 1]
    return out


PLACEMENTS_TS = """// The static set built in Blender AND drawn by three.js (kit-docs 41): library GLBs (./ricks blender list) at
// three.js places. set.tsx draws them with <KitPlacements items={PLACEMENTS} /> in SetBefore; ./ricks blenderset
// take carries them to Blender (bsk/stage.py). Moving pieces go in set.tsx and sets/<video>/set.py instead.
import type {Placement} from '../../engine/kits/blenderset/placements';
export const PLACEMENTS: Placement[] = [
  // {name: 'bench22', id: 'bench', p: [0, 0, -2], rotY: 0, s: 1},
];
"""


def cmd_init(a: argparse.Namespace) -> None:
    name, folder = a.set, config.set_dir(a.set)
    video = a.video or name
    vdir = os.path.join(config.VIDEOS, video)
    if not os.path.isdir(vdir):
        die(f"no src/videos/{video} (run ./ricks new {video} first)")
    os.makedirs(os.path.join(folder, "data"), exist_ok=True)
    cfg = default_set_json(video)
    made = []
    for fn, text in (("set.json", json.dumps(cfg, indent=2) + "\n"), ("places.json", json.dumps(default_places(), indent=2) + "\n")):
        if write_new(os.path.join(folder, fn), text, a.force):
            made.append(fn)
    for fn in ("places.py", "grade.py", "composite.py", "set.py"):
        with open(os.path.join(TEMPLATES, fn)) as f:
            text = f.read().replace("__VIDEO__", name)
        if write_new(os.path.join(folder, fn), text, a.force or fn != "set.py"):
            made.append(fn)
    if name == video:
        cfg = config.load_set(folder)
        if write_new(os.path.join(vdir, "blender_set.json"), json.dumps(blender_set_json(name, cfg, None), indent=2) + "\n", True):
            made.append(f"src/videos/{video}/blender_set.json")
        if write_new(os.path.join(vdir, "placements.ts"), PLACEMENTS_TS, False):
            made.append(f"src/videos/{video}/placements.ts")
    print(f"INIT sets/{name}: {', '.join(made) or 'nothing new (use --force to overwrite)'}")


# ---------------------------------------------------------------- take
def take_path(folder: str) -> str:
    return config.take_file(folder)   # data/take.json; with SZ=0 the kept data/take.sz0.json when there is one


def cmd_take(a: argparse.Namespace) -> None:
    folder = config.set_dir(a.set)
    video = video_of(folder)
    tsconfig = os.path.join(config.VIDEOS, video, "tsconfig.json")
    if not os.path.isfile(tsconfig):
        die(f"no {tsconfig}")
    os.makedirs(os.path.join(folder, "data"), exist_ok=True)
    cmd = ["npx", "tsx", "--tsconfig", tsconfig, os.path.join(HERE, "dump_take.ts"), video, take_path(folder)]
    r = subprocess.run(cmd, cwd=RICKS, capture_output=True, text=True, env={**os.environ, "VIDEO": video})
    print("\n".join(ln for ln in (r.stdout + r.stderr).splitlines() if "ExperimentalWarning" not in ln and "npm warn" not in ln))
    if r.returncode != 0:
        die("the take dump failed", 1)
    sync_frames(a.set, folder)


def sync_frames(name: str, folder: str) -> None:
    """blender_set.json's frame range follows the take (the video's own set only)"""
    cfg = config.load_set(folder)
    if name != cfg["video"]:
        return
    path = os.path.join(config.VIDEOS, cfg["video"], "blender_set.json")
    total = config.load_take(folder)["total"]
    conf = json.load(open(path)) if os.path.isfile(path) else blender_set_json(name, cfg, total)
    conf = {**conf, "frames": [0, total - 1], "query": blender_set_json(name, cfg, total)["query"]}
    with open(path, "w") as f:
        f.write(json.dumps(conf, indent=2) + "\n")


def take_stale(folder: str) -> bool:
    tp = take_path(folder)
    if not os.path.isfile(tp):
        return True
    video = video_of(folder)
    srcs = [os.path.join(config.VIDEOS, video, fn) for fn in TAKE_SOURCES]
    return any(os.path.getmtime(s) > os.path.getmtime(tp) for s in srcs if os.path.isfile(s))


# ---------------------------------------------------------------- build
def blender(args: list[str], grep: tuple[str, ...]) -> int:
    p = subprocess.Popen([BLENDER, *args], cwd=RICKS, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    for ln in p.stdout:
        if ln.startswith(grep) or "Error" in ln or "Traceback" in ln or ln.startswith("  File"):
            print(ln.rstrip(), flush=True)
    return p.wait()


def cmd_build(a: argparse.Namespace) -> None:
    folder = config.set_dir(a.set)
    need_space(min(4, MIN_FREE_GIB))
    cfg = config.load_set(folder)
    if take_stale(folder) and cfg["video"] == a.set:
        print("the take is missing or older than the video's code: dumping it first")
        cmd_take(a)
    args = ["-b", "--factory-startup", "-Y", "--python-exit-code", "1", "-P", os.path.join(HERE, "bsk", "build.py"), "--", folder]
    if a.quick:
        args.append("--quick")
    if blender(args, ("[bsk build",)) != 0 or not os.path.isfile(os.path.join(folder, cfg["blend_file"])):
        die("the build failed (see the lines above)", 1)
    print(f"BUILD ok sets/{a.set}/{cfg['blend_file']}")


# ---------------------------------------------------------------- check
def inspect(folder: str, blend: str) -> dict | None:
    if not os.path.isfile(blend):
        return None
    with tempfile.TemporaryDirectory() as tmp:
        dst = os.path.join(tmp, "report.json")
        code = blender(["-b", blend, "-Y", "--python-exit-code", "1", "-P", os.path.join(HERE, "bsk", "inspect_blend.py"), "--",
                        folder, dst], ("INSPECT",))
        if code != 0 or not os.path.isfile(dst):
            die("inspect_blend.py failed (see the lines above)", 1)
        with open(dst) as f:
            return json.load(f)


def config_lines(name: str, folder: str, cfg: dict) -> list[str]:
    """the video's blender_set.json points the render at this set"""
    path = os.path.join(config.VIDEOS, cfg["video"], "blender_set.json")
    if name != cfg["video"]:
        return [checks.line("WARN", "CONFIG", f"a test set of {cfg['video']}: its blender_set.json is not checked")]
    if not os.path.isfile(path):
        return [checks.line("FAIL", "CONFIG", f"no src/videos/{name}/blender_set.json: run ./ricks blenderset init {name}")]
    conf = json.load(open(path))
    if conf.get("dir") != f"sets/{name}" or conf.get("blend") != cfg["blend"]:
        return [checks.line("FAIL", "CONFIG", f"blender_set.json points at {conf.get('dir')}/{conf.get('blend')}, not "
                                              f"sets/{name}/{cfg['blend']}: run ./ricks blenderset init {name} --force")]
    return [checks.line("PASS", "CONFIG", "blender_set.json renders this set with tools/threejs_set")]


def cmd_check(a: argparse.Namespace) -> None:
    folder = config.set_dir(a.set)
    try:
        cfg, places, take = config.load_set(folder), config.load_places(folder), config.load_take(folder)
    except config.ConfigError as err:
        print(checks.line("FAIL", "CONFIG", str(err)))
        print("BLENDERSET: FAIL  1 problem(s)")
        raise SystemExit(1)
    blend = os.path.join(folder, cfg["blend_file"])
    ppf = config.frame_places(take, places, cfg["place_key"])
    srcs = [os.path.join(config.VIDEOS, cfg["video"], fn) for fn in TAKE_SOURCES]
    newest_src = max((os.path.getmtime(s) for s in srcs if os.path.isfile(s)), default=None)
    stale = checks.check_stale(os.path.getmtime(take_path(folder)), newest_src if cfg["video"] == a.set else None,
                               os.path.getmtime(blend) if os.path.isfile(blend) else None)
    lines = config_lines(a.set, folder, cfg) + checks.run_all(inspect(folder, blend), take, places, cfg, ppf, stale)
    print("\n".join(lines))
    if lines[-1].startswith("BLENDERSET: FAIL"):
        raise SystemExit(1)


# ---------------------------------------------------------------- frames (stills through the real renderer)
def pick_frames(take: dict, ppf: list, n: int = 5) -> list[int]:
    """n frames spread over the video, one per place first"""
    total = take["total"]
    out, seen = [], set()
    for i, p in enumerate(ppf):
        if p not in seen and p != config.LAYER_ONLY_PLACE:
            seen.add(p)
            out.append(min(total - 1, i + 15))
    for k in range(n):
        f = round((k + 0.5) * total / n)
        if len(out) < n and f not in out and ppf[min(f, total - 1)] != config.LAYER_ONLY_PLACE:
            out.append(f)
    return sorted(out)[:max(n, len(seen))]


def export(name: str, conf: dict, own: bool) -> str:
    """the set's export in out/.set_<name> (render.sh's own step 1, kept while the set is unchanged). A test set (not
    the video's own) gets its config in its folder, handed to render.sh with RICKS_SET_CONF."""
    env = {**os.environ, "RICKS_SET_EXPORT_ONLY": "1", "MIN_FREE_GIB": str(MIN_FREE_GIB)}
    if not own:
        path = os.path.join(config.set_dir(name), "blender_set.json")
        with open(path, "w") as f:
            f.write(json.dumps(conf, indent=2) + "\n")
        env["RICKS_SET_CONF"] = path
    r = subprocess.run([os.path.join(RICKS, "tools", "threejs_set", "render.sh"), name, "stills"], cwd=RICKS, env=env,
                       capture_output=True, text=True)
    print("\n".join(ln for ln in r.stdout.splitlines() if ln.startswith(("==", "D ", "EXIT", "WATCHDOG"))))
    done = [ln[len("EXIT ok "):].strip() for ln in r.stdout.splitlines() if ln.startswith("EXIT ok ")]
    if not done:
        die(f"the export failed: {(r.stdout + r.stderr)[-400:]}", 1)
    return done[-1]   # out/.set_<name>; with SZ=0 the "before" export out/.set_<name>_sz0


def render_set(exp: str, out: str, frames: list[int], samples: int, query: str) -> None:
    q = f"frames={','.join(map(str, frames))}&n={samples}" + (f"&{query}" if query else "")
    r = subprocess.run(["node", os.path.join(RICKS, "tools", "threejs_set", "render.mjs"), "--data", exp, "--out", out,
                        "--profile", os.path.join(RICKS, "out", ".bset_chrome"), "--query", q], cwd=RICKS, capture_output=True, text=True)
    missing = [f for f in frames if not os.path.isfile(os.path.join(out, f"f{f:05d}.jpg"))]
    if missing:
        die(f"three.js wrote no frame {missing}: {(r.stdout + r.stderr)[-600:]}", 1)


def render_layer(layer: str, out: str, frames: list[int], video: str, sub: int = 0, caps: str = "") -> None:
    """the people layer's stills, one bundle for every picture (a bundle copies public/). Before the study (SZ=0):
    one picture a frame with its captions, props {"sz": 0}. With the SZ switch on: per frame the `sub` sub-frame
    pictures without captions (composition frames f x sub .. f x sub + sub - 1; sub 1 = the whole frame alone) into
    `out` and the captions alone into `caps`, both named element-<index>.png."""
    found = sorted(glob.glob(os.path.join(RICKS, "node_modules", ".remotion", "chrome-headless-shell", "*", "*", "*", "chrome-headless-shell")))
    chrome = found[0] if found else None
    env = {**os.environ, "VIDEO": video, "REMOTION_LOOK": os.environ.get("REMOTION_LOOK", "full")}
    bundle = os.path.join(out, "bundle")
    subprocess.run(["npx", "remotion", "bundle", "src/index_layer.tsx", "--out-dir", bundle, "--config", "remotion.config.ts",
                    "--public-dir", "public", "--bundle-cache=false", "--log=error"], cwd=layer, env=env, check=True)

    def run(what: list[str], props: dict) -> None:
        cmd = ["npx", "remotion", *what, "--image-format=png", "--scale=1", "--timeout=240000", "--config", "remotion.config.ts",
               "--log=error", f"--props={json.dumps(props)}"]
        if chrome:
            cmd.append(f"--browser-executable={chrome}")
        subprocess.run(cmd, cwd=layer, env=env, check=True)

    def still(dst: str, index: int, props: dict) -> None:
        run(["still", bundle, "Layer", os.path.join(dst, f"element-{index}.png"), f"--frame={index}"], props)

    def sub_frames(f: int) -> None:
        """the frame's `sub` pictures in one browser start; Remotion pads the names, the composite wants plain numbers"""
        part = os.path.join(out, f".sub{f}")
        run(["render", bundle, "Layer", part, "--sequence", f"--frames={f * sub}-{f * sub + sub - 1}", "--concurrency=1"],
            {"sub": sub, "captions": False, "sz": 1})
        names = sorted(n for n in os.listdir(part) if n.startswith("element-") and n.endswith(".png"))
        if len(names) != sub:
            die(f"the people layer gave {len(names)} of {sub} sub-frame pictures for frame {f}", 1)
        for n in names:
            os.replace(os.path.join(part, n), os.path.join(out, f"element-{int(n[len('element-'):-len('.png')])}.png"))
        shutil.rmtree(part, ignore_errors=True)

    try:
        for f in frames:
            if not config.SZ_ON:
                still(out, f, {"sz": 0})
                continue
            if sub > 1:
                sub_frames(f)
            else:
                still(out, f, {"captions": False, "sz": 1})
            if caps:
                still(caps, f, {"scene": False, "sz": 1})
    finally:
        shutil.rmtree(bundle, ignore_errors=True)


def compare_with(a: argparse.Namespace, folder: str, tmp: str, out: str, frames: list[int]) -> None:
    """the same frames from a reference export (e.g. the hand-built video 22's out/.set_22_frozen_station_clock), set
    alone, through the same composite: SSIM, brightness and saturation per frame and a side-by-side sheet (new | ref)"""
    from bsk import measure
    ref_bg, ref_out = os.path.join(tmp, "ref_bg"), os.path.join(out, "ref")
    os.makedirs(ref_bg)
    render_set(os.path.abspath(a.ref_export), ref_bg, frames, a.samples, a.ref_query)
    subprocess.run([PY, "-I", os.path.join(folder, "composite.py"), ref_bg, "", ref_out, "--frames", ",".join(map(str, frames))], check=True)
    rows, scores = [], []
    for f in frames:
        new_p, ref_p = os.path.join(out, f"f{f:05d}.jpg"), os.path.join(ref_out, f"f{f:05d}.jpg")
        x, y = measure.load(new_p), measure.load(ref_p)
        scores.append(measure.ssim(x, y))
        print(f"COMPARE f{f:05d}  ssim {scores[-1]:.3f}  brightness {measure.brightness(x):.3f} / ref {measure.brightness(y):.3f}"
              f"  saturation {measure.saturation(x):.3f} / ref {measure.saturation(y):.3f}")
        rows.append([new_p, ref_p])
    measure.sheet(rows, os.path.join(out, "compare_sheet.jpg"), h=480)
    print(f"COMPARE mean ssim {sum(scores) / len(scores):.3f} over {len(frames)} frames; sheet {os.path.join(out, 'compare_sheet.jpg')} (new | ref)")


def cmd_frames(a: argparse.Namespace) -> None:
    from bsk import measure
    folder = config.set_dir(a.set)
    cfg, take, places = config.load_set(folder), config.load_take(folder), config.load_places(folder)
    need_space(MIN_FREE_GIB)
    ppf = config.frame_places(take, places, cfg["place_key"])
    frames = [int(f) for f in a.frames] or pick_frames(take, ppf)
    conf_path = os.path.join(config.VIDEOS, cfg["video"], "blender_set.json")
    own = a.set == cfg["video"]
    conf = json.load(open(conf_path)) if own and os.path.isfile(conf_path) else blender_set_json(a.set, cfg, take["total"])
    out = a.out or os.path.join(RICKS, "out", f"{a.set}_setstills")
    tmp = os.path.join(out, ".tmp")
    shutil.rmtree(tmp, ignore_errors=True)
    os.makedirs(os.path.join(tmp, "bg"))
    exp = export(a.set, conf, own)
    sz = cfg["sz"]
    if a.sub < 1:
        die("--sub is 1 or more")
    # the page's own switch (render.sh does the same): SZ on = --query (what the page needs), off = sz=0
    query = "&".join(q for q in (conf.get("query", ""), (a.query or cfg.get("page_sz") or "sz=1") if sz else "sz=0") if q)
    render_set(exp, os.path.join(tmp, "bg"), frames, a.samples, query)
    layer = "" if a.set_only else os.path.join(tmp, "layer")
    caps = os.path.join(tmp, "caps") if layer and sz else ""
    if layer:
        os.makedirs(layer)
        if caps:
            os.makedirs(caps)
        render_layer(os.path.normpath(os.path.join(folder, conf["layer"])), layer, frames, cfg["video"], a.sub if sz else 0, caps)
    comp = [PY, "-I", os.path.join(folder, "composite.py"), os.path.join(tmp, "bg"), layer, out,
            "--layer-name", "element-%d.png", "--frames", ",".join(map(str, frames))]
    if layer and sz:
        comp += ["--sub", str(a.sub if a.sub > 1 else 0), "--captions", caps]
    subprocess.run(comp, check=True)
    if a.ref_export:
        compare_with(a, folder, tmp, out, frames)
    shutil.rmtree(tmp, ignore_errors=True)
    looks = []
    for f in frames:
        looks.append(measure.look_line(f"f{f:05d}", measure.load(os.path.join(out, f"f{f:05d}.jpg"))))
    measure.sheet([[os.path.join(out, f"f{f:05d}.jpg") for f in frames]], os.path.join(out, "sheet.jpg"), h=640)
    print("\n".join(looks))
    bad = sum(ln.endswith("dark") for ln in looks)
    print(f"FRAMES {len(frames)} stills in {out} (sheet.jpg); LOOK: {'PASS' if not bad else f'FAIL {bad} grey or dark'}")
    if bad:
        raise SystemExit(1)


def main(argv: list[str] | None = None) -> None:
    ap = argparse.ArgumentParser(prog="ricks blenderset", description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("init"); p.add_argument("set"); p.add_argument("--video"); p.add_argument("--force", action="store_true")
    p = sub.add_parser("take"); p.add_argument("set")
    p = sub.add_parser("build"); p.add_argument("set"); p.add_argument("--quick", action="store_true")
    p = sub.add_parser("check"); p.add_argument("set")
    p = sub.add_parser("frames"); p.add_argument("set"); p.add_argument("frames", nargs="*")
    p.add_argument("--samples", type=int, default=STILL_SAMPLES); p.add_argument("--set-only", action="store_true"); p.add_argument("--out")
    p.add_argument("--ref-export", help="compare with the same frames of this export (a proof)"); p.add_argument("--ref-query", default="")
    p.add_argument("--sub", type=int, default=8, help="SZ: people-layer sub-frame pictures per frame (1 = none)")
    p.add_argument("--query", default="", help="SZ: the page's options with the switch on (default: set.json page_sz, else sz=1)")
    a = ap.parse_args(argv)
    if not a.set.replace("_", "").isalnum():
        die(f"a set name is letters, digits and _: {a.set!r}")
    if a.cmd != "init" and not os.path.isdir(config.set_dir(a.set)):
        die(f"no sets/{a.set} (run ./ricks blenderset init {a.set})")
    {"init": cmd_init, "take": cmd_take, "build": cmd_build, "check": cmd_check, "frames": cmd_frames}[a.cmd](a)


if __name__ == "__main__":
    main()
