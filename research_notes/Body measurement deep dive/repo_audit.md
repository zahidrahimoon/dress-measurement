# Deep audit: open-source repos and models for body measurements from photos

(Researched 2026-12-15. This follows on from `../Body measurement from photos/repos_datasets.md` and does not repeat its findings; it reads the code itself.

How the data was gathered:
- Stars come from GitHub page HTML (`stargazerCount`).
- "Last commit" is the newest entry in each repo's `commits.atom` feed on the default branch.
- Licences were read from the LICENSE file through raw.githubusercontent.com. "No LICENSE" means no LICENSE file existed on main or master. By default that means all rights reserved, so the code cannot be reused.
- The GitHub REST API was rate-limited, so there are no exact API metadata such as created dates.
- I did not execute any repo. "Runs today" is judged from pinned dependencies and code paths.)

## Q1. Candidate landscape (15+ repos and Spaces): what each one really does

### Takeaway
I found 25 candidates. Nearly all of the 2D ones use the same recipe: MediaPipe landmarks, a scale from height in pixels, and an ellipse girth built from front width and side depth. Those with no LICENSE cannot legally be reused, and one widely forked repo (JavTahir) **ignores the side photo entirely** and has a systematic scale bias. The 3D route (an image-to-mesh model, then slicing the mesh) is the only way to get true tape-like girths. Today the only commercially plausible image-to-mesh path is SAM 3D Body + MHR, and the only working measurement layer on top of it is a small MIT community repo.

### Cited Findings

**Candidate table.** Stars and last commit are as of 2026-12-15.

| # | Repo / Space | What it really does (from code) | Licence (from LICENSE) | ★ | Last commit | Verdict |
|---|---|---|---|---|---|---|
| 1 | [JavTahir/Live-Measurements-Api](https://github.com/JavTahir/Live-Measurements-Api) | Flask + MediaPipe Holistic. Scale = height ÷ (nose→ankle px). Widths come from a grayscale threshold scan. Girth = ellipse with depth = 0.7×width×MiDaS fudge. **Side image is never used.** | MIT (©2025 Javeria Tahir) | 49 | 2025-06-13 | Reference only. Do not trust its numbers. |
| 2 | [strngcd/Live-Measurements-Api](https://github.com/strngcd/Live-Measurements-Api) (fork) | Refactor of #1 into modules, plus tests and a benchmark kit. Honestly returns `null`/`unsupported` for waist, hip and chest girth. | MIT (inherited) | 0 | 2026-10-20 | Useful benchmark/data-collection scaffolding. |
| 3 | [OfficialEbelin/stitchflow](https://github.com/OfficialEbelin/stitchflow) | In-browser, MediaPipe Pose Landmarker + mask. Ellipse girth × shape factor (chest 1.09, waist 1.06, hip 1.07). Linear correction slots. Tailor PDF and WhatsApp text output. | **No LICENSE** | 0 | 2026-11-28 | Closest product match. Cannot reuse code. |
| 4 | [ruwzeta/anthropmetricsystem](https://github.com/ruwzeta/anthropmetricsystem) | React/TS in-browser. Mask top-row→floor scale. Ellipse(front width, side depth at the same cm above floor). Per-customer linear tape calibration. Supabase tester study. | **No LICENSE** | 1 | 2026-10-21 | Best-engineered 2D design. Cannot reuse code. |
| 5 | [raman365/tapeline](https://github.com/raman365/tapeline) | In-browser MediaPipe. Ellipse girths, median of about 12 frames. Adds body-fat formulas. | **No LICENSE** | 0 | 2026-09-25 | Idea source only. |
| 6 | [pav4o71/fitmatch-v2](https://github.com/pav4o71/fitmatch-v2) | Streamlit. One photo → shoulder and chest → H&M/Zara/Uniqlo size. Nose→ankle scale, with a nose→hip×47% fallback. | **No LICENSE** | 0 | 2026-11-01 | Too narrow. |
| 7 | [karanrampal/measurements](https://github.com/karanrampal/measurements) | FastAPI. Sums distances between MediaPipe **world** landmarks (metres, hip-centred). "Chest" = shoulder-joint distance. No girths, no height input. | MIT (©2023) | 1 | 2023-09-13 | Toy. |
| 8 | [DavidBoja/SMPL-Anthropometry](https://github.com/DavidBoja/SMPL-Anthropometry) | Mesh-plane slicing on SMPL/SMPL-X, with convex hull of the slice = tape. | MIT (code), SMPL non-commercial | 326 | 2025-04-11 | Best measurement logic to port. |
| 9 | [DavidBoja/pose-independent-anthropometry](https://github.com/DavidBoja/pose-independent-anthropometry) (ECCV 2024) | 11 measurements from 70 landmarks of a posed body. Needs SMPL, SMPLify GMM and CAESAR. | **No LICENSE** | 47 | 2024-09-06 | Research only. |
| 10 | [DavidBoja/Landmarks2Anthropometry](https://github.com/DavidBoja/Landmarks2Anthropometry) (VISAPP 2024) | Measurements from sparse 3D landmarks. | No licence shown on page | 33 | 2024-09-06 | Research only. |
| 11 | [vcarlosrb/3d-body-measurements](https://github.com/vcarlosrb/3d-body-measurements) | `pip install body_measurements`. Trimesh horizontal sections of an SMPL mesh. Picks the largest polygon per section and finds the armpit by section topology. 9 measures. | MIT (©2020) | 136 | 2021-05-27 | Stale, but small and MIT. |
| 12 | [muelea/shapy](https://github.com/muelea/shapy) | Image → SMPL-X betas. `measurements/virtual_measurements.py` computes height, mass, chest, waist and hip from the mesh. | Non-commercial | 392 | 2024-02-17 | R&D benchmark only. |
| 13 | [farazBhatti/Human-Body-Measurements-using-Computer-Vision](https://github.com/farazBhatti/Human-Body-Measurements-using-Computer-Vision) | HMR (2018, TF1.13) → SMPL vertices → fixed vertex-path polylines, rescaled by user height. | MIT code, but HMR/SMPL licences apply (stated in LICENSE) | 261 | 2026-03-11 | Doesn't run on a modern stack. Not commercial. |
| 14 | [anupamtripathi7/3D_Anthropometric_Measurement](https://github.com/anupamtripathi7/3D_Anthropometric_Measurement) | NOMO-3d-based training and measurement scripts (2020). | No licence shown | 36 | 2020-06-21 | Dead. |
| 15 | [facebookresearch/sam-3d-body](https://github.com/facebookresearch/sam-3d-body) | Single image → MHR mesh (body, hands, feet). No measurement code. | SAM License | 3,840 | 2026-02-19 | Core 3D building block. |
| 16 | [asmoyou/Monocular_3D_human_body](https://github.com/asmoyou/Monocular_3D_human_body) | SAM 3D Body web app + React viewer. `sam_3d_body/measurements/body_metrics.py` (513 lines) slices MHR vertices horizontally. | MIT (wrapper), SAM License (model) | 7 | 2025-12-03 | **Only working SAM3DB→cm tool found.** Has a bug risk (see Q2). |
| 17 | [glossin/sam-3d-body-for-mhr](https://github.com/glossin/sam-3d-body-for-mhr) | Fork of SAM 3D Body. | SAM License | 0 | 2026-05-28 | Not useful. |
| 18 | [naver/anny](https://github.com/naver/anny) | Apache body model. `anthropometry.py` (122 lines) gives height, waist (fixed vertex loop), volume, mass and BMI only. `AnnyInverter` fits Anny to any target mesh. | Apache-2.0 + CC0 assets | 686 | 2026-10-26 | Body model, not a measurer. |
| 19 | [facebookresearch/MHR](https://github.com/facebookresearch/MHR) | SAM 3D Body's body model. Includes an MHR↔SMPL/SMPL-X conversion tool. | Apache-2.0 | (prior notes: 940) | — | Building block. |
| 20 | [luson045/AI-Tailor](https://github.com/luson045/AI-Tailor) | BlazePose → 3D keypoints → SMPL-X fit → measurements. Self-reported "±50 mm". | No licence shown; needs SMPL-X | 1 | 2026-02-23 | Student project. |
| 21 | HF Space [Gopalag/MAKAI-Body-Size-Measure](https://huggingface.co/spaces/Gopalag/MAKAI-Body-Size-Measure) | BodyPix + height ratio (eye→ankle). **`waist_circumference_cm = 90` hard-coded.** | Card: cdla-permissive-2.0 | 1 like | 2024-12-22 | Status RUNTIME_ERROR. Ignore. |
| 22 | HF Space [chemistrymath/fastapi-model](https://huggingface.co/spaces/chemistrymath/fastapi-model) | rembg silhouettes (128×128) + height + weight → Keras CNN → the 14 BodyM measures → size charts. Notebook reads `hwg_metadata` (a BodyM file). | MIT (©2025 Cloozy Brands) | 1 like | 2025-03-24 | Status RUNTIME_ERROR. Trained on CC BY-NC data. |
| 23 | [P101010/Body-Composition-Scanner](https://github.com/P101010/Body-Composition-Scanner) | BodyM silhouettes → features → regressor for waist, hip and neck → body-fat. | No licence shown | 6 | 2024-07-11 | BodyM-based example only. |
| 24 | [ValamallaSiddharth/Add-body-measurement-demo](https://github.com/ValamallaSiddharth/Add-body-measurement-demo) | College MVP with an ArUco marker for scale (per search summary; not opened). | not checked | — | — | Skip. |
| 25 | [rahul02-dat/Body-measurement-application](https://github.com/rahul02-dat/Body-measurement-application) | Feasibility spike with ellipse approximations (per search summary; not opened). | not checked | — | — | Skip. |

- **Other HF Space, SalehAhmad/Body-Size-Measuring:** search indexed a `calculations.py` (pose keypoints + height scaling; shoulder, arm, leg, waist). The HF API and the raw file now return nothing, so it appears deleted. — [search hit](https://huggingface.co/spaces/SalehAhmad/Body-Size-Measuring/blob/main/calculations.py)
- **Pakistani or Indian tailoring repos:** none found on GitHub. The nearest are a commercial app, TailorMate, which records Salwar Kameez measurements manually, and a static size guide, "libaas-studio". — [TailorMate](https://apps.apple.com/in/app/tailormate-app-for-tailors/id6736565286); [libaas-studio](https://buildsbyaliyan.github.io/libaas-studio/sizeguide.html)
- **Mobile (TFLite/CoreML):** no open-source Android or iOS on-device body-measurement app was found. Two of the browser apps (stitchflow, ruwzeta) run MediaPipe Tasks fully on-device in a phone browser, so a native port is not required for a prototype. — [stitchflow README](https://github.com/OfficialEbelin/stitchflow); [ruwzeta README](https://github.com/ruwzeta/anthropmetricsystem)
- **BodyM baselines:** no official BMnet code release was found. Community uses are the HF Space and P101010 above. A search result pointed to an EseoheB/body-measurement-app PR with BodyM baselines, but the PR URL returned 404. — [BodyM paper](https://ar5iv.labs.arxiv.org/html/2210.05667)

### Inferences
- **Reusable code:** the MIT/Apache-licensed code worth reusing is SMPL-Anthropometry's slicing logic, vcarlosrb's section logic, asmoyou's MHR measurement module, the strngcd benchmark kit, and Anny/MHR/SAM 3D Body. The three best-designed 2D apps (stitchflow, ruwzeta, tapeline) have no licence, so read them for ideas and reimplement.
- **Repos to avoid as a base:** none of the 2D repos validates against tape measures. The JavTahir "±2–3 cm" claim should be treated as unsupported (see Q2).

### Gaps
- Exact creation dates and issue counts are missing because the GitHub API was rate-limited.
- #24 and #25 were not opened.
- The EseoheB PR could not be fetched.
- SalehAhmad Space status is unknown (likely deleted).

## Q2. Shortlist (7): how scale, girths and outputs are computed, from the source code

### Takeaway
- **Scale:** height-based in all of them. The good implementations take the silhouette top row → floor. The weak ones take nose → ankle, which inflates every length.
- **2D girths:** always an ellipse (front width × side depth), multiplied by an empirical factor.
- **3D girths:** a convex hull of a mesh slice, which is how a tape behaves. On SAM 3D Body output this only works if arms are excluded from the slice.
- **Validation:** the only published, validated numbers are BMnet's on BodyM, a mean of 9.2 mm on lab silhouettes. None of the open-source apps report validated accuracy.

### Cited Findings

**1. JavTahir/Live-Measurements-Api (`app.py`, 459 lines)**
- **Scale:** `scale_factor = user_height_cm / person_height_px`, where the pixel height is measured from the NOSE landmark to the lowest ANKLE landmark. An A4 sheet (`KNOWN_OBJECT_WIDTH_CM = 21.0`) is only a fallback when no pose is detected. The default height is 152 cm if none is sent. — [app.py](https://raw.githubusercontent.com/JavTahir/Live-Measurements-Api/main/app.py)
- **Width:** a grayscale `cv2.threshold(blur, 50, 255)` scan outward from the centre until a black pixel. This is not segmentation, so it depends on the background and clothing brightness. Hip width = landmark span × 1.35 ("Hips are typically 35% wider"). Waist = 0.9 × hip landmark span when the scan fails. — [app.py](https://raw.githubusercontent.com/JavTahir/Live-Measurements-Api/main/app.py)
- **Girth:** `2π·sqrt((a²+b²)/2)` with depth = `width × depth_ratio × 0.7`. The depth_ratio comes from a single MiDaS_small pixel relative to the depth-map max (`1 + 0.5·(1 − d/max)`). — [app.py](https://raw.githubusercontent.com/JavTahir/Live-Measurements-Api/main/app.py)
- **Side photo:** the `left_side` image is decoded and run through MiDaS, but `calculate_measurements` is only called when `pose_name == "front"`. The side photo never affects the output. — [app.py](https://raw.githubusercontent.com/JavTahir/Live-Measurements-Api/main/app.py). The fork's README confirms this: "The side photo is accepted and checked, but no measurement uses it yet". It also says the nose-to-ankle span "is shorter than full height, so lengths are overestimated". — [strngcd README](https://github.com/strngcd/Live-Measurements-Api)
- **Outputs:** shoulder_width, chest_width/circumference, waist_width/waist, hip_width/hip, neck, arm_length, shirt_length (= shoulder→hip × 1.2), thigh/thigh_circumference, trouser_length. — [app.py](https://raw.githubusercontent.com/JavTahir/Live-Measurements-Api/main/app.py)
- **Dependencies:** pinned mediapipe 0.10.20, torch 2.6.0, opencv 4.11, Flask 3.1. `requirements.txt` is UTF-16 encoded. MiDaS loads via `torch.hub` at import time, so it needs network access. — [requirements.txt](https://github.com/JavTahir/Live-Measurements-Api/blob/main/requirements.txt)

**2. strngcd/Live-Measurements-Api v0.2.0**
- **Status:** experimental. 14 named outputs, each with a status of `approximate`, `unavailable` or `unsupported`. Waist, hip and chest girth return `null`. Requires `height_cm` (50–250). Includes `python -m benchmark` against consented tape-measured subjects, plus data-collection protocol docs. — [README](https://github.com/strngcd/Live-Measurements-Api)

**3. ruwzeta/anthropmetricsystem (`src/lib/measure.ts`, 409 lines)**
- **Scale:** `topY = mask.topRow()`, `floorY = max(maskBottom, feet landmarks)`, `pxPerCm = (floorY − topY)/heightCm`, computed per photo. — [measure.ts](https://github.com/ruwzeta/anthropmetricsystem/blob/master/src/lib/measure.ts)
- **Girths:** front-mask run width at a level. The side-photo depth is looked up at the **same height above the floor in cm**, which aligns the two photos without matching landmarks. Then `ellipsePerimeter(width, depth)`. With no side photo it falls back to `FALLBACK_DEPTH_RATIO` (default 0.8). Values outside height-ratio bounds are flagged low-confidence. — [measure.ts](https://github.com/ruwzeta/anthropmetricsystem/blob/master/src/lib/measure.ts)
- **Outputs:** 12, namely neck, chest, waist, hip, thigh, shoulder width, sleeve, arm length, sleeve inseam, back length, inseam and outseam.
- **Calibration:** a learned linear correction `tape ≈ scale × photo + offset` from tape-checked customers.
- **Accuracy:** "has not been measured yet". — [README](https://github.com/ruwzeta/anthropmetricsystem)

**4. OfficialEbelin/stitchflow**
- **Calibration:** `CALIBRATION.ellipseToGirth` is chest 1.09, waist 1.06, hip 1.07, applied to the ellipse perimeter. There is an empty per-measurement linear `correction` table. — [calibration.js](https://github.com/OfficialEbelin/stitchflow/blob/main/public/engine/calibration.js)
- **Scale:** stated height ÷ body pixels, or eye height "when hair is tall".
- **Self-checks:** pose, scale consistency, symmetry and proportions.
- **Output:** tailor PDF and WhatsApp text.
- **Data target:** the README targets "200–500 people" of paired phone-and-tape data to fit the factors. — [README](https://github.com/OfficialEbelin/stitchflow)

**5. DavidBoja/SMPL-Anthropometry (`measure.py`, 501 lines)**
- **Slicing method:** `plane_origin` = mean of the landmark vertices, `plane_normal = joints[n1] − joints[n2]`, then `trimesh.intersections.mesh_plane`. Next, `filter_body_part_slices` keeps only the faces in the right body-part segmentation. Then `convex_hull_from_3D_points`, and finally the perimeter. — [measure.py](https://github.com/DavidBoja/SMPL-Anthropometry/blob/master/measure.py)
- **Landmarks:** hard-coded SMPL vertex IDs (e.g. HEAD_TOP 412, BELLY_BUTTON 3501, CROTCH 1210, LEFT_NIPPLE 3042). — [landmark_definitions.py](https://github.com/DavidBoja/SMPL-Anthropometry/blob/master/landmark_definitions.py)
- **Measurement list:** A–P = head, neck, shoulder-to-crotch, chest, waist, hip, wrist, bicep, forearm, arm length, inside-leg, thigh, calf, ankle, shoulder breadth and height. Extras include crotch height and spine-to-wrist arm length. — [measurement_definitions.py](https://github.com/DavidBoja/SMPL-Anthropometry/blob/master/measurement_definitions.py)

**6. asmoyou/Monocular_3D_human_body (`sam_3d_body/measurements/body_metrics.py`)**
- **Scale:** rescales the MHR mesh with `scale_factor = target_height_cm / actual_height_cm`.
- **Girths:** `_section_points` keeps **all** vertices within ±thickness of a horizontal Y level (the band grows up to ×1.5 twice). It projects them to XZ and takes the convex-hull perimeter. If that fails, it uses a bounding-box ellipse.
- **Outputs:** head, neck, bust, underbust, waist (scan) and hip girths; upper-arm girth; heights; chest width; arm length.
- **Arm handling:** bust, waist and hip call `_section_circumference(vertices, level, …)` with no arm or torso filter. A radial mask (`_radial…`, line ~210) exists but is not used for these girths. — [body_metrics.py](https://github.com/asmoyou/Monocular_3D_human_body/blob/main/sam_3d_body/measurements/body_metrics.py)
- **API:** `POST /api/measurements` with `target_height_cm`. MIT wrapper. — [README](https://github.com/asmoyou/Monocular_3D_human_body)

**7. Anny `anthropometry.py`**
- **Waist:** the summed edge lengths of a fixed waist vertex loop.
- **Mass:** mesh volume × density. BMI = mass/height².
- **Coverage:** no chest, hip or lengths.
- **AnnyInverter:** fits Anny pose and phenotype to a target mesh ("joint-wise rigid registration" + "finite-difference Jacobian optimization"). — [anthropometry.py](https://github.com/naver/anny/blob/main/src/anny/anthropometry.py); [anny_inverter.py](https://github.com/naver/anny/blob/main/src/anny/anny_inverter.py)

**Other mechanisms seen**
- **SHAPY:** `virtual_measurements.py` imports `BodyMeasurements` and computes measurements from `shaped_triangles` of a SMPL-X mesh, reporting mass in kg and the rest in m. — [virtual_measurements.py](https://github.com/muelea/shapy/blob/master/measurements/virtual_measurements.py)
- **farazBhatti:** `calc_measure` sums polyline lengths along predefined vertex paths, with barycentric points between vertices, then rescales every measure by `height/measure_list[0]`. Requirements pin `tensorflow==1.13.1`, `numpy==1.16.1` and `mayavi==4.7.1`. — [extract_measurements.py](https://github.com/farazBhatti/Human-Body-Measurements-using-Computer-Vision/blob/master/extract_measurements.py); [requirements.txt](https://github.com/farazBhatti/Human-Body-Measurements-using-Computer-Vision/blob/master/requirements.txt)
- **vcarlosrb:** takes trimesh sections, the largest-area polygon per section, and detects the armpit as the first section with a single closed entity near an expected height percentage. — [measurement.py](https://github.com/vcarlosrb/3d-body-measurements/blob/master/body_measurements/measurement.py)
- **MAKAI Space:** `pixel_height = distance(left_eye, left_ankle)` and `waist_circumference_cm = 90`. The Ramanujan line is commented out. — [calculations.py](https://huggingface.co/spaces/Gopalag/MAKAI-Body-Size-Measure/blob/main/calculations.py)

**Evaluation numbers**

- **BMnet (BodyM):**
  - Architecture: MNASNet. Front and side 640×480 silhouettes are concatenated, with constant height and weight channels.
  - Test-A mean MAE: **9.19 mm** with adversarial augmentation, 9.30 without.
  - Per-measurement MAE: chest 18.84, waist 15.78, hip 11.34, thigh 11.15, leg length 11.24, arm length 7.07, shoulder breadth 6.05 mm.
  - With about 1k real training samples the mean rises to 12.12 mm.
  - Source: [paper](https://ar5iv.labs.arxiv.org/html/2210.05667)
- **chemistrymath Space:** its training-log validation MAE bottoms out around 2.9 cm, mixed across 14 outputs that include height. — [FinalModel.ipynb](https://huggingface.co/spaces/chemistrymath/fastapi-model/blob/main/FinalModel.ipynb)

### Inferences
- **JavTahir scale bias:** using nose→ankle as "height" leaves out roughly 10–12 cm above the nose and about 7 cm below the ankle on an adult. That inflates the cm/px scale by about 10–13%. My estimate from typical adult proportions, not measured. It inflates every output by the same amount. Combined with the 1.35 and 0.7 constants and the unused side photo, the "±2–3 cm" claim is not credible.
- **asmoyou arm contamination:** in an A-pose or arms-down photo, horizontal bands at bust, waist and hip will include arm and hand vertices. The convex hull then wraps the arms, overestimating girths, possibly by tens of cm. Fixes:
  - Use MHR's part segmentation (the MHR README lists a "segmentation" tool).
  - Or reuse SMPL-Anthropometry's `filter_body_part_slices` idea.
  - Or require a T-pose or wide A-pose.
- **Best 2D design pattern** (ruwzeta and stitchflow):
  - mask-based head-top→floor scale;
  - side-depth lookup at the same height above the floor;
  - ellipse × per-measurement factor;
  - a linear tape-calibration layer;
  - confidence flags.

  This is about 400 lines of code and should be reimplemented clean-room, since neither repo has a licence.
- **Tape-tolerance gap:** BMnet's lab result, with waist error of about 1.6 cm and chest about 1.9 cm, is a realistic ceiling for silhouette regression trained on 2.5k subjects. Tailoring tolerance for kameez chest and waist is often around ±1–2 cm, so even this ceiling is borderline.

### Gaps
- No repo publishes tape-validated accuracy, and I ran none.
- SHAPY's `BodyMeasurements` class (in the separate `body_measurements` package) was not opened.
- The size of the asmoyou arm-contamination error was not measured.
- BMnet Test-B per-measurement numbers are in supplementary material I could not parse.

## Q3. Commercial-licence status of building blocks

### Takeaway
Safe (Apache/MIT, code and weights):
- SAM 2.1, MediaPipe, RTMPose/MMPose, ViTPose, MiDaS, Depth Anything V2 **Small only**, BiRefNet, rembg code, MHR and Anny.

Not commercial:
- Sapiens, Depth Anything V2 Base/Large/Giant, MoGe-2 weights, SMPL/SMPL-X/SHAPY, BodyM.

Hidden trap:
- SAM 3D Body's default demo uses **MoGe-2 for field of view**, and MoGe-2 weights are CC BY-NC-SA. A commercial pipeline must swap the FOV estimator (EXIF focal length or a fixed FOV).

### Cited Findings

**Licences verified from LICENSE files and HuggingFace model cards**

| Block | Code licence | Weights licence |
|---|---|---|
| SAM 2 | Apache-2.0 ([LICENSE](https://github.com/facebookresearch/sam2/blob/main/LICENSE)) | facebook/sam2.1-hiera-large: apache-2.0 ([HF](https://huggingface.co/facebook/sam2.1-hiera-large)) |
| Sapiens | CC BY-NC 4.0 ([LICENSE](https://github.com/facebookresearch/sapiens/blob/main/LICENSE)) | facebook/sapiens-seg-1b: cc-by-nc-4.0 ([HF](https://huggingface.co/facebook/sapiens-seg-1b)) |
| rembg | MIT ([LICENSE.txt](https://github.com/danielgatis/rembg/blob/main/LICENSE.txt)) | Models each come from their source repo: u2net/u2net_human_seg (U-2-Net), isnet, BiRefNet, SAM ([README](https://github.com/danielgatis/rembg)) |
| BiRefNet | MIT ([LICENSE](https://github.com/ZhengPeng7/BiRefNet/blob/main/LICENSE)) | ZhengPeng7/BiRefNet: mit ([HF](https://huggingface.co/ZhengPeng7/BiRefNet)) |
| MediaPipe | Apache-2.0 ([LICENSE](https://github.com/google-ai-edge/mediapipe/blob/master/LICENSE)) | Model cards not checked individually |
| MMPose / RTMPose | Apache-2.0 ([LICENSE](https://github.com/open-mmlab/mmpose/blob/main/LICENSE)) | — |
| ViTPose | Apache-2.0 ([LICENSE](https://github.com/ViTAE-Transformer/ViTPose/blob/main/LICENSE)) | usyd-community/vitpose-base-simple: apache-2.0 ([HF](https://huggingface.co/usyd-community/vitpose-base-simple)) |
| Depth Anything V2 | Apache-2.0 repo | "Small model is under the Apache-2.0 license. Base/Large/Giant models are under the CC-BY-NC-4.0 license" ([README](https://github.com/DepthAnything/Depth-Anything-V2)). The HF cards agree. |
| MiDaS | MIT ([LICENSE](https://github.com/isl-org/MiDaS/blob/master/LICENSE)) | — |
| MoGe (-2) | MIT, with Apache DINOv2 parts | "Model Weights: Released under the CC BY-NC-SA 4.0 license for non-commercial use only" ([README](https://github.com/microsoft/MoGe)). HF Ruicheng/moge-2-vitl-normal: cc-by-nc-sa-4.0 |
| SAM 3D Body | SAM License | HF facebook/sam-3d-body-dinov3: license "other", **gated: manual** approval ([HF](https://huggingface.co/facebook/sam-3d-body-dinov3)) |
| MHR | Apache-2.0 ([LICENSE](https://github.com/facebookresearch/MHR/blob/main/LICENSE)) | — |

- **SAM 3D Body FOV dependency:** the README demo is labelled "Run demo script with default ViTdet detector and MoGe2 FOV model". In `demo.py`, the detector, segmentor (sam2) and FOV estimator are each optional (`if args.fov_name:`). — [README](https://github.com/facebookresearch/sam-3d-body); [demo.py](https://github.com/facebookresearch/sam-3d-body/blob/main/demo.py)
- **MHR SMPL conversion:** MHR provides MHR↔SMPL/SMPL-X conversion (`tools/mhr_smpl_conversion`), which needs PyMomentum. Since v1.2.0 the core runs in pure PyTorch. — [MHR README](https://github.com/facebookresearch/MHR)
- **Anny's smplx topology:** non-commercial. Native `anny` topology is recommended and triangulated "for … anthropometry". — [Anny README](https://github.com/naver/anny)

### Inferences
- **Commercial-clean 3D stack:**
  - SAM 3D Body (SAM License, gated checkpoints) + MHR (Apache)
  - Detector: ViTDet or SAM 3. The ViTDet weights licence was not checked.
  - FOV: phone EXIF focal length instead of MoGe-2.
  - Segmentation: SAM 2.1 (Apache).
  - Girths: an arm-filtered, SMPL-Anthropometry-style slicer re-indexed to MHR vertices.
- **What not to touch:** MHR→SMPL conversion makes the SMPL path available technically, but SMPL licensing applies once SMPL files are loaded.
- **Commercial-clean 2D stack:**
  - Pose: MediaPipe Pose Landmarker (Apache).
  - Masks: SAM 2.1 or BiRefNet (MIT).
  - Depth: Depth Anything V2-Small only, if depth is used at all. Of these 2D blocks, it is the only Depth Anything V2 size that is commercial-safe.
- **Licence contamination in existing apps:**
  - Any model trained on BodyM (CC BY-NC) inherits a non-commercial question. That includes the chemistrymath Space and P101010.
  - Sapiens is off-limits despite strong human-parsing quality.

### Gaps
- MediaPipe per-model card licences (Pose Landmarker, Selfie Segmenter) were not opened.
- ViTDet and SAM 3 detector weight licences were not checked.
- U-2-Net weight licence (used by rembg u2net) was not verified.
- SAM 3D Body's behaviour with no FOV estimator (its default focal assumption) was not read in code.

## Q4. Reuse verdicts for the target prototype (front + side phone photo + height → tailoring measurements)

### Takeaway
No repo can be forked as-is for a commercial product. Build two tracks:
- **2D track:** a clean-room reimplementation of the ruwzeta/stitchflow ellipse pattern on Apache/MIT blocks, with linear tape calibration. Expected near-term accuracy is a few cm on girths.
- **3D track:** SAM 3D Body → MHR mesh → a ported, arm-filtered SMPL-Anthropometry slicer, scaled by height, with the side photo used for verification or fusion.

Score both with the strngcd benchmark kit pattern on locally collected, tape-measured subjects.

### Cited Findings
- strngcd provides a benchmark harness (`python -m benchmark`) and docs for "data collection protocol" and "data dictionary", MIT-licensed through the fork. — [strngcd README](https://github.com/strngcd/Live-Measurements-Api)
- ruwzeta's calibration loop ("tape ≈ scale × photo + offset" learned from tape-checked customers) and its Testing tab (testers enter their own tape values; admins export per-measurement error as CSV) show a ready workflow for collecting local validation data. — [ruwzeta README](https://github.com/ruwzeta/anthropmetricsystem)
- Stitchflow sizes the calibration need at "200–500 people" of paired phone-and-tape data. — [stitchflow README](https://github.com/OfficialEbelin/stitchflow)
- BMnet's mean error rises from 9.19 mm with the full training set (about 2.5k subjects) to 12.12 mm with about 1k real samples. — [paper](https://ar5iv.labs.arxiv.org/html/2210.05667)

### Inferences

**Per-repo verdicts**

| Repo | Reuse verdict |
|---|---|
| JavTahir | Don't build on it. Only the Flask API shape is worth copying. |
| strngcd | Reuse the benchmark, validation, error-code and test scaffolding (MIT). |
| ruwzeta, stitchflow, tapeline | Study the design and reimplement it. If code reuse is wanted, ask the authors for a licence. |
| SMPL-Anthropometry | Port the plane-cut + part-filter + convex-hull algorithm (MIT) to MHR or Anny topology. New landmark vertex IDs are needed. |
| asmoyou | Fastest end-to-end SAM3DB demo (MIT wrapper). Fix the arm-inclusion issue before trusting bust, waist and hip. |
| Anny | Use it as the commercial body model if a fitted, editable avatar is needed (`AnnyInverter` from the MHR mesh). Its built-in anthropometry is too thin. |
| SHAPY, BodyM, pose-independent-anthropometry | Internal benchmarking only. |
| farazBhatti, karanrampal, vcarlosrb, MAKAI, chemistrymath | Not useful beyond ideas. vcarlosrb's armpit-detection heuristic is a small MIT snippet. |

**Garment-specific outputs**
- **Measurements to derive geometrically:** shoulder, armhole (approximate from mesh girth at the axilla), kameez length (shoulder → chosen hem level), sleeve, shalwar length and paicha (ankle girth + ease). These come from the 3D track or landmarks.
- **Plan for regression or rules:** none of the audited repos outputs armhole or paicha directly. SMPL-Anthropometry has ankle and bicep girth, and asmoyou has upper-arm girth.

### Gaps
- There is no head-to-head accuracy comparison of the 2D ellipse route and the SAM 3D Body slicing route on the same subjects. This needs an in-house experiment.
- The effect of loose clothing (shalwar kameez) on SAM 3D Body shape estimates was not found in any repo.
