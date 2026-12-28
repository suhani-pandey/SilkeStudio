"""Polishes the rendered needle: python3 needle.py <needle/000.png> <out.webp>. The light bands follow its round shape."""
import sys
import numpy as np
from PIL import Image
im = Image.open(sys.argv[1]).convert("RGBA"); a = np.array(im).astype(float); y, x = np.where(a[..., 3] > 20)
a = a[y.min() - 2:y.max() + 3, x.min() - 2:x.max() + 3]; h, w = a.shape[:2]
stops, tones = [0, .12, .3, .42, .55, .72, .88, 1], [70, 150, 250, 235, 120, 74, 150, 105]
for c in range(w):
    r = np.where(a[:, c, 3] > 20)[0]
    if len(r): a[:, c, :3] = np.interp((np.arange(h) - r[0]) / max(1, r[-1] - r[0]), stops, tones)[:, None] * np.array([.98, .99, 1.02])
im = Image.fromarray(a.clip(0, 255).astype(np.uint8)); im.resize((520, 16), Image.LANCZOS).save(sys.argv[2], quality=90)
