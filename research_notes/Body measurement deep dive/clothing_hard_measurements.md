# Body shape under loose clothing, and hard measurements (neck, armhole, bicep, wrist, thigh, inseam)

Research date: Dec 2026. Builds on `../Body measurement from photos/` (3DLOOK claims, BodyM/ANSUR dataset overview, 2D pipelines). Those points are not repeated here.
Tags: **[unverified]** means seen only in a search snippet, secondary source or vendor claim. **[own analysis]** means computed here from the public ANSUR II CSVs.

## Q1. Body-under-clothing estimation from images: methods and reported errors

### Takeaway
Academic "body under clothing" methods (ClothHMR, ETCH, ICON/ECON family, Cloth2Body) report pose and mesh metrics (MPJPE, PVE, mIoU) on synthetic or Western-casualwear data. None reports tape-style girth errors in cm for robes, dresses or kurta/kameez. The only per-condition measurement evidence comes from industry. Size Stream (2025, peer-reviewed conference journal) found that a model unaware of clothing loses about 45% accuracy on loose clothes, and a clothing-aware model cuts that loss to about 10-15%. Waist, stomach and bicep are the most biased girths.

### Cited Findings
- **ClothHMR (arXiv Dec 2025):** single image to SMPL. It "tailors" the clothing silhouette back to the body using body-part semantics and body-edge prediction, then aligns features with a large human vision foundation model. Code: starVisionTeam/ClothHMR. — [arXiv 2512.17545](https://arxiv.org/html/2512.17545v1)
  - Evaluated on Cloth4D (100k synthetic clothed humans, mIoU only), THuman2.0 (525 scans), EMDB and 3DPW. It reports MPJPE, PA-MPJPE and MVPE but **no body-measurement or cm girth error**. The authors admit that existing datasets lack loose clothing. — same source
  - 3DPW MPJPE/PA-MPJPE/MVPE: ClothHMR 59.9/41.9/59.2 vs TokenHMR 60.8/43.7/62.8. On the first block (probably THuman2.0): 46.9/35.6/63.6 vs TokenHMR 58.1/42.6/74.9. Cloth4D mIoU: 0.846 vs 0.799. The column mapping was garbled when extracted, so check against the PDF. **[partly unverified]** — same source
  - Stated failure modes: extreme obesity and unusual poses, which are beyond what SMPL can express. — same source
- **ETCH (arXiv 2503.10624, 2025):** fits a body to a clothed 3D point cloud (a scan, not a photo). It predicts cloth-to-body "tightness" displacement vectors with local SE(3) equivariance, then fits inner-body markers. It reports 16.7-69.5% better body-fitting accuracy on loose clothing and 49.9% average shape improvement over prior methods, on CAPE and 4D-Dress. The abstract gives no absolute mm values. — [arXiv 2503.10624](https://arxiv.org/abs/2503.10624)
  - 4D-Dress includes dresses and loose outer garments, making it the closest public benchmark to robe or kameez silhouettes. **[inference from dataset name/content; not verified here]**
- **Wuhrer et al. (2013/2014), "Estimation of human body shape and posture under clothing":** waist circumference is the hardest measurement to recover because large clothing folds hide the body. The method can fail with wide skirts or dresses. — [arXiv 1312.4967](https://arxiv.org/pdf/1312.4967) **[snippet-level]**
- **PocoLoco (arXiv 2411.04249, 2024):** a template-free point-diffusion model for loose clothing, with a 75k-frame, 2-subject dataset. It generates clothing and does not estimate measurements. — [arXiv 2411.04249](https://web3.arxiv.org/pdf/2411.04249v1) **[snippet-level]**
- **Cloth2Body (ICCV 2023):** generates a 3D body from a 2D clothing image. — [CVF](https://openaccess.thecvf.com/content/ICCV2023/papers/Dai_Cloth2Body_Generating_3D_Human_Body_Mesh_from_2D_Clothing_ICCV_2023_paper.pdf) (no measurement errors retrieved)
- **Weak-calibration monocular study (arXiv 2601.01639, Jan 2026):** 4 subjects (the author and household members), errors reported in inches. Loose clothing "inflates apparent width in segmentation masks", causing systematic waist overestimation, worst for the subject in a loose garment. The sample is far too small to generalise. — [arXiv 2601.01639](https://arxiv.org/pdf/2601.01639)
- **TightCap (2019):** models a "clothing tightness field" to recover body shape under clothing from scans. — [arXiv 1904.02601](https://arxiv.org/pdf/1904.02601) (no numbers retrieved)

### Inferences
- No published method has been validated on South Asian loose garments (kameez, kurta, abaya, shalwar). Treat any academic number as an optimistic lower bound on error.
- Under loose clothing, the silhouette is only an upper bound on the body. Girths at the waist, stomach and hip, and the thigh under shalwar, are effectively guessed from priors (height, weight, visible fitted regions such as the wrist, neck and shoulders).

### Gaps
- No paper found with cm girth error under robes or dresses. ICON, ECON, SiTH, GarmentRecovery and "DiffBody" body-fitting error on loose clothing was not retrieved; the name "DiffBody" could not be confirmed as a body-under-clothing method.
- ETCH absolute mm errors per clothing type were not retrieved from the full paper.

## Q2. Do commercial systems handle loose clothing, and how?

### Takeaway
Yes, but documented in detail only by Size Stream. It segments clothes from body, then uses a measurement model trained on synthetic data plus real clothing masks. 3DLOOK claims a "clothing database" correction but publishes nothing (see earlier notes). The PolyU 1Measure claim (<2 cm loose, <1 cm tight) is a 2018 press release only.

### Cited Findings
- **Size Stream SOC (Scan-over-Clothes), 3DBODY.TECH Journal Vol. 2, Dec 2025, doi 10.15221/25.04:** — [Gilmer & Hauser, Size Stream](https://proc.3dbody.tech/papers/2025/2504.pdf)
  - Earlier practice: a loose-clothes detector in the real-time quality checker (CHECKER) told users to change into tight clothes.
  - New pipeline:
    1. A Body-Plus-Clothes (BPC) segmenter labels background, clothes and bare body. It was trained on real images, supervised by manually corrected output from an open-source segmenter.
    2. The SOC body-measurement model takes the BPC masks as input. It was trained on "clean" silhouettes combined with clothing masks taken from real loose-clothed scans, plus internal synthetic data, so that it predicts the same measurements with or without loose clothes.
  - Results on Dataset 2 (8 men, 7 women; 5 clean and 5 loose phone scans each; Size Stream SS20 scanner as reference; metrics averaged over 46 measurements; dimSTD = SD of % error):
    - Men: clean 3.62% → loose, old model 5.20% (+44%) → loose, SOC 3.97% (+10%).
    - Women: clean 3.82% → loose, old model 5.66% (+48%) → loose, SOC 4.40% (+15%).
  - The loose clothing was self-chosen everyday wear: shorts, slacks, jeans, sweatpants, t-shirts, sweaters. It was "marginally loose and only partially covering the body", not robes or dresses.
  - Stomach, waist and bicep are the girths most sensitive to loose clothing. SOC "effectively eliminated" their bias (Fig. 4; figure values not extracted).
  - On clean scans SOC is slightly worse than the old model (dimSTD +7% men, +10% women, Dataset 1: 30 men + 30 women).
  - The new segmenter alone improved repeatability (CV) by 12-14% and accuracy by 2%.
- **PolyU 1Measure (2018):** two photos and a prior built from 10,000+ scans, giving 50+ measures including neck, thigh, calf, knee, arm length and shoulder slope. Claims <1 cm error in tight clothing and <2 cm in loose clothing. No study cited. — [PolyU release, 10 Apr 2018](https://polyu.edu.hk/archive/media-releases/en/index_id_6527.html) **[vendor claim]**
- **US patents 10,565,782 and 11,062,510**, "Facilitating body measurements through loose clothing and/or other obscurities using 3D scans and smart calculations": inventor Camila Dorin, 2015 priority. The assignee was not confirmed, and there is no evidence it is 3DLOOK. — [USPTO 10565782](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/10565782) **[claims not read]**
- An RGB-D body-measurement patent says loose clothing adds contour noise. It reports example error rates of about 6.1% for bust and 2.3% for waist on a few users. — [USPTO 11527026](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/11527026) **[snippet-level]**
- Silhouette-as-upper-bound body-shape patents (Brown University / Body Labs family) treat clothed silhouettes as constraints the body must lie inside. — [USPTO 9189886](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/9189886) **[snippet-level]**

### Inferences
- The Size Stream recipe can be reproduced: (i) a three-class body/clothes/background segmenter, then (ii) a measurement regressor trained with clothing masks composited onto clean silhouettes. Kameez/shalwar masks would have to be collected locally.
- Expect about 10-15% worse relative error under mildly loose clothes even with correction. Full-length loose kameez and shalwar will be worse; the size of that gap is unknown.

### Gaps
- No 3DLOOK patent on loose-clothing correction was found. Bodygram and Esenca methods were not found.
- Per-measurement cm values from the Size Stream Fig. 4 were not extracted.

## Q3. Neck, armhole, bicep, wrist, thigh, inseam: definitions and image-based errors

### Takeaway
Image-based per-measurement cm errors are published for bicep, wrist, thigh and leg length (BodyM, tight clothing: about 0.4-1.1 cm MAE), but **not for neck or armscye**. ISO 8559-1:2017 numbers neck girth 5.3.2 and armscye girth 5.3.15. The exact text is paywalled.

### Cited Findings
- **BodyM / BMnet (Amazon, WACV 2023)**, Test-A, tight clothing, A-pose, front and side silhouettes, MAE in mm (adversarial augmentation): — [arXiv 2210.05667](https://ar5iv.labs.arxiv.org/html/2210.05667)

  | Measurement | MAE (mm) |
  |---|---|
  | Wrist | 4.3 |
  | Forearm | 5.2 |
  | Ankle | 5.6 |
  | Shoulder breadth | 6.1 |
  | Bicep | 6.4 |
  | Arm length | 7.1 |
  | Calf | 7.9 |
  | Shoulder-to-crotch | 8.9 |
  | Height | 8.9 |
  | Thigh | 11.2 |
  | Leg length | 11.2 |
  | Hip | 11.3 |
  | Waist | 15.8 |
  | Chest | 18.8 |
  | **Mean** | **9.2** |

  - BodyM has no neck and no armscye.
  - The table setting is slightly ambiguous: the Table 9 mean does not match Table 3.
  - Test-B (in-the-wild) per-measurement results are in the supplement and were not retrieved.
- **ISO 8559-1:2017** (still current): 5.3.2 Neck girth, 5.3.15 Armscye girth. — [DIN TOC](https://www.din.de/de/mitwirken/normenausschuesse/textilnorm/veroeffentlichungen/wdc-beuth:din21:271358274/toc-2649956/download); [ISO 61686](https://www.iso.org/standard/61686.html)
  - Neck girth (Bodygram's paraphrase of ISO 5.3.2): circumference just below the thyroid cartilage (Adam's apple), perpendicular to the neck's long axis. — [Bodygram measurement definitions](https://docs.bodygram.com/platform/measurement-definitions)
  - Armscye girth (ASTM D5219 wording, close to ISO): a loop from the shoulder joint over the front and back break-points and through the armpit, arms hanging. — [ASTM D5219 sample](https://cdn.standards.iteh.ai/samples/90692/6af5bf59f3934e64958c2cc7497fe25b/ASTM-D5219-15.pdf) **[secondary; ISO wording unverified]**
  - IBV "Digital Measuring Tape" catalogue gives scan-landmark definitions, e.g. the back neck point (cervicale) projected to the skin. — [IBV](https://services.ibv.org/3dmodel/doc/DigitalMeasuringTape_3dModel.html)
- **Typical mesh implementation (common practice, not a standard):**
  - Neck: a plane through landmark vertices below the larynx, tilted along the neck axis.
  - Armscye: a closed path through the acromion, the anterior and posterior axillary folds and the axilla.
  - Bicep: a plane perpendicular to the upper-arm bone at its maximum girth or mid-point.
  - Thigh: horizontal, just below the gluteal fold.
  - Inseam: crotch vertex to floor, or crotch-height minus shoe.
  - Sources: [Automatic Estimation of Anthropometric Human Body Measurements (review)](https://ar5iv.labs.arxiv.org/html/2112.11992); [arXiv 2501.06014](https://arxiv.org/html/2501.06014v1). **[general description; per-measurement definitions not verified in these sources]**
- 3D-scan pipelines (fitted template then measurement) report MAE of 2.5-16 mm depending on the measurement. — [arXiv 2112.11992](https://ar5iv.labs.arxiv.org/html/2112.11992) **[snippet-level]**

### Inferences
- On SMPL-type meshes the armscye is poorly defined. The armpit region is pinched and blended, and the arm pose (A-pose vs arms down) changes the loop. Expect armscye to be the least reliable mesh measurement. Tailors often use armhole = f(chest) or armscye depth from pattern drafting rules instead.
- Neck is short and often occluded by collars or dupatta, and the hair line interferes. In photos it is better predicted from priors (see Q4) than measured.

### Gaps
- No paper or system found that reports image-based neck or armscye error in cm with independent ground truth. PolyU's neck claim is aggregated and from a press release.
- Exact ISO 8559-1 text for 5.3.2 and 5.3.15 was not available because it is paywalled.

## Q4. Can easy measurements predict neck, armhole, bicep, thigh and inseam within ±1-2 cm?

### Takeaway
**[own analysis]** on ANSUR II (US Army 2012; 4,082 men, 1,986 women), 5-fold cross-validated OLS:
- **Wrist:** easily within ±1 cm.
- **Neck:** RMSE about 1.1-1.5 cm. Roughly 85-92% fall within ±2 cm, but only 50-64% within ±1 cm.
- **Bicep and thigh:** about 1.4-2.3 cm RMSE.
- **Inseam (crotch height):** about 2.3 cm RMSE even with height. It does **not** reach ±1-2 cm, so measure it from the image (leg length) instead.
- **Adding chest, waist and shoulder width:** helps little for neck and inseam. It helps for thigh only when hip/buttock girth is added.

These figures assume tape-exact inputs. Photo-estimated inputs will widen the errors.

### Cited Findings
- **Data source:** ANSUR II public CSVs (male and female files, analysed separately as Army guidance advises). Units are mm; `weightkg` is kg×10. — [Penn State OpenLab ANSUR II](https://www.openlab.psu.edu/ansur2/); [Health.mil](https://ph.health.mil/topics/workplacehealth/ergo/Pages/Anthropometric-Database.aspx)
- **[own analysis]** 5-fold CV OLS. Predictor sets:
  - A = stature + weight
  - B = A + chest circumference + waist circumference + biacromial breadth
  - C = B + buttock (hip) circumference + shoulder circumference

  | Target (sex, mean, SD) | Set | R² | RMSE (cm) | MAE (cm) | within ±1 cm | within ±2 cm |
  |---|---|---|---|---|---|---|
  | Neck circ. (M, 39.8, SD 2.6) | A | 0.67 | 1.49 | 1.17 | 51% | 83% |
  | | B | 0.68 | 1.45 | 1.14 | 53% | 84% |
  | | C | 0.71 | 1.40 | 1.10 | 55% | 85% |
  | Neck circ. (F, 33.0, SD 1.9) | A | 0.60 | 1.22 | 0.95 | 61% | 90% |
  | | C | 0.65 | 1.13 | 0.89 | 64% | 92% |
  | Neck base circ., about collar seam (M) | B | 0.62 | 1.58 | 1.25 | 49% | 80% |
  | Neck base circ. (F) | B | 0.56 | 1.30 | 1.03 | 57% | 88% |
  | Biceps circ., **flexed** (M, 35.8) | A | 0.70 | 1.88 | 1.46 | 44% | 74% |
  | | C | 0.79 | 1.57 | 1.24 | 50% | 81% |
  | Biceps circ., flexed (F, 30.6) | C | 0.80 | 1.36 | 1.07 | 55% | 87% |
  | Wrist circ. (M, 17.6) | A | 0.55 | 0.60 | 0.48 | 91% | 100% |
  | Wrist circ. (F, 15.5) | A | 0.54 | 0.53 | 0.42 | 93% | 100% |
  | Thigh circ. (M, 62.5) | A | 0.85 | 2.26 | 1.77 | 36% | 64% |
  | | B | 0.87 | 2.07 | 1.63 | 38% | 67% |
  | | C | 0.92 | 1.66 | 1.31 | 46% | 78% |
  | Thigh circ. (F, 61.6) | C | 0.92 | 1.62 | 1.28 | 46% | 79% |
  | Crotch height, inseam proxy (M, 84.6) | A | 0.75 | 2.34 | 1.84 | 34% | 62% |
  | | C | 0.75 | 2.31 | 1.82 | 34% | 63% |
  | Crotch height (F, 78.2) | C | 0.74 | 2.28 | 1.81 | 36% | 61% |
  | Sleeve outseam (M) | B | 0.65 | 1.82 | 1.44 | 43% | 74% |
  | Shoulder circ. (M) | B | 0.90 | 2.06 | 1.62 | 39% | 68% |

- ANSUR II has **no armscye girth**. It has interscye I/II (back widths) and axilla height only. The 1988 ANSUR includes scye circumference. — column list in the [ANSUR II CSV](https://tools.openlab.psu.edu/publicData/ANSUR_II_MALE_Public.csv) **[ANSUR 1988 scye claim from memory; unverified]**
- Penn State OpenLab (ANSUR-based): lengths regress well on stature (shoulder height R² = 0.93), breadths poorly (shoulder breadth R² = 0.15). Stature plus BMI regressions are proposed for estimating many dimensions from a few. — [OpenLab proportionality constants](https://www.openlab.psu.edu/2018/02/05/proportionality-constants)
- A height+weight linear-regression paper (Sensors 2022) was criticised in peer review: its errors could not be reproduced on ANSUR 88, and its scan-derived girths are not comparable to tape. — [MDPI review report](https://mdpi.com/1424-8220/22/5/1885/review_report); [PMC8914647](https://pmc.ncbi.nlm.nih.gov/articles/PMC8914647)

### Inferences
- **Neck/collar:** a regression from height and weight alone gives about ±1.2-1.5 cm RMSE, about the same as tape-measurer repeatability for neck. For a shirt collar (usually sized in 1 cm or ½ in steps plus ease), a regression prior blended with any visible neck width is adequate. A pure-image neck measurement is unlikely to beat it.
- **Inseam:** stature alone leaves about 2.3 cm RMSE, because leg-to-torso ratio varies. Measure the leg directly from keypoints (crotch to ankle) in the image; BodyM leg length reaches about 1.1 cm MAE in tight clothes. Under shalwar the crotch point is hidden, so fall back to the hip-joint keypoint plus an offset, or to the regression.
- **Bicep/thigh:** a regression gives about 1.4-2.3 cm. Hip girth matters a lot for thigh (R² 0.87 → 0.92). ANSUR biceps is flexed, so relaxed bicep needs another source (e.g. CAESAR or BodyM).
- **Armhole:** no public dataset regression was found. Practical routes: (a) pattern-drafting rules (armhole ≈ a fraction of chest plus ease, varying by system), or (b) a mesh loop on a fitted body, both unvalidated. Collecting local tape data is the only way to quantify the error.
- **Population shift:** ANSUR II is fit young US soldiers. Coefficients will be biased for Pakistani civilians, so refit or calibrate on local tape data. The RMSE values are best-case, because predictors are tape-exact. With photo inputs carrying about 2-4 cm chest/waist error, the output errors grow; for neck the impact is small because chest/waist add little beyond height and weight.

### Gaps
- No published ANSUR II regression table (R²/SEE) for neck or crotch height was retrieved, so the numbers above are this note's own computation and should be re-run before use. Script: `/tmp/claude-1000/s/756347884312/scratchpad/scripts/reg.py`, which is temporary.
- No anthropometric study found predicting armscye girth or depth from chest/height with SEE.
- No South Asian anthropometric regression was found.
