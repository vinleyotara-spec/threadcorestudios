#!/usr/bin/env python3
"""
Cleans up the site's photos: reduces JPEG noise, enlarges small ones (at most 2x),
corrects exposure and contrast gently, and sharpens. It never invents detail.

Originals live in assets/photo-originals/<folder>/ and are never modified; the
results are written to public/images/<folder>/. To add a photo, put the original
in assets/photo-originals/work/ and run:

    pip install opencv-python-headless numpy
    python3 scripts/enhance-photos.py            # all photos
    python3 scripts/enhance-photos.py name.jpg   # just one
"""
import sys
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
TARGET_WIDTH = 1200
MAX_SCALE = 2.0


def enhance(img):
    # 1. remove compression noise (mild, so texture such as stitching survives)
    img = cv2.fastNlMeansDenoisingColored(img, None, 3, 4, 7, 21)
    # 2. enlarge small photos with a high-quality filter
    scale = min(MAX_SCALE, TARGET_WIDTH / img.shape[1])
    if scale > 1.02:
        img = cv2.resize(img, None, fx=scale, fy=scale, interpolation=cv2.INTER_LANCZOS4)
    # 3. exposure and local contrast on lightness only, so colours do not shift
    lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB)
    L, a, b = cv2.split(lab)
    lo, hi = np.percentile(L, (0.5, 99.5))
    stretched = np.clip((L.astype(np.float32) - lo) * 255.0 / max(hi - lo, 150), 0, 255)
    L = cv2.addWeighted(L.astype(np.float32), 0.45, stretched, 0.55, 0).astype(np.uint8)
    local = cv2.createCLAHE(clipLimit=1.3, tileGridSize=(8, 8)).apply(L)
    L = cv2.addWeighted(L, 0.78, local, 0.22, 0)
    # 4. a touch more colour
    a = np.clip((a.astype(np.float32) - 128) * 1.05 + 128, 0, 255).astype(np.uint8)
    b = np.clip((b.astype(np.float32) - 128) * 1.05 + 128, 0, 255).astype(np.uint8)
    img = cv2.cvtColor(cv2.merge((L, a, b)), cv2.COLOR_LAB2BGR)
    # 5. sharpen edges, leaving flat areas (backdrops) alone
    blur = cv2.GaussianBlur(img, (0, 0), 1.1)
    sharp = cv2.addWeighted(img, 1.6, blur, -0.6, 0)
    flat = np.max(cv2.absdiff(img, blur), axis=2) < 3
    sharp[flat] = img[flat]
    return sharp


def main():
    only = set(sys.argv[1:])
    for src in sorted((ROOT / "assets" / "photo-originals").glob("*/*.jpg")):
        if only and src.name not in only:
            continue
        img = cv2.imread(str(src), cv2.IMREAD_COLOR)
        out = enhance(img)
        dst = ROOT / "public" / "images" / src.parent.name / src.name
        cv2.imwrite(str(dst), out, [cv2.IMWRITE_JPEG_QUALITY, 91, cv2.IMWRITE_JPEG_PROGRESSIVE, 1])
        print(f"{src.parent.name}/{src.name:34s} {img.shape[1]}x{img.shape[0]} -> {out.shape[1]}x{out.shape[0]}")


if __name__ == "__main__":
    main()
