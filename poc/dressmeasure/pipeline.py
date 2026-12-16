"""Front + side photo + height/sex/weight -> 15 tailoring body measurements with flags.

Estimator A (geometry on the person mask) blended with ANSUR height/weight priors,
then the local calibration layer. Estimators B (direct regressor) and C (3D mesh)
from the research plan are not in this proof of concept.
"""
import json
from pathlib import Path

import numpy as np

from . import config as C
from . import geometry as G
from .ease import garment

HERE = Path(__file__).resolve().parent
PRIORS = json.loads((HERE / "priors.json").read_text())
CAL_PATH = HERE / "calibration.json"
G_KAMEEZ = ("kameez_to_hip", "kameez_to_knee", "kameez_to_ankle")


def _calibration():
    return json.loads(CAL_PATH.read_text()) if CAL_PATH.exists() else {}


def prior(sex, name, h, w):
    s = PRIORS["sex"][sex]
    if w:
        p = s["hw"][name]
        a, b, c = p["coef"]
        return a + b * h + c * w, p["rmse"]
    p = s["h"][name]
    a, b = p["coef"]
    return a + b * h, p["rmse"]


def blend(img, s_img, pri, s_pri):
    wi, wp = 1 / s_img**2, 1 / s_pri**2
    return (img * wi + pri * wp) / (wi + wp)


def check_views(front_kp, side_kp, front_vis, side_vis, n_front, n_side):
    notes = []
    if n_front > 1 or n_side > 1:
        notes.append("more than one person detected: only the largest is measured")
    need = [G.L_SH, G.R_SH, G.L_HIP, G.R_HIP, G.L_KN, G.R_KN, G.L_AN, G.R_AN, G.L_WR, G.R_WR]
    if (front_vis[need] < 0.5).any():
        notes.append("front photo: some joints not clearly visible (full body, feet in frame)")
    fw = abs(front_kp[G.L_SH, 0] - front_kp[G.R_SH, 0])
    sw = abs(side_kp[G.L_SH, 0] - side_kp[G.R_SH, 0])
    if sw > 0.5 * fw:
        notes.append("side photo does not look like a true 90-degree side view")
    for wr, hip in ((G.L_WR, G.L_HIP), (G.R_WR, G.R_HIP)):
        if abs(front_kp[wr, 0] - front_kp[hip, 0]) < 0.25 * fw:
            notes.append("arms are too close to the body: use an A-pose (arms 30-45 degrees out)")
            break
    return notes


def measure_views(front: G.View, side: G.View, height_cm, sex, weight_kg=None, height_measured=True):
    sex = sex.lower()
    if sex not in ("male", "female"):
        raise ValueError("sex must be male or female")
    levels = PRIORS["sex"][sex]["levels"]
    img, notes = G.measure(front, side, height_cm, levels, C.GIRTH_FACTORS)
    h, w = float(height_cm), (float(weight_kg) if weight_kg else None)
    flags = {}  # warnings that lower confidence
    info = {}  # how a value was obtained
    body = {"height": h}

    img["shoulder"] = img["shoulder_joints"] * C.SHOULDER_FACTOR
    img["sleeve"] = img["sleeve"] * C.SLEEVE_FACTOR
    # image + prior blend
    for name in ("chest", "waist", "hip", "thigh", "shoulder", "sleeve", "inseam"):
        pv, ps = prior(sex, name, h, w)
        if name in img:
            body[name] = blend(img[name], C.IMAGE_SIGMA[name], pv, ps)
            gap = abs(img[name] - pv)
            if gap > 2.5 * np.hypot(C.IMAGE_SIGMA[name], ps):
                flags.setdefault(name, []).append(f"photo ({img[name]:.1f}) and body-size estimate ({pv:.1f}) disagree")
        else:
            body[name] = pv
            flags.setdefault(name, []).append("not measured from photo; estimated from height/weight")
            continue
        info[name] = "photo + height/weight estimate"
    # prior only
    for name in ("neck", "wrist", "bicep", "ankle"):
        body[name], _ = prior(sex, name, h, w)
        info[name] = "estimated from height/weight (no photo method yet)"
    body["armhole"] = C.ARMHOLE_RATIO * body["chest"]
    info["armhole"] = "placeholder rule from chest"
    # lengths straight from the image
    for k in G_KAMEEZ:
        body[k] = img[k]
    body["kameez_length"] = img["kameez_to_knee"]
    if "waist_below_shoulder" in img:
        body["shalwar_length"] = img["kameez_to_ankle"] - img["waist_below_shoulder"]

    # local calibration layer: value' = slope * value + intercept
    cal = _calibration().get(sex, {})
    for k, (slope, icpt) in cal.items():
        if k in body:
            body[k] = slope * body[k] + icpt
    if not cal:
        notes.append("no local calibration loaded: numbers are uncalibrated defaults")
    if not height_measured:
        notes.append("height is self-reported: every measurement scales with it")
    if not w:
        notes.append("no weight given: girth estimates are less accurate")

    out = {}
    for k, (tier, target, conf) in C.SPEC.items():
        if k not in body:
            continue
        f = flags.get(k, [])
        check = k in C.ALWAYS_FLAG or bool(f)
        out[k] = {
            "cm": round(body[k], 1),
            "in": round(body[k] / 2.54, 1),
            "tier": tier,
            "target_mae_cm": target,
            "confidence": "low" if check else conf,
            "check": check,
            "source": info.get(k, "photo"),
            "notes": f,
        }
    for k in G_KAMEEZ:
        out[k] = {"cm": round(body[k], 1), "in": round(body[k] / 2.54, 1)}
    debug = {k: round(v, 2) for k, v in img.items() if isinstance(v, float)}
    return {"measurements": out, "notes": notes, "image_raw": debug, "lines": img.get("_lines", {}),
            "body_cm": {k: round(v, 1) for k, v in body.items()}}


def measure_photos(front_bytes, side_bytes, height_cm, sex, weight_kg=None, height_measured=True,
                   fit="regular", hem="kameez_to_knee", paincha="plain", overlay=False):
    from .perception import detect, load_image

    front_rgb = load_image(front_bytes)
    fm, fk, fv, fn = detect(front_rgb)
    sm, sk, sv, sn = detect(load_image(side_bytes))
    fview = G.View(fm, fk)
    res = measure_views(fview, G.View(sm, sk), height_cm, sex, weight_kg, height_measured)
    res["notes"] = check_views(fk, sk, fv, sv, fn, sn) + res["notes"]
    res["garment"] = garment(res["body_cm"], sex.lower(), fit, hem, paincha)
    if overlay:
        from .overlay import render

        res["overlay"] = render(front_rgb, fview, res.pop("lines"), res["body_cm"])
    else:
        res.pop("lines")
    return res
