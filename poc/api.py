"""HTTP API + pages. Run:  .venv/bin/uvicorn api:app --host 0.0.0.0 --port 8000

Pages:  /          single measurement (try-out)
        /station   factory station: orders, roster, measure person by person, size summary, CSV export
Photos are processed in memory and never written to disk; only the numbers are saved.
"""
from pathlib import Path

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import HTMLResponse, PlainTextResponse
from pydantic import BaseModel

from dressmeasure import config as C
from dressmeasure import sizing, store
from dressmeasure.pipeline import measure_photos

app = FastAPI(title="dress-computervision POC")
WEB = Path(__file__).resolve().parent / "web"
FIELDS = list(C.SPEC) + ["kameez_to_hip", "kameez_to_knee", "kameez_to_ankle"]


@app.get("/", response_class=HTMLResponse)
def page():
    return (WEB / "index.html").read_text()


@app.get("/station", response_class=HTMLResponse)
def station():
    return (WEB / "station.html").read_text()


async def _measure(front, side, height_cm, sex, weight_kg, height_measured, fit, hem, paincha, overlay):
    try:
        return measure_photos(await front.read(), await side.read(), height_cm, sex, weight_kg or None,
                              height_measured, fit, hem, paincha, overlay)
    except ValueError as e:
        raise HTTPException(422, str(e))


@app.post("/measure")
async def measure(
    front: UploadFile = File(...),
    side: UploadFile = File(...),
    height_cm: float = Form(..., gt=100, lt=230),
    sex: str = Form(...),
    weight_kg: float | None = Form(None),
    height_measured: bool = Form(True),
    fit: str = Form("regular"),
    hem: str = Form("kameez_to_knee"),
    paincha: str = Form("plain"),
    overlay: bool = Form(True),
    chart: str | None = Form(None),
):
    res = await _measure(front, side, height_cm, sex, weight_kg, height_measured, fit, hem, paincha, overlay)
    if chart:
        res["size"] = sizing.allocate(res["body_cm"], _chart(chart))
    return res


# ---------- factory station ----------

class OrderIn(BaseModel):
    client: str
    title: str
    chart: str


class PersonIn(BaseModel):
    code: str
    name: str
    dept: str | None = None
    sex: str | None = None
    height_cm: float | None = None
    weight_kg: float | None = None


class SizeIn(BaseModel):
    size: str


def _chart(name):
    try:
        return sizing.load_chart(name)
    except ValueError as e:
        raise HTTPException(422, str(e))


def _order(order_id):
    try:
        return store.get_order(order_id)
    except KeyError:
        raise HTTPException(404, "order not found")


@app.get("/api/charts")
def charts():
    return [{"name": n, "title": sizing.load_chart(n)["title"], "sizes": [s["name"] for s in sizing.load_chart(n)["sizes"]]}
            for n in sizing.list_charts()]


@app.post("/api/orders")
def create_order(o: OrderIn):
    _chart(o.chart)
    return {"id": store.create_order(o.client, o.title, o.chart)}


@app.get("/api/orders")
def orders():
    return store.list_orders()


@app.get("/api/orders/{order_id}")
def order(order_id: int):
    return _order(order_id)


@app.post("/api/orders/{order_id}/roster")
async def roster(order_id: int, file: UploadFile = File(...)):
    _order(order_id)
    text = (await file.read()).decode("utf-8-sig", errors="replace")
    return {"added": store.import_roster(order_id, text)}


@app.post("/api/orders/{order_id}/people")
def add_person(order_id: int, p: PersonIn):
    _order(order_id)
    return {"id": store.add_person(order_id, p.code, p.name, p.dept, p.sex, p.height_cm, p.weight_kg)}


@app.post("/api/people/{person_id}/measure")
async def measure_person(
    person_id: int,
    front: UploadFile = File(...),
    side: UploadFile = File(...),
    height_cm: float = Form(..., gt=100, lt=230),
    sex: str = Form(...),
    weight_kg: float | None = Form(None),
    consent: bool = Form(False),
):
    if not consent:
        raise HTTPException(422, "record the person's consent before measuring")
    try:
        person = store.get_person(person_id)
    except KeyError:
        raise HTTPException(404, "person not found")
    chart = _chart(_order(person["order_id"])["chart"])
    res = await _measure(front, side, height_cm, sex, weight_kg, True, "regular", "kameez_to_knee", "plain", True)
    alloc = sizing.allocate(res["body_cm"], chart)
    store.save_measurement(person_id, sex, height_cm, weight_kg, res, alloc)
    res["size"] = alloc
    return res


@app.put("/api/people/{person_id}/size")
def override_size(person_id: int, s: SizeIn):
    store.set_size(person_id, s.size)
    return {"ok": True}


@app.get("/api/orders/{order_id}/summary")
def summary(order_id: int, spare_pct: float = 3.0):
    _order(order_id)
    return store.summary(order_id, spare_pct)


@app.get("/api/orders/{order_id}/export.csv", response_class=PlainTextResponse)
def export(order_id: int):
    o = _order(order_id)
    keys = list(_chart(o["chart"])["sizes"][0]["body"])
    return PlainTextResponse(store.export_csv(order_id, FIELDS, keys), media_type="text/csv",
                             headers={"Content-Disposition": f'attachment; filename="order_{order_id}.csv"'})


CARD_FIELDS = [("kameez_length", "Kameez length (lambai)"), ("chest", "Chest (chhaati)"), ("waist", "Waist (kamar)"),
               ("hip", "Hip"), ("shoulder", "Shoulder (teera)"), ("sleeve", "Sleeve (baanh)"), ("wrist", "Wrist / cuff"),
               ("neck", "Collar (gala)"), ("armhole", "Armhole (baghal)"), ("bicep", "Bicep (baazu)"),
               ("shalwar_length", "Shalwar length"), ("thigh", "Thigh (patt)"), ("ankle", "Ankle (for paincha)"),
               ("inseam", "Inseam"), ("height", "Height")]


@app.get("/api/orders/{order_id}/cards", response_class=HTMLResponse)
def cards(order_id: int):
    """Printable tailor's card per measured person. Flagged fields say 'tape by hand'; style fields are left blank."""
    from html import escape

    o = _order(order_id)
    out = []
    for p in o["people"]:
        if p["status"] != "measured":
            continue
        m, checks = p["measurements"] or {}, set(p["checks"] or [])
        rows = "".join(
            f"<tr><td>{escape(label)}</td><td>{m[k]:.1f} cm / {m[k] / 2.54:.1f}\u2033</td>"
            f"<td>{'tape by hand' if k in checks else ''}</td></tr>" for k, label in CARD_FIELDS if k in m)
        out.append(f"""<section><h2>{escape(p['code'] or '')} &middot; {escape(p['name'] or '')}</h2>
<p>{escape(p['dept'] or '')} &middot; Size <b>{escape(p['size'] or '')}</b> (nearest {escape(p['nearest'] or '-')})</p>
<table>{rows}</table>
<p>Paincha style: ________ &nbsp; Ghera: ________ &nbsp; Hem: ________ &nbsp; Tailor: ________</p></section>""")
    return f"""<!DOCTYPE html><html><head><meta charset="utf-8"><title>Tailor cards</title>
<style>body{{font:14px system-ui;margin:16px}}section{{border:1px solid #999;border-radius:8px;padding:10px 14px;margin:0 0 14px;
break-inside:avoid}}h1{{font-size:20px}}h2{{font-size:17px;margin:0}}table{{border-collapse:collapse;width:100%}}
td{{border-bottom:1px solid #ddd;padding:3px 6px}}td:last-child{{color:#b00;font-weight:600}}</style></head><body>
<h1>{escape(o['client'])} &middot; {escape(o['title'])}: tailor cards</h1>{''.join(out) or '<p>No one measured yet.</p>'}</body></html>"""
