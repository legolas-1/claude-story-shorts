"""faces.py heads.json img1 [img2 ...]: per face, the mean colour of its lower face (features, ink, hats and hair
left out), its hue and saturation, and the share of cool-blue pixels. One image per frame entry, in order."""
import json, sys, colorsys
import numpy as np
from PIL import Image
data = json.load(open(sys.argv[1])); imgs = sys.argv[2:]
def look(p, l):
    p, l = np.array(p, float), np.array(l, float); f = l - p; f /= np.linalg.norm(f)
    r = np.cross(f, [0, 1, 0]); r /= np.linalg.norm(r); u = np.cross(r, f); return p, r, u, f
flags = 0; rows = []
for entry, path in zip(data, imgs):
    im = np.asarray(Image.open(path).convert('RGB'), float) / 255; H, W = im.shape[:2]
    p, r, u, f = look(entry['cam']['p'], entry['cam']['l']); foc = H / 2 / np.tan(np.radians(entry['cam']['fov']) / 2)
    for h in entry['heads']:
        d = np.array(h['c']) - p; z = d @ f
        if z <= 0.3: continue
        x = W / 2 + foc * (d @ r) / z; y = H / 2 - foc * (d @ u) / z; rad = foc * h['r'] / z
        cx, cy = x, y + 0.28 * rad   # the lower face: under the hat's brim, round the mouth and the cheeks
        if rad < 14 or not (rad < cx < W - rad and rad < cy < H - rad): continue
        yy, xx = np.mgrid[0:H, 0:W]; m = (xx - cx) ** 2 + (yy - cy) ** 2 < (0.58 * rad) ** 2
        px = im[m]; hsv = np.array([colorsys.rgb_to_hsv(*q) for q in px[:: max(1, len(px) // 3000)]])
        keep = (hsv[:, 2] > 0.42) & (hsv[:, 1] < 0.45)   # no ink, no features, no hair, no saturated cloth
        if keep.sum() < 30: continue
        k = hsv[keep]; mean = px[:: max(1, len(px) // 3000)][keep].mean(0); mh, ms, mv = colorsys.rgb_to_hsv(*mean)
        blue = ((k[:, 0] * 360 > 190) & (k[:, 0] * 360 < 260) & (k[:, 1] > 0.08)).mean()
        flag = (190 < mh * 360 < 260) or blue > 0.5
        flags += flag
        rows.append((entry['f'], h['name'], round(mh * 360), round(ms, 3), round(mv, 3), round(float(blue), 2), 'FLAG' if flag else 'ok'))
for q in rows: print(*q)
hues = [q[2] for q in rows]; sats = [q[3] for q in rows]; blues = [q[5] for q in rows]
print(f'FACES {len(rows)}  hue median {np.median(hues):.0f}  sat median {np.median(sats):.3f}  blue share median {np.median(blues):.2f} max {max(blues):.2f}  flagged {flags}')
