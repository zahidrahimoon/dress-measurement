"""Tunable defaults. Every number marked UNCALIBRATED is a starting guess that the
local tape-measured data must replace (scripts/fit_calibration.py)."""

# girth = ellipse(front width, side depth) * factor. UNCALIBRATED (body sections are
# boxier than ellipses; values in the range used by open 2D measuring apps).
GIRTH_FACTORS = {"chest": 1.09, "waist": 1.06, "hip": 1.07, "thigh": 1.05}

# Pose models put the shoulder point at the joint centre, inside the bony shoulder tip (acromion)
# that tailors measure from; the arm path shoulder-elbow-wrist is shorter than a tape sleeve.
# Starting values = ratio of the ANSUR height/weight estimate to the keypoint length on two
# reference photos (shoulder 1.22-1.25, sleeve 1.09-1.19). UNCALIBRATED: n=2, replace with local tape data.
SHOULDER_FACTOR = 1.23
SLEEVE_FACTOR = 1.14

# assumed 1-sigma error (cm) of the image estimate, used to blend with the ANSUR prior. UNCALIBRATED.
IMAGE_SIGMA = {"chest": 3.0, "waist": 3.0, "hip": 3.0, "thigh": 3.5, "shoulder": 2.0, "sleeve": 2.0, "inseam": 2.0}

# armhole has no dataset: placeholder pattern rule armhole ~ ratio * chest. UNCALIBRATED, always flagged.
ARMHOLE_RATIO = 0.44

# (tier, target MAE cm, typical confidence) from PROBLEM_STATEMENT.md v0.3
SPEC = {
    "height": ("standard", 2.0, "high"),
    "kameez_length": ("standard", 2.0, "medium-high"),
    "shoulder": ("tight", 1.5, "high"),
    "sleeve": ("standard", 2.0, "high"),
    "chest": ("standard", 3.0, "medium"),
    "waist": ("standard", 3.0, "medium"),
    "hip": ("standard", 3.0, "medium"),
    "neck": ("tight", 1.5, "low"),
    "armhole": ("tight", 1.5, "low"),
    "bicep": ("standard", 2.0, "medium"),
    "wrist": ("tight", 1.0, "high"),
    "shalwar_length": ("standard", 2.0, "medium-high"),
    "inseam": ("standard", 2.0, "medium"),
    "thigh": ("standard", 3.0, "medium"),
    "ankle": ("tight", 1.0, "high"),
}
ALWAYS_FLAG = {"neck", "armhole"}
