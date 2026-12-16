"""Size allocation and the factory station flow (order -> roster -> measure -> summary -> CSV)."""
import csv
import io
import os
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from dressmeasure import sizing, store  # noqa: E402

MEN = sizing.load_chart("men_kameez_example")


def test_allocate_inside_range():
    a = sizing.allocate({"chest": 96, "waist": 82, "hip": 98, "neck": 39}, MEN)
    assert a["size"] == "M" and not a["special"] and a["fit_notes"] == []


def test_allocate_between_sizes_prefers_chest():
    a = sizing.allocate({"chest": 104, "waist": 84, "hip": 100, "neck": 40}, MEN)
    assert a["size"] == "L"
    assert any("waist" in n for n in a["fit_notes"])


def test_allocate_out_of_range_is_special():
    a = sizing.allocate({"chest": 140, "waist": 130, "hip": 140, "neck": 50}, MEN)
    assert a["size"] == "special" and a["nearest"] == "3XL"


def test_unknown_chart():
    with pytest.raises(ValueError):
        sizing.load_chart("../secrets")


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setattr(store, "DB", tmp_path / "t.db")
    from api import app

    return TestClient(app)


FRONT = os.environ.get("DRESS_TEST_FRONT")


def test_order_roster_summary_export(client):
    oid = client.post("/api/orders", json={"client": "ABC Bank", "title": "Uniforms 2027", "chart": "men_kameez_example"}).json()["id"]
    roster = "code,name,dept,sex,height_cm,weight_kg\nE1,Ali,Ops,M,172,70\nE2,Sara,HR,F,160,55\nE2,dup,HR,F,160,55\n"
    r = client.post(f"/api/orders/{oid}/roster", files={"file": ("r.csv", roster.encode())})
    assert r.json()["added"] == 2  # duplicate code ignored
    o = client.get(f"/api/orders/{oid}").json()
    assert [p["sex"] for p in o["people"]] == ["male", "female"]
    s = client.get(f"/api/orders/{oid}/summary").json()
    assert s["pending"] == 2 and s["measured"] == 0
    rows = list(csv.reader(io.StringIO(client.get(f"/api/orders/{oid}/export.csv").text)))
    assert rows[0][:7] == ["code", "name", "dept", "sex", "status", "consent_at", "size"] and len(rows) == 3
    assert client.get("/api/orders/999").status_code == 404
    assert client.post("/api/orders", json={"client": "x", "title": "y", "chart": "nope"}).status_code == 422


@pytest.mark.skipif(not FRONT, reason="set DRESS_TEST_FRONT to a full-body photo")
def test_measure_person_saves_size(client):
    oid = client.post("/api/orders", json={"client": "C", "title": "T", "chart": "men_kameez_example"}).json()["id"]
    pid = client.post(f"/api/orders/{oid}/people", json={"code": "E9", "name": "Test"}).json()["id"]
    img = open(FRONT, "rb").read()
    files = {"front": ("f.jpg", img), "side": ("s.jpg", img)}
    no = client.post(f"/api/people/{pid}/measure", data={"height_cm": "172", "sex": "male"}, files=files)
    assert no.status_code == 422  # consent required
    r = client.post(f"/api/people/{pid}/measure", data={"height_cm": "172", "sex": "male", "weight_kg": "68", "consent": "true"},
                    files={"front": ("f.jpg", img), "side": ("s.jpg", img)})
    assert r.status_code == 200, r.text
    size = r.json()["size"]["size"]
    o = client.get(f"/api/orders/{oid}").json()
    p = o["people"][0]
    assert p["status"] == "measured" and p["size"] == size and p["measurements"]["chest"] > 0
    assert client.put(f"/api/people/{pid}/size", json={"size": "XL"}).status_code == 200
    p = client.get(f"/api/orders/{oid}").json()["people"][0]
    assert p["size"] == "XL" and p["size_auto"] == size
    summ = client.get(f"/api/orders/{oid}/summary").json()
    assert summ["by_size"] == {"XL": 1} and summ["by_dept"] == {"-": {"XL": 1}}
    card = client.get(f"/api/orders/{oid}/cards").text
    assert "E9" in card and "tape by hand" in card and "Collar (gala)" in card
    assert p["consent_at"]
