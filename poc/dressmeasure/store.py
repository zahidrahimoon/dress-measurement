"""Orders, rosters and saved measurements (SQLite). Photos are never stored: only numbers.

An order = one client programme (e.g. "ABC Bank uniforms 2027") with a size chart.
People are imported from a roster CSV, then measured one by one at the station.
"""
import csv
import io
import json
import os
import sqlite3
from datetime import datetime
from pathlib import Path

DB = Path(os.environ.get("DRESS_DB", Path(__file__).resolve().parents[1] / "data" / "dressmeasure.db"))

SCHEMA = """
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY, client TEXT NOT NULL, title TEXT NOT NULL,
  chart TEXT NOT NULL, created TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS people (
  id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES orders(id),
  code TEXT, name TEXT, dept TEXT, sex TEXT, height_cm REAL, weight_kg REAL,
  status TEXT NOT NULL DEFAULT 'pending', measurements TEXT, size TEXT, size_auto TEXT,
  fit_notes TEXT, checks TEXT, measured_at TEXT, nearest TEXT, size_diff TEXT, consent_at TEXT, UNIQUE(order_id, code));
"""
MIGRATIONS = ("ALTER TABLE people ADD COLUMN nearest TEXT", "ALTER TABLE people ADD COLUMN size_diff TEXT",
              "ALTER TABLE people ADD COLUMN consent_at TEXT")
ROSTER_COLS = ("code", "name", "dept", "sex", "height_cm", "weight_kg")


def db():
    DB.parent.mkdir(parents=True, exist_ok=True)
    con = sqlite3.connect(DB)
    con.row_factory = sqlite3.Row
    con.executescript(SCHEMA)
    for m in MIGRATIONS:  # databases created before these columns existed
        try:
            con.execute(m)
        except sqlite3.OperationalError:
            pass
    return con


def now():
    return datetime.now().isoformat(timespec="seconds")


def create_order(client, title, chart):
    with db() as con:
        cur = con.execute("INSERT INTO orders (client, title, chart, created) VALUES (?,?,?,?)", (client, title, chart, now()))
        return cur.lastrowid


def list_orders():
    with db() as con:
        rows = con.execute("""SELECT o.*, COUNT(p.id) AS people, SUM(p.status='measured') AS measured
                              FROM orders o LEFT JOIN people p ON p.order_id = o.id GROUP BY o.id ORDER BY o.id DESC""")
        return [dict(r) for r in rows]


def get_order(order_id):
    with db() as con:
        o = con.execute("SELECT * FROM orders WHERE id=?", (order_id,)).fetchone()
        if not o:
            raise KeyError(order_id)
        people = [_person(r) for r in con.execute("SELECT * FROM people WHERE order_id=? ORDER BY code, id", (order_id,))]
    return {**dict(o), "people": people}


def _person(r):
    d = dict(r)
    for k in ("measurements", "fit_notes", "checks", "size_diff"):
        d[k] = json.loads(d[k]) if d[k] else None
    return d


def _num(v):
    try:
        return float(v) if v not in (None, "") else None
    except ValueError:
        return None


def import_roster(order_id, text):
    """CSV with header code,name,dept,sex,height_cm,weight_kg (extra columns ignored). Returns rows added."""
    rows = list(csv.DictReader(io.StringIO(text)))
    added = 0
    with db() as con:
        for r in rows:
            r = {k.strip().lower(): (v or "").strip() for k, v in r.items() if k}
            if not r.get("code") and not r.get("name"):
                continue
            sex = r.get("sex", "").lower()
            sex = {"m": "male", "f": "female"}.get(sex, sex)
            cur = con.execute(
                "INSERT OR IGNORE INTO people (order_id, code, name, dept, sex, height_cm, weight_kg) VALUES (?,?,?,?,?,?,?)",
                (order_id, r.get("code"), r.get("name"), r.get("dept"), sex or None, _num(r.get("height_cm")), _num(r.get("weight_kg"))))
            added += cur.rowcount
    return added


def add_person(order_id, code, name, dept=None, sex=None, height_cm=None, weight_kg=None):
    with db() as con:
        cur = con.execute("INSERT INTO people (order_id, code, name, dept, sex, height_cm, weight_kg) VALUES (?,?,?,?,?,?,?)",
                          (order_id, code, name, dept, sex, height_cm, weight_kg))
        return cur.lastrowid


def save_measurement(person_id, sex, height_cm, weight_kg, result, allocation):
    m = {k: v["cm"] for k, v in result["measurements"].items()}
    checks = [k for k, v in result["measurements"].items() if v.get("check")]
    with db() as con:
        con.execute("""UPDATE people SET status='measured', sex=?, height_cm=?, weight_kg=?, measurements=?, size=?, size_auto=?,
                       fit_notes=?, checks=?, measured_at=?, nearest=?, size_diff=?, consent_at=? WHERE id=?""",
                    (sex, height_cm, weight_kg, json.dumps(m), allocation["size"], allocation["size"],
                     json.dumps(allocation["fit_notes"] + result["notes"]), json.dumps(checks), now(),
                     allocation["nearest"], json.dumps(allocation["diff_cm"]), now(), person_id))


def get_person(person_id):
    with db() as con:
        r = con.execute("SELECT * FROM people WHERE id=?", (person_id,)).fetchone()
    if not r:
        raise KeyError(person_id)
    return _person(r)


def set_size(person_id, size):
    """Supervisor override after a try-on; the automatic size stays in size_auto."""
    with db() as con:
        con.execute("UPDATE people SET size=? WHERE id=?", (size, person_id))


def summary(order_id, spare_pct=0.0):
    """Counts by size for production, plus `to_make` with a spare allowance (e.g. 3% for exchanges)."""
    import math

    o = get_order(order_id)
    counts, special, pending, checks, by_dept = {}, 0, 0, 0, {}
    for p in o["people"]:
        if p["status"] != "measured":
            pending += 1
            continue
        counts[p["size"]] = counts.get(p["size"], 0) + 1
        dept = by_dept.setdefault(p["dept"] or "-", {})
        dept[p["size"]] = dept.get(p["size"], 0) + 1
        special += p["size"] == "special"
        checks += bool(p["checks"])
    return {"order": {k: o[k] for k in ("id", "client", "title", "chart")}, "people": len(o["people"]),
            "measured": len(o["people"]) - pending, "pending": pending, "special": special,
            "by_size": counts, "with_checks": checks, "spare_pct": spare_pct,
            "to_make": {k: math.ceil(v * (1 + spare_pct / 100)) for k, v in counts.items() if k != "special"},
            "made_to_measure": special, "by_dept": by_dept}


def export_csv(order_id, fields, diff_keys=()):
    """One row per person: roster fields, size, nearest standard size and the difference from it
    (what made-to-measure CAD modules alter from), every measurement in cm."""
    o = get_order(order_id)
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["code", "name", "dept", "sex", "status", "consent_at", "size", "size_auto", "nearest_size",
                *[f"{k}_vs_nearest_cm" for k in diff_keys], "needs_check", *[f"{f}_cm" for f in fields],
                "notes", "measured_at"])
    for p in o["people"]:
        m, d = p["measurements"] or {}, p["size_diff"] or {}
        w.writerow([p["code"], p["name"], p["dept"], p["sex"], p["status"], p["consent_at"], p["size"], p["size_auto"], p["nearest"],
                    *[d.get(k, "") for k in diff_keys], ";".join(p["checks"] or []), *[m.get(f, "") for f in fields],
                    " | ".join(p["fit_notes"] or []), p["measured_at"]])
    return buf.getvalue()
