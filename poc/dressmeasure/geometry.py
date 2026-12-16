"""Pure geometry: person mask + 2D keypoints -> body dimensions in cm.

Keypoints follow MediaPipe Pose (33 points, pixel x/y). Only these are used:
11/12 shoulders, 13/14 elbows, 15/16 wrists, 23/24 hips, 25/26 knees, 27/28 ankles.
"""
from dataclasses import dataclass, field

import numpy as np

L_SH, R_SH, L_EL, R_EL, L_WR, R_WR = 11, 12, 13, 14, 15, 16
L_HIP, R_HIP, L_KN, R_KN, L_AN, R_AN = 23, 24, 25, 26, 27, 28


@dataclass
class View:
    mask: np.ndarray  # bool HxW, True = person
    kp: np.ndarray  # (33, 2) pixel x, y
    top: int = 0
    bottom: int = 0
    notes: list = field(default_factory=list)

    def __post_init__(self):
        rows = np.where(self.mask.sum(1) > 2)[0]
        if len(rows) == 0:
            raise ValueError("empty person mask")
        self.top, self.bottom = int(rows[0]), int(rows[-1])

    @property
    def px_height(self):
        return self.bottom - self.top + 1

    def y(self, a, b):
        return (self.kp[a, 1] + self.kp[b, 1]) / 2

    def x(self, a, b):
        return (self.kp[a, 0] + self.kp[b, 0]) / 2


def ellipse_perimeter(a, b):
    """Ramanujan's second approximation; a, b are semi-axes."""
    h = ((a - b) / (a + b)) ** 2
    return np.pi * (a + b) * (1 + 3 * h / (10 + np.sqrt(4 - 3 * h)))


def run_at(mask, y, x):
    """(left, right) of the contiguous True run in row y that contains x (or is nearest to it)."""
    row = mask[int(round(y))]
    xs = np.where(row)[0]
    if len(xs) == 0:
        return None
    x = int(xs[np.argmin(np.abs(xs - x))]) if not row[int(round(x))] else int(round(x))
    left = x
    while left > 0 and row[left - 1]:
        left -= 1
    right = x
    while right < len(row) - 1 and row[right + 1]:
        right += 1
    return left, right


def _poly_x(points, y):
    """x where a polyline of (x, y) points crosses height y; None if outside its y-range."""
    for (x0, y0), (x1, y1) in zip(points[:-1], points[1:]):
        if min(y0, y1) <= y <= max(y0, y1) and y1 != y0:
            return x0 + (x1 - x0) * (y - y0) / (y1 - y0)
    return None


def torso_width(v: View, y):
    """Torso width at row y in the front view, clipped at the arm centre lines (A-pose)."""
    span = torso_span(v, y)
    return (span[1] - span[0] + 1, span[2] or span[3]) if span else (None, False)


def torso_span(v: View, y):
    """(left, right, left_clipped, right_clipped) of the torso at row y; None if no body there."""
    cx = v.x(L_HIP, R_HIP)
    r = run_at(v.mask, y, cx)
    if r is None:
        return None
    left, right = r
    cl = cr = False
    for arm in ((L_SH, L_EL, L_WR), (R_SH, R_EL, R_WR)):
        ax = _poly_x([tuple(v.kp[i]) for i in arm], y)
        if ax is None:
            continue
        if ax < cx and left < ax:
            left, cl = int(ax), True
        if ax > cx and right > ax:
            right, cr = int(ax), True
    return left, right, cl, cr


def arm_half_width(v: View, arm, y_from):
    """Half the horizontal thickness of an arm, read at the first row below y_from where the arm
    hangs free of the torso (searching down to the wrist). None if it never separates."""
    pts = [tuple(v.kp[i]) for i in arm]
    cx = v.x(L_HIP, R_HIP)
    for y in range(int(y_from), int(v.kp[arm[2], 1])):
        ax = _poly_x(pts, y)
        if ax is None:
            continue
        ra, rt = run_at(v.mask, y, ax), run_at(v.mask, y, cx)
        if ra and rt and ra != rt:
            return (ra[1] - ra[0] + 1) / 2
    return None


def chest_span(v: View, y, half_arms):
    """Torso span at row y; where an arm is joined to the torso, the clip at the arm centre line
    is moved inward by half the arm's thickness."""
    sp = torso_span(v, y)
    if not sp:
        return None
    left, right, cl, cr = sp
    if cl and half_arms[0]:
        left += half_arms[0]
    if cr and half_arms[1]:
        right -= half_arms[1]
    return left, right, cl and not half_arms[0], cr and not half_arms[1]


def band(fn, y0, half, step=1):
    """Median of fn(y) over rows y0-half..y0+half (fn returns a number or None)."""
    vals = [fn(y) for y in range(int(y0 - half), int(y0 + half) + 1, step)]
    vals = [v for v in vals if v]
    return float(np.median(vals)) if vals else None


def level_y(v: View, frac):
    """Row at `frac` of the shoulder->hip-joint span (0 = shoulder line, 1 = hip joints)."""
    ys, yh = v.y(L_SH, R_SH), v.y(L_HIP, R_HIP)
    return ys + frac * (yh - ys)


def crotch_y(v: View):
    """First row below the hip joints where a gap opens between the legs at body centre."""
    cx = int(round(v.x(L_HIP, R_HIP)))
    for y in range(int(v.y(L_HIP, R_HIP)), v.bottom):
        if not v.mask[y, cx - 1 : cx + 2].any():
            return y
    return None


def seg_len(kp, idx):
    return float(sum(np.linalg.norm(kp[a] - kp[b]) for a, b in zip(idx[:-1], idx[1:])))


def measure(front: View, side: View, height_cm, levels, factors):
    """Image-only estimates in cm. `levels`: chest/waist/hip fractions; `factors`: girth multipliers."""
    fs = height_cm / front.px_height
    ss = height_cm / side.px_height
    H = front.px_height
    out, notes = {}, []
    lines = {}  # name -> (row, left, right) in front-photo pixels, for the debug overlay

    # lengths (front view)
    out["height_check"] = front.px_height * fs  # equals height by construction; kept for side check
    out["side_height_ratio"] = side.px_height / front.px_height
    sh = np.linalg.norm(front.kp[L_SH] - front.kp[R_SH]) * fs
    out["shoulder_joints"] = float(sh)
    arms = [seg_len(front.kp, (L_SH, L_EL, L_WR)), seg_len(front.kp, (R_SH, R_EL, R_WR))]
    out["sleeve"] = float(np.mean(arms) * fs)
    if abs(arms[0] - arms[1]) / max(arms) > 0.12:
        notes.append("left/right arm lengths differ >12%: check pose")
    y_sh = front.y(L_SH, R_SH)
    floor = front.bottom
    out["kameez_to_hip"] = (front.y(L_HIP, R_HIP) - y_sh) * fs
    out["kameez_to_knee"] = (front.y(L_KN, R_KN) - y_sh) * fs
    out["kameez_to_ankle"] = (front.y(L_AN, R_AN) - y_sh) * fs
    cy = crotch_y(front)
    if cy is not None:
        out["inseam"] = (floor - cy) * fs
    else:
        notes.append("no gap between legs found: inseam not measured (stand with feet apart)")

    # girths: front width x side depth, ellipse x factor
    def girth(name, y_front, y_side, pick):
        half = 0.01 * H
        if pick == "min":  # natural waist: narrowest row in a window
            ys = np.arange(y_front - 0.04 * H, y_front + 0.04 * H)
            ws = [(w, y) for y in ys for w, c in [torso_width(front, y)] if w and not c]
            _, y_best = min(ws) if ws else (0, y_front)
            y_side = y_side + (y_best - y_front) * (side.px_height / front.px_height)
            y_front = y_best
        elif pick == "max":  # hip: widest row in a window
            ys = np.arange(y_front - 0.03 * H, y_front + 0.03 * H)
            ws = [(w, y) for y in ys for w, c in [torso_width(front, y)] if w and not c]
            _, y_best = max(ws) if ws else (0, y_front)
            y_side = y_side + (y_best - y_front) * (side.px_height / front.px_height)
            y_front = y_best
        y_w = y_front  # row used for the front width
        span = lambda y: torso_span(front, y)  # noqa: E731
        if pick == "arm_corrected":
            arms = (arm_half_width(front, (L_SH, L_EL, L_WR), y_front), arm_half_width(front, (R_SH, R_EL, R_WR), y_front))
            span = lambda y: chest_span(front, y, arms)  # noqa: E731
        w = band(lambda y: (lambda sp: sp and sp[1] - sp[0] + 1)(span(y)), y_w, half)
        sp = span(y_w)
        clipped = bool(sp and (sp[2] or sp[3]))
        scx = side.x(L_HIP, R_HIP)
        d = band(lambda y: (lambda r: r and r[1] - r[0] + 1)(run_at(side.mask, y, scx)), y_side, half)
        if not w or not d:
            notes.append(f"{name}: could not read width/depth")
            return
        out[f"{name}_width"] = w * fs
        out[f"{name}_depth"] = d * ss
        out[f"{name}_below_shoulder"] = (y_front - y_sh) * fs
        if sp:
            lines[name] = (float(y_w), float(sp[0]), float(sp[1]))
        out[name] = float(ellipse_perimeter(w * fs / 2, d * ss / 2) * factors[name])
        if clipped:
            notes.append(f"{name}: arms touch the body, width clipped (raise arms to A-pose)")

    for name, pick in (("chest", "arm_corrected"), ("waist", "min"), ("hip", "max")):
        girth(name, level_y(front, levels[name]), level_y(side, levels[name]), pick)

    # thigh: one leg just below crotch, front width x side depth
    if cy is not None:
        y = cy + 0.02 * H
        lx = front.kp[L_KN, 0] * 0.3 + front.x(L_HIP, L_HIP) * 0.7
        r = run_at(front.mask, y, lx)
        ys = side.top + (y - front.top) * side.px_height / front.px_height
        rs = run_at(side.mask, ys, side.x(L_KN, R_KN))
        if r and rs:
            out["thigh"] = float(ellipse_perimeter((r[1] - r[0] + 1) * fs / 2, (rs[1] - rs[0] + 1) * ss / 2) * factors["thigh"])

    out["_lines"] = lines
    if cy is not None:
        out["_lines"]["crotch"] = (float(cy), float(front.x(L_HIP, R_HIP) - 0.05 * H), float(front.x(L_HIP, R_HIP) + 0.05 * H))
    return out, notes
