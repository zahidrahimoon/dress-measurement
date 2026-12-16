"""Draw what was measured on the front photo: outline, joints, and the width rows with cm labels.
Returned to the caller as a JPEG data URI; nothing is written to disk."""
import base64
import io

import numpy as np
from PIL import Image, ImageDraw

from . import geometry as G

TEAL, TAPE, RED = (11, 85, 99), (255, 210, 63), (214, 69, 61)
JOINTS = (G.L_SH, G.R_SH, G.L_EL, G.R_EL, G.L_WR, G.R_WR, G.L_HIP, G.R_HIP, G.L_KN, G.R_KN, G.L_AN, G.R_AN)


def render(rgb, view: G.View, lines: dict, body: dict, max_side=900):
    im = Image.fromarray(rgb).convert("RGB")
    tint = Image.new("RGB", im.size, TEAL)
    im = Image.composite(Image.blend(im, tint, 0.35), im, Image.fromarray((view.mask * 255).astype(np.uint8)))
    d = ImageDraw.Draw(im)
    r = max(4, im.size[1] // 200)
    lw = max(3, im.size[1] // 300)
    for a, b in ((G.L_SH, G.L_EL), (G.L_EL, G.L_WR), (G.R_SH, G.R_EL), (G.R_EL, G.R_WR), (G.L_SH, G.R_SH)):
        d.line((tuple(view.kp[a]), tuple(view.kp[b])), fill=TAPE, width=lw)
    for i in JOINTS:
        x, y = view.kp[i]
        d.ellipse((x - r, y - r, x + r, y + r), fill=RED)
    for name, (y, left, right) in lines.items():
        d.line(((left, y), (right, y)), fill=TAPE, width=lw)
        label = f"{name} {body[name]:.1f} cm" if name in body else name
        d.text((right + 2 * r, y - 3 * r), label, fill=(0, 0, 0), font_size=max(14, im.size[1] // 45))
    d.line(((0, view.top), (im.size[0], view.top)), fill=RED, width=1)
    d.line(((0, view.bottom), (im.size[0], view.bottom)), fill=RED, width=1)
    im.thumbnail((max_side, max_side))
    buf = io.BytesIO()
    im.save(buf, "JPEG", quality=80)
    return "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode()
