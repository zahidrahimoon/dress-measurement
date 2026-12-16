"""End-to-end through the HTTP API with real models. Needs a test photo:
set DRESS_TEST_FRONT (and optionally DRESS_TEST_SIDE) to image paths; skipped otherwise."""
import os
import sys
import time
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from api import app  # noqa: E402

FRONT = os.environ.get("DRESS_TEST_FRONT")
SIDE = os.environ.get("DRESS_TEST_SIDE", FRONT)


def test_page():
    r = TestClient(app).get("/")
    assert r.status_code == 200 and "Measure" in r.text


def test_bad_input():
    r = TestClient(app).post("/measure", data={"height_cm": "50", "sex": "male"},
                             files={"front": ("f.jpg", b"x"), "side": ("s.jpg", b"x")})
    assert r.status_code == 422


@pytest.mark.skipif(not FRONT, reason="set DRESS_TEST_FRONT to a full-body photo")
def test_measure_photo():
    c = TestClient(app)
    t = time.time()
    r = c.post("/measure", data={"height_cm": "172", "sex": "male", "weight_kg": "68"},
               files={"front": ("f.jpg", open(FRONT, "rb")), "side": ("s.jpg", open(SIDE, "rb"))})
    elapsed = time.time() - t
    assert r.status_code == 200, r.text
    j = r.json()
    assert len([k for k in j["measurements"] if "_to_" not in k]) == 15
    assert j["overlay"].startswith("data:image/jpeg;base64,")
    assert elapsed < 10, f"took {elapsed:.1f}s"
    m = j["measurements"]
    assert 140 < m["chest"]["cm"] + m["waist"]["cm"] < 260
    assert m["neck"]["check"] and m["armhole"]["check"]
