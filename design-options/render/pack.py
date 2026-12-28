"""Turns the rendered PNGs into the small cut-outs the page uses. pack.py <png_dir, one folder per mode> <out_dir>"""
import sys, os, glob
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
src, out = sys.argv[1:3]
def soft(a):  # the floor shadow fades out before the picture's edge, so no frame is visible on the page
    h, w = a.shape[:2]; y, x = np.mgrid[0:h, 0:w]
    d = np.minimum(np.minimum(x, w - 1 - x) / (w * .24), np.minimum(y, h - 1 - y) / (h * .085)).clip(0, 1); d = d * d * (3 - 2 * d)
    solid = (a[..., 3] > 235)[..., None]
    a[..., 3:] = np.where(solid, a[..., 3:], a[..., 3:] * d[..., None]).astype(np.uint8)
    al = a[..., 3].astype(float); a[..., 3] = np.where(al < 14, np.maximum(0, (al - 5) * 14 / 9), al).astype(np.uint8)  # drop render haze
    return a
def one(job):
    f, mode = job; a = soft(np.array(Image.open(f).convert("RGBA"))); n = os.path.basename(f)[:3]
    if mode == "hero":
        a[..., 3] = (a[..., 3] * np.clip(np.arange(a.shape[0]) / (a.shape[0] * .03), 0, 1)[:, None]).astype(np.uint8)  # things leave through the top softly
        im = Image.fromarray(a); im.save(f"{out}/{n}.webp", quality=84, alpha_quality=79, method=6); im.resize((560, 700), Image.LANCZOS).save(f"{out}/s/{n}.webp", quality=80, alpha_quality=79, method=6)
    else: Image.fromarray(a).save(f"{out}/{mode}/{n}.webp", quality=84, alpha_quality=79, method=6)
if __name__ == "__main__":
    jobs = []
    for mode in ("hero", "nails", "clothes", "skin", "hair"):
        os.makedirs(f"{out}/{'s' if mode == 'hero' else mode}", exist_ok=True); jobs += [(f, mode) for f in sorted(glob.glob(f"{src}/{mode}/*.png"))]
    with ProcessPoolExecutor(8) as p: list(p.map(one, jobs))
# needle.webp (home-v3) is needle/000.png cropped, thinned and given polished-steel bands: see needle.py
