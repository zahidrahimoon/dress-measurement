"""Synthetic body with known dimensions: the geometry must recover them."""
import math
import sys
from pathlib import Path

import numpy as np
import pytest
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from dressmeasure import geometry as G  # noqa: E402
from dressmeasure import pipeline  # noqa: E402

H_CM = 170.0
TOP, BOTTOM = 100, 899  # 800 px tall -> 0.2125 cm/px
CM = H_CM / 800
TORSO = (400, 599)  # 200 px wide
CROTCH = 560
DEPTH = (440, 559)  # side view: 120 px deep


def kp_front():
    kp = np.zeros((33, 2))
    kp[G.L_SH], kp[G.R_SH] = (405, 250), (595, 250)
    kp[G.L_EL], kp[G.R_EL] = (330, 380), (670, 380)
    kp[G.L_WR], kp[G.R_WR] = (280, 500), (720, 500)
    kp[G.L_HIP], kp[G.R_HIP] = (450, 500), (550, 500)
    kp[G.L_KN], kp[G.R_KN] = (450, 700), (550, 700)
    kp[G.L_AN], kp[G.R_AN] = (450, 870), (550, 870)
    return kp


def canvas():
    img = Image.new("1", (1000, 1000), 0)
    return img, ImageDraw.Draw(img)


def front_mask():
    img, d = canvas()
    d.ellipse((440, 100, 560, 220), fill=1)  # head
    d.rectangle((TORSO[0], 220, TORSO[1], CROTCH), fill=1)  # torso
    d.rectangle((TORSO[0], CROTCH, 495, BOTTOM), fill=1)  # left leg
    d.rectangle((505, CROTCH, TORSO[1], BOTTOM), fill=1)  # right leg
    k = kp_front()
    for a, b in ((G.L_SH, G.L_EL), (G.L_EL, G.L_WR), (G.R_SH, G.R_EL), (G.R_EL, G.R_WR)):
        d.line((tuple(k[a]), tuple(k[b])), fill=1, width=30)
    return np.array(img, bool)


def side_view():
    img, d = canvas()
    d.ellipse((440, 100, 560, 220), fill=1)
    d.rectangle((DEPTH[0], 220, DEPTH[1], BOTTOM), fill=1)
    m = np.array(img, bool)
    kp = kp_front().copy()
    kp[:, 0] = 500  # side view: left/right overlap
    return G.View(m, kp)


def test_ellipse_circle():
    assert G.ellipse_perimeter(10, 10) == pytest.approx(2 * math.pi * 10, rel=1e-9)


def test_view_extent():
    v = G.View(front_mask(), kp_front())
    assert (v.top, v.bottom) == (TOP, BOTTOM)


def test_torso_width_and_girths():
    levels = {"chest": 0.3, "waist": 0.6, "hip": 0.9}
    ones = {"chest": 1, "waist": 1, "hip": 1, "thigh": 1}
    out, notes = G.measure(G.View(front_mask(), kp_front()), side_view(), H_CM, levels, ones)
    w, d = 200 * CM, 120 * CM
    expected = G.ellipse_perimeter(w / 2, d / 2)
    for k in ("chest", "waist", "hip"):
        assert out[f"{k}_width"] == pytest.approx(w, abs=0.5)
        assert out[f"{k}_depth"] == pytest.approx(d, abs=0.5)
        assert out[k] == pytest.approx(expected, abs=1.0)


def test_lengths():
    out, _ = G.measure(G.View(front_mask(), kp_front()), side_view(), H_CM,
                       {"chest": 0.3, "waist": 0.6, "hip": 0.9}, {"chest": 1, "waist": 1, "hip": 1, "thigh": 1})
    assert out["inseam"] == pytest.approx((BOTTOM - CROTCH) * CM, abs=0.5)
    assert out["kameez_to_knee"] == pytest.approx((700 - 250) * CM, abs=0.1)
    arm = math.dist((405, 250), (330, 380)) + math.dist((330, 380), (280, 500))
    assert out["sleeve"] == pytest.approx(arm * CM, abs=0.1)


def test_pipeline_outputs_all_fifteen():
    res = pipeline.measure_views(G.View(front_mask(), kp_front()), side_view(), H_CM, "male", 70)
    m = res["measurements"]
    for k in pipeline.C.SPEC:
        assert k in m, k
    assert m["neck"]["check"] and m["armhole"]["check"]
    assert 30 < m["neck"]["cm"] < 50
    assert m["height"]["cm"] == H_CM
