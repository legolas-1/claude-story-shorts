"""Texture prep for the live materials: duplicate files share one texture, flat maps become a constant (no texture),
the rest are capped at MAX px. Writes out/tex.json: image name -> {file} or {const: [r,g,b]}.
    ../../.venv/bin/python prep_tex.py out"""
import hashlib, json, os, sys
import numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
out = sys.argv[1]; MAX = int(sys.argv[2]) if len(sys.argv) > 2 else 2048
d = json.load(open(f"{out}/scene.json"))
# full size only where it shows: images behind Base Color or Normal; roughness, metal and height maps, and the train's
# many maps, are halved (GPU memory)
big = set()
for mn, m in d["materials"].items():
    if mn.lower().startswith(("engine", "tend", "wheels", "trim", "main-engine")): continue
    for n in m["nodes"].values():
        if n["type"] != "BSDF_PRINCIPLED": continue
        stack = [i["l"][0] for i in n["in"] if "l" in i and i["n"] in ("Base Color", "Normal")]; done = set()
        while stack:
            k = stack.pop()
            if k in done: continue
            done.add(k); x = m["nodes"][k]
            if x["type"] == "TEX_IMAGE": big.add(x["image"])
            stack += [i["l"][0] for i in x["in"] if "l" in i]
seen, res = {}, {}
for name, im in d["images"].items():
    f = im.get("file")
    if not f: res[name] = {"const": [0.5, 0.5, 0.5]}; continue
    p = f"{out}/tex/{f}"
    if f.endswith(".exr") and open(p, "rb").read(4) != b"\x76\x2f\x31\x01":   # a JPEG packed under an .exr name
        f = f[:-4] + ".jpg"; q = f"{out}/tex/{f}"; open(q, "wb").write(open(p, "rb").read()); p = q
    h = hashlib.md5(open(p, "rb").read()).hexdigest() + str(im["srgb"])
    cap = MAX if name in big else MAX // 2
    if h not in seen:
        e = {"file": f, "srgb": im["srgb"]}
        if not f.endswith(".exr"):
            a = Image.open(p)
            s = np.asarray(a.convert("RGB").resize((64, 64)), np.float32)
            if s.std(axis=(0, 1)).max() < 0.6 and "A" not in a.getbands():
                e = {"const": (s.mean(axis=(0, 1)) / 255).tolist(), "srgb": im["srgb"]}
            elif max(a.size) > cap or a.mode in ("I;16", "I", "F"):
                a = a.convert("RGBA" if "A" in a.getbands() else "RGB"); a.thumbnail((cap, cap), Image.LANCZOS)
                e["file"] = f.rsplit(".", 1)[0] + "_r.png"; a.save(f"{out}/tex/{e['file']}")
        seen[h] = e
    res[name] = seen[h]
json.dump(res, open(f"{out}/tex.json", "w"))
files = {v["file"] for v in res.values() if "file" in v}
print(len(res), "images ->", len(files), "textures,", sum("const" in v for v in seen.values()), "flat maps dropped")
