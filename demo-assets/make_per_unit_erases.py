#!/usr/bin/env python3
"""Per-unit erased demo frames for the Defensive recognition app.

Deterministic port of the in-app tap-to-erase algorithm (see index.html,
eraseAt): each defender is painted over with the surrounding turf. The disc
is filled by translating real turf from along the mowing stripes, so the
fill keeps grass texture and stripe phase instead of reading as a flat
blurry blob (the old ring-average fill did exactly that, and the blobs
telegraphed where the defenders had been). Only turf pixels are copied in;
anything else falls back to the ring's smooth profile color, so no ghost
body part is painted into the disc. A yard line crossing the disc is
redrawn from the ring's white samples. The seam is feathered over the
outer 6 px. Discs are erased in reverse order so a disc's translation
source is already-erased turf, never a live defender waiting its turn.
No shifted copies of bodies, no blurred blobs, no grey boxes — every
pixel comes from the frame itself.

Usage:
  python3 make_per_unit_erases.py
Writes place-the-front-demo-erased.png,
place-the-secondary-demo-erased.png, and
place-the-backend-demo-erased.png next to the spots JSON in demo-assets.
"""
import math
import random
from PIL import Image

SRC = "/home/hatch/workspace/goals/scouting-report-consulting-business/files/Chris_Screenshots/OL_Play.png"
OUT_DIR = "/home/hatch/workspace/repos/Defensive-recognition-Game-APP/demo-assets"

FRONT = [(0.29, 0.302), (0.38, 0.291), (0.445, 0.344), (0.589, 0.316),
         (0.33, 0.353), (0.365, 0.4), (0.477, 0.467)]
# Second tap on the (0.477, 0.467) linebacker: his torso leans up-right of
# his marked spot and pokes out of the first disc.
FRONT_EXTRA = [(0.50, 0.41)]
SECONDARY = [(0.172, 0.135), (0.286, 0.178), (0.47, 0.17), (0.739, 0.796)]
SECONDARY_EXTRA = []
# Back end (Dec 9, 2026): linebackers appear in BOTH games, so the
# Place the Secondary unit is the secondary 4 PLUS the 4 linebackers
# from the front set. The 3 down linemen stay visible.
BACKEND = SECONDARY + [(0.33, 0.353), (0.365, 0.4), (0.477, 0.467),
                       (0.589, 0.316)]
# Same second tap as the front frame: the (0.477, 0.467) linebacker's
# torso leans up-right of his marked spot and pokes out of the first disc.
BACKEND_EXTRA = [(0.50, 0.41)]
RADIUS_FRAC = 0.032  # same as ERASE_RADIUS_FRAC in index.html
OFFSET = (100, 60)  # translation-fill shift, along the mowing stripes
GRAIN_CHANCE = 0.15


def disc_radius(w):
    return max(10, round(w * RADIUS_FRAC))


def is_white(rgb):
    return rgb[0] > 190 and rgb[1] > 190 and rgb[2] > 190


def is_turf(rgb):
    """Green-dominant pixels only: grass blades and mowing stripes. Jersey
    white, dark pants, shoes, and yard-line white are all excluded, so the
    fill and grain can never speckle the disc with body or line pixels."""
    return rgb[1] > rgb[0] + 5 and rgb[1] > rgb[2] + 5


def line_angle(samples):
    """samples: list of (angle radians, rgb). A yard line through the disc
    shows as white ring samples in two clusters ~180 degrees apart, which
    is one angle modulo 180. Returns (theta, color) or None."""
    whites = [(a, c) for a, c in samples if is_white(c)]
    if len(whites) < 8:
        return None
    sx = sum(math.cos(2 * a) for a, _ in whites)
    sy = sum(math.sin(2 * a) for a, _ in whites)
    strength = math.hypot(sx, sy) / len(whites)
    if strength < 0.7:
        return None
    theta = 0.5 * math.atan2(sy, sx)
    n = len(whites)
    color = tuple(round(sum(c[i] for _, c in whites) / n) for i in range(3))
    return (theta, color)


def angular_profile(samples):
    """Build a fill-color-vs-angle profile from the ring's turf samples.
    A disc that straddles sun and shade (or a yard number) cannot use one
    average color — the sunny side of the disc must be sunny turf and the
    shady side shady turf. Returns (angles, colors, fallback) where angles
    are sorted radians and colors the matching turf colors."""
    turf = sorted((a, c) for a, c in samples if is_turf(c))
    if len(turf) < 10:
        pool = [c for _, c in samples]
        n = len(pool)
        avg = tuple(round(sum(c[i] for c in pool) / n) for i in range(3))
        return ([], [], avg)
    pool = [c for _, c in turf]
    n = len(pool)
    avg = tuple(round(sum(c[i] for c in pool) / n) for i in range(3))
    return ([a for a, _ in turf], [c for _, c in turf], avg)


def profile_color(angles, colors, fallback, theta):
    """Fill color at angle theta: a Gaussian-weighted circular mean of the
    ring's turf samples (sigma 30 degrees). A plain lerp between neighbors
    paints hard wedges — a sun/shade boundary becomes a starburst. The wide
    kernel turns it into a smooth gradient across the disc."""
    if not angles:
        return fallback
    two_pi = 2 * math.pi
    sigma = math.radians(30)
    sw = sr = sg = sb = 0.0
    for a, c in zip(angles, colors):
        d = (theta - a + math.pi) % two_pi - math.pi
        w = math.exp(-(d * d) / (2 * sigma * sigma))
        sw += w; sr += w * c[0]; sg += w * c[1]; sb += w * c[2]
    if sw < 1e-6:
        return fallback
    return (round(sr / sw), round(sg / sw), round(sb / sw))


def erase_one(canvas, nx, ny):
    w, h = canvas.size
    px = max(0.0, min(1.0, nx)) * w
    py = max(0.0, min(1.0, ny)) * h
    r = disc_radius(w)
    pxs = canvas.load()
    # Ring samples at 1.35r (96 points) for fill color, grain, and line.
    samples = []
    for i in range(96):
        a = (i / 96) * math.pi * 2
        sx = round(px + math.cos(a) * r * 1.35)
        sy = round(py + math.sin(a) * r * 1.35)
        if 0 <= sx < w and 0 <= sy < h:
            samples.append((a, pxs[sx, sy][:3]))
    if not samples:
        return canvas
    angles, colors, avg = angular_profile(samples)
    line = line_angle(samples)
    sin_t = math.sin(line[0]) if line else 0.0
    cos_t = math.cos(line[0]) if line else 1.0
    x0 = max(0, math.floor(px - r)); y0 = max(0, math.floor(py - r))
    x1 = min(w, math.ceil(px + r)); y1 = min(h, math.ceil(py + r))
    for gy in range(y0, y1):
        for gx in range(x0, x1):
            dx = gx - px; dy = gy - py
            d = math.hypot(dx, dy)
            if d > r:
                continue
            edge = 1.0 if d <= r - 6 else (r - d) / 6.0
            theta = math.atan2(dy, dx)
            if line and abs(-dx * sin_t + dy * cos_t) <= 2:
                target = line[1]
            else:
                # Translation fill: copy real surrounding turf shifted along
                # the mowing-stripe direction, so the fill keeps the grass
                # texture and the stripe phase instead of reading as a flat
                # blurry blob. (A radial mirror made a visible swirl.) Only
                # turf pixels are copied in; anything else (a nearby body, a
                # yard number, paint) falls back to the smooth profile color,
                # so no ghost body part is ever painted into the disc.
                sox, soy = OFFSET
                srx, sry = gx + sox, gy + soy
                if 0 <= srx < w and 0 <= sry < h and is_turf(pxs[srx, sry][:3]):
                    target = pxs[srx, sry][:3]
                else:
                    target = profile_color(angles, colors, avg, theta)
            orig = pxs[gx, gy][:3]
            pxs[gx, gy] = tuple(
                round(orig[i] + (target[i] - orig[i]) * edge) for i in range(3))
    return canvas


def build(spots, out_name, extra=()):
    random.seed(7)  # deterministic grain, same output every run
    canvas = Image.open(SRC).convert("RGB")
    # Erase in reverse order: the translation fill samples down-right, so a
    # disc's source region must already be erased turf, never a live
    # defender waiting its turn (which the turf guard would turn into a
    # smooth fallback patch).
    for x, y in reversed(list(spots) + list(extra)):
        canvas = erase_one(canvas, x, y)
    path = f"{OUT_DIR}/{out_name}"
    canvas.save(path, "PNG")
    print(f"wrote {path}  size={canvas.size}")
    return canvas


if __name__ == "__main__":
    build(FRONT, "place-the-front-demo-erased.png", FRONT_EXTRA)
    build(SECONDARY, "place-the-secondary-demo-erased.png", SECONDARY_EXTRA)
    build(BACKEND, "place-the-backend-demo-erased.png", BACKEND_EXTRA)
