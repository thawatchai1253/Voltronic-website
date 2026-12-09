"""Cut the studio backdrop off catalog photos for the shop page.

Reads each product's primary image and writes a cropped PNG with a
transparent background to products_img/shop/<id>.png. Originals stay put.
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "products_img"
OUT = SRC / "shop"
MAX_SIDE = 1200


def cut(path):
    im = np.asarray(Image.open(path).convert("RGB")).astype(np.float32)
    height, width, _ = im.shape
    yy, xx = np.mgrid[0:height, 0:width].astype(np.float32)
    chroma = im.max(2) - im.min(2)
    luma = im.mean(2)
    edge = (xx < width * 0.14) | (xx > width * 0.86) | (yy < height * 0.14) | (yy > height * 0.84)
    sample = edge & (chroma < 48) & (luma > 165)
    if int(sample.sum()) < 500:
        raise RuntimeError("backdrop sample is too small")

    def features(x, y):
        xn = x / (width - 1)
        yn = y / (height - 1)
        return np.stack([np.ones_like(xn), xn, yn, xn * yn, xn * xn, yn * yn], 1)

    design = features(xx[sample], yy[sample])
    coef = np.stack(
        [np.linalg.lstsq(design, im[:, :, channel][sample], rcond=None)[0] for channel in range(3)],
        1,
    )
    predicted = (features(xx.ravel(), yy.ravel()) @ coef).reshape(height, width, 3)
    residual = np.linalg.norm(im - predicted, axis=2)
    hard = residual > 26
    labels, count = ndimage.label(hard)
    if count == 0:
        raise RuntimeError("no product pixels")
    sizes = np.bincount(labels.ravel())
    sizes[0] = 0
    mask = ndimage.binary_fill_holes(labels == int(sizes.argmax()))
    body = mask & ((luma < 125) | (chroma > 58))
    last = np.where(body, yy, -1).max(0)
    glow = (yy > np.broadcast_to(last, (height, width)) + 2) & (luma > 145) & (chroma < 70)
    mask = ndimage.binary_fill_holes(ndimage.binary_opening(mask & ~glow, iterations=1))
    alpha = np.clip(ndimage.gaussian_filter(mask.astype(np.float32), 0.7), 0, 1)
    alpha = np.where(glow, 0, alpha)
    rows, cols = np.where(alpha > 0.25)
    pad = 18
    top, bottom = max(0, int(rows.min()) - pad), min(height, int(rows.max()) + pad)
    left, right = max(0, int(cols.min()) - pad), min(width, int(cols.max()) + pad)
    crop = np.dstack([im[top:bottom, left:right], alpha[top:bottom, left:right] * 255]).astype(np.uint8)
    image = Image.fromarray(crop)
    image.thumbnail((MAX_SIDE, MAX_SIDE), Image.Resampling.LANCZOS)
    return image


def main():
    OUT.mkdir(exist_ok=True)
    products = json.loads((ROOT / "data" / "products.json").read_text(encoding="utf-8"))["products"]
    for product in products:
        filename = product.get("image")
        if not filename:
            continue
        image = cut(SRC / filename)
        image.save(OUT / (product["id"] + ".png"), optimize=True)
        print(product["id"], image.size)


if __name__ == "__main__":
    main()
