"""Person mask + 2D keypoints from a photo.

Models (both Apache-2.0, run on Google's LiteRT/TFLite runtime, CPU, no TensorFlow needed):
- MoveNet SinglePose Thunder: 17 COCO keypoints.
- DeepLabV3 MobileNet (PASCAL VOC, class 15 = person): person mask.
Both run on a square crop around the person, found by a first MoveNet pass on the whole photo.
Keypoints are returned in MediaPipe's 33-point numbering so geometry.py is model-independent.
"""
import io
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps
from scipy import ndimage

MODELS = Path(__file__).resolve().parent / "models"
URLS = {
    "movenet_thunder_f16.tflite": "https://tfhub.dev/google/lite-model/movenet/singlepose/thunder/tflite/float16/4?lite-format=tflite",
    "deeplabv3_257_mv_gpu.tflite": "https://storage.googleapis.com/download.tensorflow.org/models/tflite/gpu/deeplabv3_257_mv_gpu.tflite",
}
MAX_SIDE = 1024  # same working size as the on-device (TypeScript) port
PERSON = 15
PRIOR_RATIO = 2.25
# COCO index -> MediaPipe index
COCO_TO_MP = {0: 0, 5: 11, 6: 12, 7: 13, 8: 14, 9: 15, 10: 16, 11: 23, 12: 24, 13: 25, 14: 26, 15: 27, 16: 28}

_nets = {}


def _net(name):
    if name not in _nets:
        from ai_edge_litert.interpreter import Interpreter

        path = MODELS / name
        if not path.exists():
            MODELS.mkdir(exist_ok=True)
            urllib.request.urlretrieve(URLS[name], path)
        it = Interpreter(model_path=str(path), num_threads=4)
        it.allocate_tensors()
        _nets[name] = it
    return _nets[name]


def _run(name, x):
    it = _net(name)
    inp = it.get_input_details()[0]
    it.set_tensor(inp["index"], x.astype(inp["dtype"]))
    it.invoke()
    return it.get_tensor(it.get_output_details()[0]["index"])


def load_image(data: bytes) -> np.ndarray:
    """Bytes -> RGB array, EXIF rotation applied, longest side <= MAX_SIDE."""
    img = ImageOps.exif_transpose(Image.open(io.BytesIO(data))).convert("RGB")
    img.thumbnail((MAX_SIDE, MAX_SIDE))
    return np.asarray(img)


def _square(rgb, cx, cy, side):
    """Square crop centred on (cx, cy), padded with white outside the photo. Returns crop, x0, y0."""
    x0, y0 = int(round(cx - side / 2)), int(round(cy - side / 2))
    side = int(round(side))
    out = np.full((side, side, 3), 255, np.uint8)
    h, w = rgb.shape[:2]
    sx0, sy0, sx1, sy1 = max(x0, 0), max(y0, 0), min(x0 + side, w), min(y0 + side, h)
    out[sy0 - y0 : sy1 - y0, sx0 - x0 : sx1 - x0] = rgb[sy0:sy1, sx0:sx1]
    return out, x0, y0


def _movenet(crop):
    size = 256
    x = np.asarray(Image.fromarray(crop).resize((size, size), Image.BILINEAR))[None]
    k = _run("movenet_thunder_f16.tflite", x)[0, 0]  # (17, 3): y, x, score in [0, 1]
    s = crop.shape[0]
    return np.c_[k[:, 1] * s, k[:, 0] * s], k[:, 2]


def _deeplab_prob(crop):
    """Person probability on the model's 257x257 grid."""
    size = 257
    x = np.asarray(Image.fromarray(crop).resize((size, size), Image.BILINEAR), np.float32)[None] / 127.5 - 1
    logits = _run("deeplabv3_257_mv_gpu.tflite", x)[0]  # (257, 257, 21)
    e = np.exp(logits - logits.max(-1, keepdims=True))
    return (e[..., PERSON] / e.sum(-1)).astype(np.float32)


def _deeplab(crop):
    p = _deeplab_prob(crop)
    s = crop.shape[0]
    return np.asarray(Image.fromarray(p, "F").resize((s, s), Image.BILINEAR)) > 0.5


def _subsample(x, n=20000):
    """Every step-th row: deterministic, and easy to reproduce in the TypeScript port."""
    step = max(1, -(-len(x) // n))
    return x[::step]


def _kmeans(x, k, iters=8):
    """Plain k-means; initial centres = points spread evenly in brightness order (deterministic)."""
    order = np.argsort(x.sum(1), kind="stable")
    c = x[order[np.linspace(0, len(x) - 1, k).astype(int)]]
    for _ in range(iters):
        lab = ((x[:, None] - c[None]) ** 2).sum(-1).argmin(1)
        c = np.array([x[lab == j].mean(0) if (lab == j).any() else c[j] for j in range(k)])
    return c


def _skeleton(shape, kp, vis, width):
    """Thick lines along the limbs and a filled torso quad: pixels that are surely the body.
    Rasterised explicitly (distance to each segment, scanline fill) so the TypeScript port in
    app/src/measure/perception.ts draws exactly the same pixels."""
    h, w = shape
    out = np.zeros(shape, bool)
    half = max(2, int(width)) / 2

    def seg(a, b):
        dx, dy = b[0] - a[0], b[1] - a[1]
        len2 = dx * dx + dy * dy
        x0, x1 = max(0, int(np.floor(min(a[0], b[0]) - half))), min(w - 1, int(np.ceil(max(a[0], b[0]) + half)))
        y0, y1 = max(0, int(np.floor(min(a[1], b[1]) - half))), min(h - 1, int(np.ceil(max(a[1], b[1]) + half)))
        if x1 < x0 or y1 < y0:
            return
        yy, xx = np.mgrid[y0 : y1 + 1, x0 : x1 + 1].astype(np.float64)
        px, py = xx - a[0], yy - a[1]
        t = (px * dx + py * dy) / len2 if len2 else np.zeros_like(px)
        ex, ey = px - t * dx, py - t * dy
        out[y0 : y1 + 1, x0 : x1 + 1] |= (t >= 0) & (t <= 1) & (ex * ex + ey * ey <= half * half)

    limbs = [(5, 7), (7, 9), (6, 8), (8, 10), (11, 13), (13, 15), (12, 14), (14, 16), (5, 6), (11, 12)]
    for a, b in limbs:
        if vis[a] > 0.2 and vis[b] > 0.2:
            seg(kp[a], kp[b])
    if min(vis[[0, 5, 6]]) > 0.2:  # neck: nose to the middle of the shoulders
        seg(kp[0], (kp[5] + kp[6]) / 2)
    if min(vis[[5, 6, 11, 12]]) > 0.2:  # torso, shrunk 15% toward its centre
        quad = kp[[5, 6, 12, 11]].astype(np.float64)
        c = quad.mean(0)
        q = c + 0.85 * (quad - c)
        for y in range(max(0, int(np.floor(q[:, 1].min()))), min(h - 1, int(np.ceil(q[:, 1].max()))) + 1):
            xs = []
            for i in range(4):
                (ax, ay), (bx, by) = q[i], q[(i + 1) % 4]
                if (ay <= y < by) or (by <= y < ay):
                    xs.append(ax + (y - ay) * (bx - ax) / (by - ay))
            xs.sort()
            for i in range(0, len(xs) - 1, 2):
                x0, x1 = max(0, int(np.ceil(xs[i]))), min(w - 1, int(np.floor(xs[i + 1])))
                if x1 >= x0:
                    out[y, x0 : x1 + 1] = True
    return out


def _refine(crop, coarse, kp, vis):
    """GrabCut-style refinement: colour models from sure-body and sure-background pixels decide the rest.

    Works best against a plain background that contrasts with the clothes (the capture guide asks for it)."""
    s = crop.shape[0]
    body_h = s / 1.3
    sure_fg = _skeleton(coarse.shape, kp, vis, 0.025 * body_h)
    near = ndimage.binary_dilation(coarse | sure_fg, iterations=max(1, int(0.05 * body_h)))
    sure_bg = ~near
    sure_bg[:2], sure_bg[-2:], sure_bg[:, :2], sure_bg[:, -2:] = True, True, True, True
    sure_fg &= ~sure_bg
    img = crop.astype(np.float32)
    fg, bg = _subsample(img[sure_fg]), _subsample(img[sure_bg])
    cf, cb = _kmeans(fg, 6), _kmeans(bg, 6)
    unk = ~(sure_fg | sure_bg)
    px = img[unk]
    dist = lambda c: ((px[:, None] - c[None]) ** 2).sum(-1).min(1)  # noqa: E731
    # the model's rough outline is the prior: inside it a pixel stays body unless its colour is clearly
    # background, outside it must be clearly body (squared distances, so 2.25 = 1.5x in colour distance)
    df, db = dist(cf), dist(cb)
    inside = coarse[unk]
    out = sure_fg.copy()
    out[unk] = np.where(inside, df < PRIOR_RATIO * db, PRIOR_RATIO * df < db)
    out = ndimage.binary_opening(out, iterations=2)
    out = ndimage.binary_closing(out, iterations=2)
    return out


def detect(rgb: np.ndarray):
    """Returns (mask bool HxW, keypoints (33,2) px, visibility (33,), people_count)."""
    h, w = rgb.shape[:2]
    # pass 1: whole photo, padded square
    crop, x0, y0 = _square(rgb, w / 2, h / 2, max(h, w))
    kp, sc = _movenet(crop)
    good = sc > 0.2
    if good.sum() < 8:
        raise ValueError("no person detected")
    kp += (x0, y0)
    # pass 2: square crop around the person (head is above the nose; pad generously)
    lo, hi = kp[good].min(0), kp[good].max(0)
    body_h = hi[1] - lo[1]
    top, bottom = lo[1] - 0.18 * body_h, hi[1] + 0.06 * body_h
    side = max(bottom - top, hi[0] - lo[0]) * 1.12
    crop, x0, y0 = _square(rgb, (lo[0] + hi[0]) / 2, (top + bottom) / 2, side)
    kp2, sc2 = _movenet(crop)
    m = _refine(crop, _deeplab(crop), kp2, sc2)

    mask = np.zeros((h, w), bool)
    sx0, sy0 = max(x0, 0), max(y0, 0)
    sx1, sy1 = min(x0 + crop.shape[1], w), min(y0 + crop.shape[0], h)
    mask[sy0:sy1, sx0:sx1] = m[sy0 - y0 : sy1 - y0, sx0 - x0 : sx1 - x0]
    lab, n = ndimage.label(mask)
    if n == 0:
        raise ValueError("no person outline found")
    sizes = ndimage.sum(mask, lab, range(1, n + 1))
    mask = lab == (1 + int(np.argmax(sizes)))
    mask = ndimage.binary_fill_holes(mask)
    people = int((sizes > 0.15 * sizes.max()).sum())

    kp33, vis = np.zeros((33, 2)), np.zeros(33)
    for c, i in COCO_TO_MP.items():
        kp33[i] = kp2[c] + (x0, y0)
        vis[i] = sc2[c]
    return mask, kp33, vis, people
