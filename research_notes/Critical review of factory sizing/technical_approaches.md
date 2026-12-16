# Technical approaches for better girth measurement and size assignment (offline Android, commercially licensable)

Research date: 16 Dec 2026. This file builds on `../Body measurement deep dive/sota_2024_2026.md`, `../Body measurement deep dive/repo_audit.md` and `../Body measurement from photos/technical_methods.md` and does not repeat their tables. Those tables are only summarised where needed for comparison. New in this file:
- a quantitative critique of the current ellipse pipeline (cross-section shape, camera pitch, clothing);
- licence checks of LICENSE files and model cards carried out on 16 Dec 2026;
- a calibration sample-size calculation;
- a recommended stack.

Numbers marked "own calculation" come from a short Python script (pinhole camera model, superellipse geometry). They are derived, not published.

Current pipeline under review:
- MoveNet Thunder keypoints, a DeepLabV3 person mask and GrabCut refinement.
- Widths read at the chest, waist and hip rows from front and side silhouettes.
- Girth = Ramanujan ellipse perimeter × a hand-set factor of 1.05–1.09, blended with ANSUR II height/weight linear priors.
- Shoulder and sleeve use factors from the two photos; neck and armhole come from rules.
- No calibration against ground truth.

---

## Q1. Critique of the ellipse-from-silhouette approach: shape error, clothing, pose and camera perspective

### Takeaway
The ellipse is the wrong shape in a known direction. Published torso cross-section data imply that real chest and waist sections are boxier than an ellipse (superellipse exponent about 2.6–3.9). As a result, an ellipse through the measured width and depth *under*-estimates the perimeter by about 5–10%. The current hand-set ×1.05–1.09 factor is therefore roughly the right size by accident, but the true correction differs by level, sex and body type.

Two other errors are of similar or larger size and are not modelled at all:
- **Camera pitch.** A phone tilted 10–20° to fit the whole body gives row-dependent width errors of about −2% to +6% (own calculation).
- **Clothing.** Loose clothing inflates widths. Size Stream measured a 44–48% worse accuracy spread on loose-clothed scans until it trained a clothing-aware model.

Without ground-truth calibration, the pipeline's error is unknown. A realistic guess is a 3–8 cm girth MAE in everyday clothing.

### Cited Findings
**Cross-section shape (own calculation from published data)**
- A 2025 3D-scanner study of 108 young adults (62 women, 46 men, normal BMI) gives mean sagittal diameter, coronal diameter and cross-sectional area at T4, T8 and T12. Examples:
  - T8, men: 229.37 mm sagittal, 409.13 mm coronal, 864.28 cm² area.
  - T12, women: 203.21 mm, 297.97 mm, 518.61 cm².
  - The paper does not compare these to an ellipse. — [Sensors 25(21):6626](https://www.mdpi.com/1424-8220/25/21/6626)
- **Own calculation from those means:** measured area ÷ ellipse area (π·a·b):

  | Level | Area ÷ ellipse area | Implied superellipse exponent n | Perimeter ÷ Ramanujan ellipse perimeter |
  |---|---|---|---|
  | T4, men | 1.12 | 2.95 | 1.05 |
  | T8, men | 1.17 | 3.81 | 1.10 |
  | T12, men | 1.12 | 2.90 | 1.07 |
  | T8, women | 1.18 | 3.88 | 1.10 |
  | T12, women | 1.09 | 2.63 | 1.05 |

  Caveats: this uses the mean of the products, not the product of the means; the sample is thoracic levels in young, normal-BMI adults; and tape measures the convex hull (it bridges concavities such as between the breasts or along the spine), which the area does not capture exactly. — derived from [Sensors 25(21):6626](https://www.mdpi.com/1424-8220/25/21/6626)
- A Sci Rep 2024 study on 1/16-scale 3D-printed body models found the ellipse formula under-estimated waist by 5.05% and hip by 7.51% (model M16). Its cosine-theorem contour method was closer (4.02% and 0.09%). The authors state that "body shape does not resemble a calculable geometric shape such as an ellipse". Printed models are not people, so treat this as weak evidence. — [Ergün et al., Sci Rep 14:24178 (PMC11480043)](https://pmc.ncbi.nlm.nih.gov/articles/PMC11480043/)
- A crash-dummy torso patent uses ellipses for the thorax and pelvis but a "modified Bean curve" for the abdomen, i.e. engineers treat the abdomen as non-elliptical. — [US10825359B2](https://patents.google.com/patent/US10825359)
- The Symmetry 2024 two-view paper (Montazerian & Fol Leymarie) reports ±1 cm with per-person ellipse eccentricity, but only on 78 women in fitted clothing with a checkerboard. Errors rose with creased clothing and with camera distance under 0.5 m or over 3 m. — [MDPI Symmetry 16(1):49](https://www.mdpi.com/2073-8994/16/1/49/htm) (already in earlier notes)

**Perspective (own calculation)**
- *Silhouette width of a round section seen in perspective.* With scale taken from the body's centre plane, a section of radius r at distance D appears wider by 1/√(1−(r/D)²) − 1:
  - +0.28% at r = 15 cm and D = 2 m;
  - +0.90% at r = 20 cm and D = 1.5 m.

  This is negligible at 2–3 m.
- *Camera pitch is the large term.* Setup: camera at 1.2 m, scale taken from a 1.70 m person's full height in pixels, 30 cm wide section.

  | Distance | Pitch | Chest row (1.30 m) | Waist row (1.05 m) | Hip row (0.95 m) |
  |---|---|---|---|---|
  | 2.0 m | 10° | +5.0% | +2.7% | +1.9% |
  | 2.5 m | 10° | +3.8% | +2.0% | +1.3% |
  | 3.0 m | 20° | +2.4% | −0.7% | −1.9% |

  On a 100 cm chest, +3–5% is 3–5 cm. Because the error depends on the row, a single global factor cannot remove it. Fixes:
  - lock pitch to about 0° using the accelerometer and gravity vector;
  - or rectify the image with a homography from the gravity vector;
  - or include pitch as an input when training a learned regressor.
- CameraHMR shows that estimating the true field of view, instead of assuming weak perspective, improves body-shape fit. — [arXiv 2411.08128](https://arxiv.org/pdf/2411.08128)
- MeasureNet renders its synthetic training data over varied camera height, depth and focal length so the network learns to absorb capture geometry. — [MeasureNet, npj Digit Med 2023](https://www.microsoft.com/en-us/research/uploads/prod/2023/10/Nature_WHR_Antonio.pdf)

**Clothing**
- Size Stream (3DBODY.TECH Journal, Dec 2025) compared clean and loose-clothed scans of 8 men and 7 women. Its standard model's dimensionless error SD (over 46 measurements) rose:
  - men: 3.62% → 5.20% (+44%);
  - women: 3.82% → 5.66% (+48%).

  Its Scan-Over-Clothes model cut the loose-clothing errors to 3.97% (men) and 4.40% (women), within 10–15% of clean-scan accuracy. It got there by:
  - training a body-plus-clothes segmenter (bare body / clothing / background) on a 45,000-image fashion dataset plus 10,515 in-app images;
  - training the measurement model on synthetic silhouettes dilated to include clothing masks, using only ground truth from tight-clothed scans. — [Gilmer et al., doi 10.15221/25.04](https://jrnl.3dbody.tech/papers/2025/2504.pdf)
- A small 2026 empirical study (4 subjects, tape ground truth) found:
  - an object-calibrated silhouette method overestimated waist by 8.08 in (about 20 cm) on the subject in loose clothing, against 0.09–2.06 in for the other subjects;
  - landmark methods are "extremely sensitive to user positioning". — [arXiv 2601.01639](https://arxiv.org/html/2601.01639v1)
- MeasureNet names loose clothing as its main domain gap. Its model was trained only on minimally clothed synthetic bodies. — [MeasureNet](https://www.microsoft.com/en-us/research/uploads/prod/2023/10/Nature_WHR_Antonio.pdf)

**Reference error of the tape itself**
- Waist circumference carries a quoted ±2–3 cm margin from anatomical variation (secondary citation inside Ergün et al.). — [PMC11480043](https://pmc.ncbi.nlm.nih.gov/articles/PMC11480043/)
- Intra-observer tape error of 2–20 mm (earlier notes, snippet-level). — [PMC11480043](https://pmc.ncbi.nlm.nih.gov/articles/PMC11480043/)

### Inferences
- The ellipse-plus-factor model has at least four uncorrected error terms that interact:
  1. shape: −5 to −10%, varying by level and body type;
  2. clothing: positive, roughly 0 to +20 cm for loose kurta or shalwar;
  3. camera pitch: −2 to +6%, varying by row;
  4. keypoint row placement: the waist and chest rows come from interpolated joints, not anatomical landmarks.

  The fixed ×1.05–1.09 roughly cancels term 1 for tight clothing but double-counts when clothing already inflates the width.
- The ANSUR II height/weight prior is not South Asian and not factory-population specific. Blending with it pulls results toward US-military body shapes. The blend weights were hand-set and have not been validated.
- The best cheap fix inside the current architecture is to replace "ellipse × factor" with a **per-measurement regression**: girth ≈ a·front width + b·side depth + c·height + d·weight (+ sex), fitted on tape data. That approach absorbs shape, definition offsets and average clothing bias together. With a superellipse exponent fitted per level as a stepping stone, it may cut errors meaningfully, but only calibration data can confirm by how much.
- Controlling capture is cheaper than modelling it. Enforce:
  - phone vertical (pitch within ±3° via the accelerometer);
  - camera at about waist height;
  - a 2.5–3 m distance marked on the floor;
  - a fixed A-pose;
  - a tight garment, or measurement over vest and trousers only.

  In a factory sizing station all of this is achievable.

### Gaps
- No published dataset found gives per-subject torso perimeter vs width × depth (CAESAR or SizeUSA would have it, but both are paid). The superellipse exponents above come from group means at thoracic levels, not from waist or hip at the tape locations.
- No published quantification of camera-pitch error for body measurement was found; the figures above are own calculations.
- No published loose-clothing cm errors were found for South Asian garments (shalwar kameez).

---

## Q2. Learned regressors from silhouettes (BodyM/BMnet, MeasureNet, others), synthetic training, and body-model licences

### Takeaway
Direct regressors that take front and side silhouettes or part maps plus height and weight are the most accurate published RGB family:
- BMnet on BodyM: chest 1.6–2.3 cm, waist 1.5–2.1 cm, hip 1.0–1.8 cm MAE, in tight clothing.
- MeasureNet: 1.4–2.4 cm against trained-staff tape on 1,200 people.

Both are small CNNs (MNASNet / ResNet-18 class) and phone-feasible. Neither ships usable commercial weights:
- BodyM is CC BY-NC 4.0 and silhouettes only. Its AWS page also links to the wrong legal code.
- MeasureNet released no code.

A commercial version must be trained on your own synthetic renders of a **commercially licensed body model**. The licensing landscape for those models is:
- **Anny (NAVER) and MHR (Meta)** are Apache-2.0.
- **SMPL, SMPL-X, STAR and SUPR** need a paid Meshcapade licence.
- **GHUM** is "available for research" only.

BEDLAM, the usual synthetic training set, is non-commercial.

### Cited Findings
- BMnet / BodyM (Amazon) results, already tabled in earlier notes:
  - Test-A, front + side + height + weight: chest 15.9, hip 9.7, waist 15.4 mm.
  - Per-measurement table: chest 23.0, waist 21.1, hip 18.1, shoulder breadth 7.7 mm.
  - Single-view mesh baselines are 1.6–2.5× worse on TP90. — [arXiv 2210.05667](https://arxiv.org/abs/2210.05667)
- BodyM licence as shown on the AWS Open Data Registry (fetched 16 Dec 2026): "Creative Commons Attribution-Non Commercial 4.0 International Public License", but the hyperlink points to `https://creativecommons.org/licenses/by/4.0/legalcode` (the plain CC BY legal code). The page also notes that some subjects were "photographed more than once with different clothing". — [registry.opendata.aws/bodym](https://registry.opendata.aws/bodym/)
- MeasureNet (Microsoft) trained only on synthetic SMPL renders sampled to match NHANES demographics.
  - Front + side MAE: men hip 16.0, waist 17.5, chest 17.8 mm; women 21.9, 24.0, 22.3 mm.
  - Three views improve these to 14–22 mm.
  - Part-segmentation input (23 classes) beat binary silhouettes. — [MeasureNet PDF](https://www.microsoft.com/en-us/research/uploads/prod/2023/10/Nature_WHR_Antonio.pdf)
- "Focused Human Body Model" (CVPR 2025):
  - Single image: 3.1–3.3 cm chest and 3.9–6.7 cm waist.
  - Its linear height/weight-only baseline was 4.2–5.9 cm chest and 5.5–7.4 cm waist.
  - No code released. — [CVF PDF](https://openaccess.thecvf.com/content/CVPR2025/papers/Chen_A_Focused_Human_Body_Model_for_Accurate_Anthropometric_Measurements_Extraction_CVPR_2025_paper.pdf) (from earlier notes)
  - The height/weight-only baseline approximates what the current ANSUR-prior component can achieve.
- Size Stream's SOC model is a commercial proof that a silhouette regressor trained on synthetic clothing-dilated silhouettes plus clean ground truth handles loose clothing (see Q1). — [doi 10.15221/25.04](https://jrnl.3dbody.tech/papers/2025/2504.pdf)

**Body-model licences (checked 16 Dec 2026)**

| Model | Licence (exact) | Commercial use |
|---|---|---|
| **Anny** (NAVER LABS Europe, 2025) | LICENSE: "Anny, Copyright (C) 2025 NAVER Corporation… licensed under the Apache License, Version 2.0". GitHub API reports "NOASSERTION" only because of the custom header. Bundled MakeHuman assets are CC0. The optional `smplx` topology is NC | **Yes**, with native topology |
| **MHR** (Meta Momentum Human Rig, Nov 2025; successor to ATLAS) | Apache-2.0 (GitHub API) | **Yes** |
| ATLAS (Meta, Aug 2025) | Folded into MHR; no separate release licence found | Use MHR instead |
| SMPL / SMPL-X / STAR / SUPR | MPI non-commercial; "Meshcapade has an exclusive license to use and sub-license"; price not public | Paid licence only |
| GHUM / GHUML (Google, CVPR 2020) | "The models will be available for research"; no open licence found | No (treat as research-only) |
| BEDLAM synthetic dataset | "Data & Software Copyright License for non-commercial scientific research purposes… This includes, without limitation, incorporation in a commercial product" | **No** |
| BodyM | CC BY-NC 4.0 (see link inconsistency above) | No |

Sources:
- Anny: [LICENSE](https://raw.githubusercontent.com/naver/anny/main/LICENSE); [NAVER blog](https://europe.naverlabs.com/blog/anny-a-free-to-use-3d-human-parametric-model-for-all-ages/)
- MHR: [GitHub facebookresearch/MHR](https://github.com/facebookresearch/MHR); [MHR paper arXiv 2511.15586](https://arxiv.org/abs/2511.15586v3)
- ATLAS: [arXiv 2508.15767](https://arxiv.org/html/2508.15767v1)
- SMPL family: [Meshcapade SMPL](https://meshcapade.com/smpl); [STAR license](https://star.is.tue.mpg.de/license.html)
- GHUM: [Google Research GHUM page](https://research.google/pubs/ghum-ghuml-generative-3d-human-shape-and-articulated-pose-models/); [CVPR 2020](https://openaccess.thecvf.com/content_CVPR_2020/html/Xu_GHUM__GHUML_Generative_3D_Human_Shape_and_Articulated_Pose_CVPR_2020_paper.html)
- BEDLAM: [BEDLAM licence](https://bedlam.is.tue.mpg.de/license.html)

### Inferences
- **Most promising commercial path:** a MeasureNet/BMnet-style network (about 4–12 M parameters, i.e. 5–25 MB int8) trained on Anny or MHR synthetic renders. The training data would:
  - vary camera pitch, height, distance and FoV;
  - vary pose around an A-pose;
  - include South-Asian-like body-shape sampling;
  - dilate silhouettes with clothing masks (Size Stream recipe).

  Inputs: front + side person masks or part masks, height, weight and sex. Fine-tune and calibrate on a small in-house tape-measured set.
- **Expected accuracy if done well:** chest, waist and hip at about 2–3 cm MAE in tight or controlled clothing, and about 3–5 cm in loose clothing. These are extrapolated from BMnet/MeasureNet (1.5–2.4 cm) plus the Size Stream loose-clothing degradation of 10–15% over clean.
- **Trap 1:** never train on BodyM, BEDLAM, SMPL-rendered data or AGORA for a commercial model unless licensed. BodyM can serve as an internal research benchmark only, and even that needs legal advice under CC BY-NC.
- **Trap 2:** MeasureNet-style synthetic data needs a *tape-definition* measurement module on the Anny or MHR mesh. SMPL-Anthropometry (MIT code) is tied to SMPL vertex indices and must be re-indexed.
- **Trap 3:** synthetic-to-real gaps (mask quality, hair, clothing) dominate. MeasureNet still needed 1,200 real people to *validate*, though not to train.

### Gaps
- No public commercial-licensed weights for any silhouette-to-measurement network were found.
- The "Conv-BoDiE" paper and arXiv 2512.06434 (synthetic SMPL renders, 0.668 cm mean on synthetic data) were not verified in full text. No real-data numbers were found for them.
- No paper quantifies Anny- or MHR-trained measurement regressors on real tape data. That is untested territory.

---

## Q3. 3D human mesh recovery (HMR2.0, SMPLer-X, Multi-HMR, CameraHMR, SAM 3D Body, PromptHMR): accuracy, size, phone feasibility, licences

### Takeaway
Mesh recovery is not the right tool for an offline mid-range phone measurement app in 2027. Five reasons:
1. The best models have 0.6–0.84 B parameters (ViT-H or DINOv3).
2. Single-image girth errors are 4–11 cm.
3. They "regress to the mean" on atypical bodies.
4. Most are non-commercial.
5. The only commercially usable one, SAM 3D Body, is far too large for on-device use and by default needs MoGe-2, whose weights are non-commercial.

Use mesh models, if at all, only as an offline teacher or synthetic-data tool on a server.

### Cited Findings
- **Off-the-shelf girth accuracy** (from earlier notes):
  - SMPLer-X on Fashion-body: chest 6.34, waist 9.84, hip 11.05 cm.
  - HBW test, best single-image results: chest 6.3–6.5, waist 5.6–6.9, hip 4.7–5.7 cm (SHAPY, ShapeBoost).
  - PromptHMR with text prompts: chest 4.3 cm (HBW-val). — [Focused model CVF PDF](https://openaccess.thecvf.com/content/CVPR2025/papers/Chen_A_Focused_Human_Body_Model_for_Accurate_Anthropometric_Measurements_Extraction_CVPR_2025_paper.pdf); [ShapeBoost arXiv 2403.01345](https://arxiv.org/pdf/2403.01345); [PromptHMR arXiv 2504.06397](https://arxiv.org/pdf/2504.06397)
- **SAM 3D Body:**
  - ViT-H (632 M) and DINOv3 (840 M) backbones at 512×512 input.
  - Uses the MHR body model.
  - No cm anthropometry reported. — [arXiv 2602.15989](https://arxiv.org/pdf/2602.15989)
  - A follow-up paper reports "regression to the mean" on pregnancy, atrophy and obesity cases. — [arXiv 2601.06035](https://arxiv.org/abs/2601.06035)
  - Licence: the "SAM License" is royalty-free to use, modify and distribute. Restrictions found in a grep of the text:
    - comply with Trade Controls and privacy law;
    - no ITAR uses or uses prohibited by Trade Controls ("military or warfare purposes, nuclear industries or applications, espionage…");
    - the licensee must not be a Trade-Controls target.

    No non-commercial clause was found. — [LICENSE](https://raw.githubusercontent.com/facebookresearch/sam-3d-body/main/LICENSE)
  - Checkpoints on Hugging Face are gated (manual approval). — earlier notes
- **Multi-HMR (NAVER):** LICENSE.txt is a "Non-Commercial License… You may not use the Materials or derivatives thereof for any commercial purpose". The new Anny-based checkpoint (released 17 Feb 2026, `multiHMR_672_L_anny`, trained on "BEDLAM+ITW+AnnyOne") has a separate checkpoint licence with the **same Non-Commercial terms**. So the Anny body model is Apache-2.0, but NAVER's Anny-based HMR weights are not. The ViT-S variant runs in 29 ms (GPU, per README). — [LICENSE.txt](https://github.com/naver/multi-hmr/blob/main/LICENSE.txt); [Checkpoint_License_Anny.txt](https://download.europe.naverlabs.com/ComputerVision/MultiHMR/Checkpoint_License_Anny.txt); [README](https://github.com/naver/multi-hmr)
- **SMPLer-X:** "S-Lab License 1.0… Redistribution and use for non-commercial purpose". Non-commercial. — [LICENSE](https://raw.githubusercontent.com/caizhongang/SMPLer-X/main/LICENSE)
- **CameraHMR:** the repo has no LICENSE file (contents listing checked 16 Dec 2026), so no licence is granted by default. — [GitHub pixelite1201/CameraHMR](https://github.com/pixelite1201/CameraHMR)
- **HMR 2.0 / 4D-Humans:** MIT code. The weights are trained with SMPL and output SMPL, so the SMPL licence applies at runtime. — [LICENSE.md](https://github.com/shubham-goel/4D-Humans/blob/main/LICENSE.md)
- **PromptHMR** ("Non-Commercial Scientific Research Use Only") and **TokenHMR** (MPI NC). — earlier notes
- **MoGe-2 weights** (SAM 3D Body's default FoV estimator): CC BY-NC-SA 4.0. — [MoGe README](https://github.com/microsoft/MoGe) (earlier notes)

### Inferences
- **On-device feasibility (inference, not measured):**
  - 632–840 M parameters is about 0.6–0.8 GB even at int8.
  - On a mid-range phone (6–8 GB RAM, Mali or Adreno 6xx GPU), expect tens of seconds or more per image and frequent out-of-memory failures.
  - No official TFLite/LiteRT or quantised mobile export of SAM 3D Body, HMR2.0 or SMPLer-X was found.
- **Trap:** "the body model is Apache" does not mean "the HMR weights are commercial". Check each checkpoint separately (Multi-HMR Anny is the example), and check its training data too (BEDLAM is NC).
- **Legitimate commercial use of SAM 3D Body:** on a server, as an annotation or teacher tool producing MHR meshes from your own consented photos. A lawyer should review the SAM License, including whether distilling outputs into a small model creates a "derivative work" under its terms.

### Gaps
- No anthropometric cm benchmark exists for SAM 3D Body, Multi-HMR or CameraHMR.
- No mobile latency numbers were found for any HMR model on Android.

---

## Q4. Clothing-robust methods and depth sensing on cheap Android phones

### Takeaway
The most practical clothing fix is a body/clothes segmenter plus a measurement model trained to "see through" the clothing mask, as Size Stream did. Google's Apache-2.0 MediaPipe SelfieMulticlass model already outputs a "clothes" class on-device.

ARCore depth is not a solution for measurement on cheap phones:
- On non-ToF devices it is depth-from-motion.
- Hardware ToF is rare in the mid-range.
- No cm-level body-girth validation exists.

### Cited Findings
- Size Stream: clothing-aware segmentation plus synthetic clothing-dilated training reduced loose-clothing degradation from +44–48% to +10–15% dimensionless error SD (see Q1). — [doi 10.15221/25.04](https://jrnl.3dbody.tech/papers/2025/2504.pdf)
- MediaPipe SelfieMulticlass (256×256):
  - Classes: background, hair, body-skin, face-skin, clothes, others.
  - Latency on a Pixel 6: 217.76 ms on CPU, 71.24 ms on GPU.
  - Hugging Face model card licence: apache-2.0. — [MediaPipe Image Segmenter guide](https://developers.google.com/edge/mediapipe/solutions/vision/image_segmenter); [HF litert-community/MediaPipe-ImageSegmenter-Selfie-Multiclass](https://huggingface.co/litert-community/MediaPipe-ImageSegmenter-Selfie-Multiclass)
- ARCore Depth API:
  - Uses depth-from-motion and merges data from hardware sensors such as ToF when present; a ToF sensor is not required.
  - "Most accurate" at about 0.5–5 m.
  - Raw Depth gives sparser, more accurate depth with a confidence image.
  - Google lists the specific ToF devices on its supported-devices page; a snippet claims over 88% of active devices support the Depth API (May 2026, unverified). — [ARCore depth overview](https://developers.google.com/ar/develop/unity/depth/overview); [Raw Depth](https://developers.google.com/ar/develop/java/depth/raw-depth?hl=en); [supported devices](https://developers.google.com/ar/devices)
- Depth sensing helps when it is good. The Focused model with a lidar point cloud (Mojave ToF) improved hip from 6.95 to 5.71 cm and waist from 3.91 to 3.41 cm on Fashion-body. — [CVF PDF](https://openaccess.thecvf.com/content/CVPR2025/papers/Chen_A_Focused_Human_Body_Model_for_Accurate_Anthropometric_Measurements_Extraction_CVPR_2025_paper.pdf)
- MeasureXpert takes two partial dressed point clouds and reaches about 1 cm on torso girths on clothed 4D-Dress scans. That needs real depth scans, not phone depth-from-motion. — [ICCV 2025 PDF](https://openaccess.thecvf.com/content/ICCV2025/papers/Zhao_MeasureXpert_Automatic_Anthropometric_Measurement_Extraction_from_Two_Unregistered_Partial_Posed_ICCV_2025_paper.pdf)

### Inferences
- **For factories, a protocol beats an algorithm.** Measure workers or customers in a fitted vest and trousers, or have them hold a loose kameez tight with a belt or clips. Use loose-clothing compensation only as a fallback, and flag "loose clothing detected" from the clothes-mask width minus the body-skin width.
- ARCore depth-from-motion requires the operator to move the phone around a standing person, which adds friction and has unknown accuracy on bodies. Do not invest in it for a mid-range target.
- The SelfieMulticlass model is trained on selfie or close framing at 256×256. Full-body quality at 2.5–3 m is unverified and must be tested on your own photos.

### Gaps
- No cm-level validation of ARCore depth on human bodies was found.
- No count of mid-range (under USD 300) Android phones with ToF in 2026 was found.
- Size Stream's 45,000-image "fashion dataset" is unnamed, and its licence is unknown.

---

## Q5. Segmentation upgrades that run on phone: quality and licences

### Takeaway
Licence-safe on-device segmentation choices are:
- **MediaPipe SelfieSegmenter or SelfieMulticlass** (Apache-2.0, LiteRT-ready, 33–218 ms on a Pixel 6);
- **MobileSAM** (Apache-2.0) or **EfficientSAM** (Apache-2.0), promptable with keypoint boxes for sharper edges;
- **SAM 2.1 tiny** (Apache-2.0).

Avoid:
- **BRIA RMBG-1.4 / 2.0** (non-commercial without a paid agreement; gated);
- **EdgeSAM** and **SMPLer-X** (S-Lab non-commercial);
- **Sapiens** (CC BY-NC).

Keep the current DeepLabV3 + GrabCut only as a fallback. Its mask edges, not the model choice, are the dominant pixel error at 2.5 m.

### Cited Findings

| Model | Licence (checked) | Notes | Source |
|---|---|---|---|
| MediaPipe SelfieSegmenter (square 256×256 / landscape 144×256) | apache-2.0 (HF card) | 33–35 ms on a Pixel 6 | [guide](https://developers.google.com/edge/mediapipe/solutions/vision/image_segmenter); [HF](https://huggingface.co/litert-community/MediaPipe-ImageSegmenter-Selfie-Square) |
| MediaPipe SelfieMulticlass | apache-2.0 (HF card) | 6 classes including clothes; 71 ms GPU | same |
| DeepLab-V3 (MediaPipe, 257×257) | Kaggle TF model; licence not re-checked | 104–124 ms | [guide](https://developers.google.com/edge/mediapipe/solutions/vision/image_segmenter) |
| MobileSAM | Apache-2.0 (GitHub API) | Promptable | [GitHub](https://github.com/ChaoningZhang/MobileSAM) |
| EfficientSAM | Apache-2.0 (GitHub API) | Promptable | [GitHub](https://github.com/yformer/EfficientSAM) |
| EdgeSAM | "S-Lab License 1.0… use for non-commercial purpose" | **Not commercial** | [LICENSE](https://raw.githubusercontent.com/chongzhou96/EdgeSAM/master/LICENSE) |
| BRIA RMBG-1.4 / RMBG-2.0 | HF licence "other" (bria-rmbg-1.4 / bria-rmbg-2.0); page text says "non-commercial use"; gated | **Not commercial** without a BRIA agreement | [HF RMBG-1.4](https://huggingface.co/briaai/RMBG-1.4); [HF RMBG-2.0](https://huggingface.co/briaai/RMBG-2.0) |
| BiRefNet | MIT | Heavy (server-class) | earlier notes |
| SAM 2.1 | Apache-2.0 | Tiny/small variants are borderline on mid-range phones | earlier notes |
| Sapiens | CC BY-NC 4.0 | **Not commercial** | earlier notes |

- MeasureNet found that part-segmentation input beats a binary silhouette for girth regression. — [MeasureNet](https://www.microsoft.com/en-us/research/uploads/prod/2023/10/Nature_WHR_Antonio.pdf)
- Size Stream reports that its new segmenter mainly improved repeatability (coefficient of variation), with a 2% accuracy gain. — [doi 10.15221/25.04](https://jrnl.3dbody.tech/papers/2025/2504.pdf)

### Inferences
- **Pixel-error budget (own arithmetic, not published):** at 2.5 m, a 1.70 m person spanning about 1,600 px gives about 1 mm per pixel. A 3-pixel mask-edge error on each side of a 30 cm section is about 2% width, or about 2 cm girth. Use high-resolution capture (crop to the person, then segment at ≥512 px) instead of 256×256 full-frame masks.
- Segmentation upgrades mostly reduce *variance*. The *bias* terms from Q1 need calibration.

### Gaps
- No published measurement-error benchmark comparing these segmenters was found.
- The MoveNet licence was not re-checked in this pass. It is widely reported as Apache-2.0 via TF Hub/Kaggle.

---

## Q6. Calibration: how many ground-truth subjects, and how to collect them

### Takeaway
To fit and validate a per-measurement linear correction, measure about **50 people per sex** (100 in total), and more if body types are diverse. With fewer than 20 per group, the confidence interval on the bias is about ±1 cm or worse, and slope estimates are unstable.

ISO 20685-1:2018, the scanner-validation standard, is reported to require at least 40 participants. Use a strict ISO 8559-1 / ISO 7250-style tape protocol and two trained measurers, so the tape error is known.

### Cited Findings
- ISO 20685-1:2018 contains a section on estimating the number of subjects. A validation study reports that the standard "recommends a minimum of 40 participants, to ensure a 95% confidence". Most scanners tested exceeded its maximum allowable errors on circumferences. — [ISO 20685-1 preview](https://cdn.standards.iteh.ai/samples/63260/dea930c399014d029ae05da8df410465/ISO-20685-1-2018.pdf); [CMS conferences paper](https://openaccess-api.cms-conferences.org/articles/download/978-1-958651-97-1_25); [IOS Press](https://ebooks.iospress.nl/pdf/doi/10.3233/ATDE200004)
- Size Stream validated with 30 men and 30 women, with 5 repeat mobile scans each, against its booth scanner. Its clothing test used only 8 + 7 subjects, a number the authors call "limited by resources". — [doi 10.15221/25.04](https://jrnl.3dbody.tech/papers/2025/2504.pdf)
- MeasureNet validated on 1,200 participants against trained-staff tape (NHANES protocol). — [MeasureNet](https://www.microsoft.com/en-us/research/uploads/prod/2023/10/Nature_WHR_Antonio.pdf)
- **Own calculation:** the 95% CI half-width on mean bias is 1.96·SD/√n. Residual SD after correction:

  | Residual SD | n = 10 | n = 20 | n = 30 | n = 50 | n = 100 |
  |---|---|---|---|---|---|
  | 2 cm | ±1.24 cm | ±0.88 cm | ±0.72 cm | ±0.55 cm | ±0.39 cm |
  | 3 cm | ±1.86 cm | – | ±1.07 cm | ±0.83 cm | – |

  A 4-coefficient regression (width, depth, height, weight) needs roughly 10–20 subjects per coefficient for stable estimates (a common rule of thumb, not sourced here), i.e. 40–80 per sex.

### Inferences
- **Protocol:**
  - Use 2 measurers trained to ISO 8559-1 definitions: chest at the nipple or bust line, waist at the natural or narrowest point or the trouser waist as the factory defines it, hip at maximum buttock. Use a non-stretch fibreglass tape held horizontal, measure at end of a normal exhale, and take each measurement twice.
  - Record the technical error of measurement (TEM) between the two measurers on about 20 subjects.
  - Photograph immediately after taping, with the same clothing and capture station.
  - Split the data 70/30 into fit and hold-out. Report MAE, bias, 95% limits of agreement and the per-size-band hit rate on the hold-out set.
- **Recruitment:** stratify by size (S to 3XL) and sex. Include high-BMI subjects; BMnet errors on high-BMI adversarial bodies were 2.6× larger (earlier notes).
- **Factory definitions:** waist and chest definitions differ by garment (kurta, trouser, shirt), so calibrate *to the factory's own size-chart definitions*, not to ANSUR's.
- **Cost:** about 100 people × 10 min ≈ 2 measurer-days. This is the single highest-value action. Until it is done, every accuracy claim is unverified.

### Gaps
- The exact ISO 20685-1 sample-size formula and the allowable errors (paywalled) were not read.
- No published South Asian tape-validated photo-measurement dataset was found.

---

## Q7. Recommendation: the best realistic commercial offline Android stack for 2027, and expected MAE

### Takeaway
Ship in three stages:
1. **Now:** controlled capture plus a calibrated regression on the existing features.
2. **2027 H1:** a small MeasureNet-style regressor trained on Anny/MHR synthetic renders (Apache-2.0), with MediaPipe SelfieMulticlass masks (Apache-2.0) and height/weight inputs, fine-tuned on about 100 to a few hundred tape-measured factory subjects.
3. **Optionally:** a server-side SAM 3D Body teacher for data generation only.

Expected chest, waist and hip MAE:
- about 2–3 cm in fitted clothing at a controlled station;
- about 3–5 cm in loose clothing.

For size assignment, expect roughly 70–85% exact size-band hits on a 4–5 cm grading step, and over 95% within one size. This is inferred; validate it.

### Cited Findings
- Direct regressors with 2 views plus metadata reach 1.5–2.4 cm in tight clothing (BMnet, MeasureNet). Mesh-then-measure is 1.5–3× worse. — [arXiv 2210.05667](https://arxiv.org/abs/2210.05667); [MeasureNet](https://www.microsoft.com/en-us/research/uploads/prod/2023/10/Nature_WHR_Antonio.pdf)
- A height/weight-only linear model gives chest 4.2–5.9 cm and waist 5.5–7.4 cm (Focused paper baseline). Any image pipeline must beat this to justify itself. — [CVF PDF](https://openaccess.thecvf.com/content/CVPR2025/papers/Chen_A_Focused_Human_Body_Model_for_Accurate_Anthropometric_Measurements_Extraction_CVPR_2025_paper.pdf)
- Loose-clothing compensation keeps accuracy within 10–15% of clean. — [doi 10.15221/25.04](https://jrnl.3dbody.tech/papers/2025/2504.pdf)
- Commercially clean building blocks: Anny (Apache-2.0), MHR (Apache-2.0), MediaPipe segmenters (apache-2.0), MobileSAM and EfficientSAM (Apache-2.0). Not commercial: BodyM, BEDLAM, SMPL family (without a licence), Multi-HMR including its Anny checkpoint, SMPLer-X, EdgeSAM, RMBG, PromptHMR, Sapiens, MoGe-2. — sources in Q2–Q5

### Inferences

**Recommended stack**

| Layer | Stage A (weeks) | Stage B (2027) |
|---|---|---|
| Capture | Accelerometer-gated pitch (±3°), waist-height tripod or wall mark, 2.5–3 m floor mark, A-pose overlay, fitted clothing | Same, plus "loose clothing" warning |
| Pose | MoveNet Thunder (keep) or MediaPipe Pose Landmarker (Apache) | Same |
| Mask | Crop to person, then MediaPipe SelfieSegmenter at higher resolution; GrabCut as fallback | SelfieMulticlass (body-skin vs clothes) or MobileSAM prompted by keypoints |
| Girth model | Replace ellipse × factor with a per-measurement linear or GBM model on width, depth, height, weight and sex, fitted on about 100 taped subjects | Small CNN (MNASNet/ResNet-18 class, int8 LiteRT, about 5–25 MB) trained on 100k+ Anny/MHR renders with camera/pose/clothing-dilation augmentation, then fine-tuned on taped subjects |
| Body prior | Drop or down-weight ANSUR II; refit priors on local data | Network uses height and weight directly |
| Neck / armhole / sleeve | Regression from taped data (neck about 0.9 corr. with chest is typical; verify locally) | Mesh-derived from Anny/MHR synthetic data, calibrated |
| Size assignment | Map to the factory size chart using the *governing* measurement per garment (chest for kurta and shirt, waist and hip for trousers) with a tolerance band; show the top 2 sizes when within ±1 cm of a boundary | Same, plus per-factory learned mapping from fit-feedback returns |
| Validation | Hold-out MAE, bias, LoA and size-hit rate per sex and size band | Same, on Test-B-style "uncontrolled" captures |

**Expected MAE (inferred, not measured)**
- Current uncalibrated pipeline: likely 3–8 cm on girths. It may be no better than a height/weight-only regression (4–7 cm).
- Stage A: about 2.5–4 cm.
- Stage B: about 2–3 cm in fitted clothing and 3–5 cm in loose clothing.
- Shoulder width: about 1–2 cm.
- Sleeve and inseam: about 1–2 cm with good keypoints and calibration.
- Neck: about 1–1.5 cm only if regressed from other measurements. There is no published image-based neck validation.

**Main traps**
1. Hidden NC dependencies: SMPL files, BEDLAM, BodyM and MoGe-2 inside a "commercial" pipeline.
2. "Apache body model" ≠ "Apache HMR weights" (Multi-HMR Anny).
3. Using SAM 3D Body on-device is infeasible.
4. Claiming accuracy without a tape-validated hold-out.
5. Hand-tuned factors that cancel one bias in one clothing condition and break in another.
6. Ignoring camera pitch.

### Gaps
- No published system validates photo-based girths or size assignment for South Asian garment factories.
- Size-band hit rates as a function of MAE were not found in the literature. The 70–85% figure is a reasoned estimate and should be measured on the calibration hold-out.
- Training cost and synthetic-to-real gap for Anny- or MHR-based measurement regressors are unknown, because no published example exists.
