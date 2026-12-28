"""Kokoro voice for a reference Shorts video: one clip per script line, joined with short gaps.

usage: python kokoro_voice.py <script.txt> <out.wav> [speed] [voice]
script.txt lines start with a [shot] marker. Gaps: 0.18 s between lines, 0.35 s before the [turn] line
(the kit allows pauses up to ~0.4 s). Writes 24 kHz mono 16-bit WAV and prints per-line timings."""
import sys, re, wave, json, os, pathlib
import numpy as np
from kokoro_onnx import Kokoro

GAP, TURN_GAP = 0.14, 0.32
script, out = sys.argv[1], sys.argv[2]
speed = float(sys.argv[3]) if len(sys.argv) > 3 else 1.25
voice = sys.argv[4] if len(sys.argv) > 4 else 'am_michael'
models = pathlib.Path(os.environ['KOKORO_DIR'])
k = Kokoro(str(models / 'kokoro-v1.0.onnx'), str(models / 'voices-v1.0.bin'))
parts, info, t, rate = [], [], 0.0, 24000
for raw in open(script):
    m = re.match(r'\s*\[(\w+)\]\s*(.+)', raw)
    if not m:
        continue
    shot, text = m.group(1), m.group(2).strip()
    if parts:
        gap = TURN_GAP if shot == 'turn' else GAP
        parts.append(np.zeros(int(gap * rate), dtype=np.float32)); t += gap
    s, rate = k.create(text, voice=voice, speed=speed, lang='en-us')
    s = np.asarray(s, dtype=np.float32)
    nz = np.nonzero(np.abs(s) > 0.003)[0]          # trim the model's own lead/tail silence
    if len(nz):
        s = s[max(0, nz[0] - int(0.08 * rate)): nz[-1] + int(0.06 * rate)]
    info.append({'shot': shot, 'start': round(t, 2), 'sec': round(len(s) / rate, 2), 'words': len(text.split())})
    parts.append(s); t += len(s) / rate
audio = np.concatenate(parts)
with wave.open(out, 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate)
    w.writeframes((np.clip(audio, -1, 1) * 32767).astype('<i2').tobytes())
print(json.dumps(info)); print('total', round(len(audio) / rate, 2), 's')
