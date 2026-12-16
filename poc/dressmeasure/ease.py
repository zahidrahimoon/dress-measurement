"""Layer 2 (ease) and layer 3 (style): body measurements -> garment cutting numbers.

Ease values in cm, added to the body girth. Starting values from the research notes
(fitted women's kameez ~2-3 in chest ease, loose drafts 6 in+, men's shirts 3.5-7.75 in);
every shop should edit this table to its own practice.
"""

EASE = {
    "female": {
        "fitted": {"chest": 6, "waist": 6, "hip": 7, "bicep": 3, "neck": 2},
        "regular": {"chest": 10, "waist": 10, "hip": 10, "bicep": 5, "neck": 2},
        "loose": {"chest": 15, "waist": 15, "hip": 15, "bicep": 7, "neck": 2},
    },
    "male": {
        "slim": {"chest": 9, "waist": 9, "hip": 9, "bicep": 4, "neck": 2},
        "regular": {"chest": 13, "waist": 13, "hip": 13, "bicep": 6, "neck": 2},
        "loose": {"chest": 18, "waist": 18, "hip": 18, "bicep": 8, "neck": 2},
    },
}

# finished bottom opening (paincha / mohri) by style, cm (research notes: churidar 18-22, plain 25-30, patiala 36-41)
PAINCHA = {"churidar": 20, "plain": 27, "patiala": 38}

KAMEEZ_HEM = ("kameez_to_hip", "kameez_to_knee", "kameez_to_ankle")


def garment(body: dict, sex: str, fit: str = "regular", hem: str = "kameez_to_knee", paincha: str = "plain"):
    """Cutting numbers for a shalwar kameez. `body` holds measurement name -> cm."""
    table = EASE[sex]
    e = table.get(fit) or table["regular"]
    g = {k: round(body[k] + v, 1) for k, v in e.items() if k in body}
    if hem in body:
        g["kameez_length"] = round(body[hem], 1)
    for k in ("shoulder", "sleeve", "armhole", "shalwar_length"):
        if k in body:
            g[k] = round(body[k], 1)
    if "wrist" in body:
        g["cuff"] = round(body["wrist"] + 4, 1)
    g["paincha"] = PAINCHA.get(paincha, PAINCHA["plain"])
    return {"fit": fit if fit in table else "regular", "hem": hem, "paincha_style": paincha, "cm": g}
