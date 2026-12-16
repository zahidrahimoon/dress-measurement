# Technical methods for estimating tailoring body measurements from 1-2 phone photos

Scope: height, shoulder width, chest/waist/hip circumference, sleeve, inseam and neck from ordinary phone photos of a standing person. Research date: Dec 2026. Unit note: many papers report mm; 10 mm = 1 cm.

## 1. 2D approaches: pose keypoints + segmentation -> widths -> circumferences

### Takeaway
The classic pipeline segments the person, finds landmark heights with keypoints, measures front width and side depth at each slice, turns pixels into cm with a scale reference, then gets the girth from an ellipse perimeter (optionally corrected by regression). It works for linear measurements and roughly for girths in fitted clothing. Simple ellipses fit the chest and some body types poorly, so most serious systems add learned regression.

### Cited Findings
- Symmetry 16(1):49 (Montazerian & Fol Leymarie, Goldsmiths, published Dec 2023), two views (front + side) [Source](https://www.mdpi.com/2073-8994/16/1/49/htm):
  - Detection and segmentation: MobileNet-SSD locates body-part ROIs, then classic CV (Canny edges, thresholding, HSV/YCbCr skin detection) finds the contours.
  - Girth model: an ellipse is fitted per horizontal slice from front width and side depth. The authors compared six perimeter approximations and used one formula when the major axis is at most 3x the minor axis and another for more elongated ellipses.
  - Scale: checkerboard as the main reference. User height was tested as an alternative, and credit-card-sized objects are proposed.
  - Results: ±1 cm average difference from tape for chest, bust, waist and hip. Mean difference was 0.76 cm (Eq. 1) and 0.66 cm (Eq. 2). The sample was only 78 women.
  - Capture requirements: fitted clothing at waist, shoulders and neck; hair off the shoulders; a clear A-pose.
  - Failure modes: errors rose with creased clothing and with camera distance under 0.5 m or over 3 m. A weak A-pose (arms close to the body) broke marker placement. Height calibration is sensitive to user error, and the paper says up to 70% of users may not know their height precisely.
- A study on bust and waist estimation from front and side images compared trapezoid and ellipse perimeters, then used ML regression. It found body type strongly affects ellipse-based methods [Source](https://ojs.global-sci.org/index.php/JFBI/article/download/13137/26190/27420). Only seen via a search snippet; the full text was not read.
- A technical document says a single ellipse fits the chest poorly and uses a double-ellipse model for the waist [Source](https://www.scribd.com/document/723797845/Dom-Tech-7). This is a low-quality, unattributed source.
- Samsung-style patents use a segmentation map, pose keypoints and depth for bust, waist and hip. With only a front image, they estimate the back half of the girth as a straight-line length times an empirical factor [Source](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/10909709).
- "An Empirical Study of Monocular Human Body Measurement Under Weak Calibration" (arXiv 2601.01639, Jan 2026):
  - Compares three approaches: landmark geometry (MediaPipe-style keypoint distances), pose-driven regression, and object-calibrated silhouettes [Source](https://arxiv.org/abs/2601.01639).
  - Finding: there is a clear trade-off between user effort during calibration and how stable the girth estimates are.
  - The abstract gives no cm numbers.
- MeasureNet (npj Digital Medicine 2023) found that a semantic segmentation image as input (23 body-part classes) beat a binary silhouette [Source](https://www.microsoft.com/en-us/research/uploads/prod/2023/10/Nature_WHR_Antonio.pdf).

### Inferences
- How each measurement maps to keypoints and silhouette:
  - Linear measurements map directly: shoulder width is the shoulder keypoints or the silhouette width at shoulder level; sleeve is shoulder->elbow->wrist; inseam is crotch->ankle; height is the silhouette top to bottom.
  - Keypoints sit at joint centres, not at bony landmarks. The acromion (shoulder tip) and the crotch are not keypoints, so systematic offsets need per-measurement calibration against tape data.
  - Neck girth is the hardest 2D measurement: the slice is small, and the hair and collar get in the way.
- Recommended small-team 2D baseline:
  - Components: RTMPose or ViTPose (or MediaPipe for on-device use), plus SAM2 or Sapiens body-part segmentation, plus front and side photos with height as the scale.
  - Girths: start from an ellipse perimeter (Ramanujan approximation), then fit a per-measurement linear or GBM correction on a small tape-measured set.
  - This is cheap and explainable, but depends heavily on clothing.
- The tool choices (MediaPipe, OpenPose, ViTPose, RTMPose, SAM/SAM2, rembg, DeepLabV3, Sapiens) are interchangeable components. No source found here benchmarks them for measurement accuracy specifically.

### Gaps
- No peer-reviewed benchmark compares keypoint detectors or segmenters for measurement error.
- No published cm errors for neck, sleeve or inseam from pure 2D ellipse pipelines were found.
- Per-measurement values in the Symmetry paper (Table 1) were not retrievable.

## 2. 3D mesh approaches (SMPL/SMPL-X fitting and regressors)

### Takeaway
Off-the-shelf mesh regressors give plausible meshes but poor metric shape, with girth errors of about 6-16 cm on real benchmarks. SHAPY (CVPR 2022), which was trained with measurement and attribute supervision, cuts this to about 5-10 cm, which is still far from tailoring tolerance. Meshes are useful as a prior or as an intermediate step, not as the final measurement source, unless a measurement-specific head is added.

### Cited Findings
- SHAPY (Choutas et al., CVPR 2022) [Source](https://ar5iv.arxiv.org/html/2206.07036):
  - Approach: regresses SMPL-X shape from a single RGB image, trained with model-agency measurements (height, chest, waist, hip) and linguistic shape attributes.
  - Errors on the HBW test set (mm):

    | Method | Height | Chest | Waist | Hips |
    |---|---|---|---|---|
    | SHAPY | 51 | 65 | 69 | 57 |
    | ExPose | 85 | 99 | 92 | 94 |
    | SPIN | 59 | 92 | 78 | 101 |
    | TUCH | 58 | 89 | 75 | 57 |
    | STRAPS | 135 | 167 | 145 | 102 |

  - Errors on MMTS model-agency data (MAE, mm):

    | Method | Height | Chest | Waist | Hips |
    |---|---|---|---|---|
    | SHAPY | 71 | 64 | 98 | 74 |
    | ExPose | 107 | 107 | 136 | 92 |

  - On SSP-3D (tight clothing), the silhouette-based method of Sengupta et al. beat SHAPY: PVE-T-SC 13.6 vs 19.2.
  - Stated limitations: model-agency data under-represents larger and high-BMI bodies, and muscular bodies are poorly captured.
- How measurements are taken from a mesh (SHAPY, following Wuhrer et al.) [Source](https://ar5iv.arxiv.org/html/2206.07036):
  - The shaped mesh is put in a canonical T-pose.
  - Height is the top of the head to the heel.
  - Circumferences come from slicing the mesh with a horizontal plane at a landmark height, taking the convex hull of the intersection, and summing the hull edge lengths.
  - Weight is volume times average density.
  - All of these are differentiable with respect to the shape parameters (β).
- The same convex-hull slicing over an SMPLify-X fit (OpenPose + SMPLify-X from one image) is used in a 2025 clothing-fit framework [Source](https://thesai.org/Publications/ViewPaper?Volume=16&Issue=6&Code=ijacsa&SerialNo=45).
- MeasureNet (2023) compared approaches on real users against trained-staff tape [Source](https://www.microsoft.com/en-us/research/uploads/prod/2023/10/Nature_WHR_Antonio.pdf):
  - Male MAE in mm (women were similar or worse):

    | Method | Hip | Waist | Chest |
    |---|---|---|---|
    | SPIN | 105 | 128 | 162 |
    | STRAPS | 74 | 66 | 50 |
    | Sengupta et al. (sex-specific) | 39 | 43 | 51 |

  - MeasureNet's own variant that reconstructs SMPL first, then measures (3 views), had higher error than direct prediction (3 views):

    | MeasureNet variant (3 views) | Hip | Waist | Chest |
    |---|---|---|---|
    | SMPL then measure | 24 | 25 | 24 |
    | Direct prediction | 14 | 16 | 16 |

  - The authors: "Direct prediction allows the measurement of each body part to be independent of the space of global SMPL parameters and results in better prediction of subtle body shape details."
- CameraHMR (arXiv 2411.08128, 2024) [Source](https://arxiv.org/pdf/2411.08128):
  - Adds perspective camera (FoV) estimation to HMR.
  - SSP-3D result: PVE-T-SC 11.6 vs 13.6 for Sengupta et al. This metric rescales the prediction to ground-truth scale first, so it measures shape, not absolute size.
  - The authors note that most HPS benchmarks cover average body shapes.
- PromptHMR (arXiv 2504.06397, 2025) improves body shape with natural-language shape descriptions as prompts [Source](https://arxiv.org/html/2504.06397v2).
- SAM 3D Body (Meta; arXiv 2602.15989, Feb 2026; CVPR 2026) [Source](https://arxiv.org/abs/2602.15989):
  - A promptable single-image full-body HMR model using a new Momentum Human Rig (MHR) that decouples skeleton and surface shape.
  - Accepts 2D keypoint and mask prompts; open source.
  - No metric body-measurement numbers were found.
- "A Focused Human Body Model for Accurate Anthropometric Measurements Extraction" (Chen et al., CVPR 2025) [Source](https://openaccess.thecvf.com/content/CVPR2025/html/Chen_A_Focused_Human_Body_Model_for_Accurate_Anthropometric_Measurements_Extraction_CVPR_2025_paper.html):
  - Adds a bypass CNN/ResNet network on a frozen SMPLer-X backbone, with a dynamic loss that focuses on the target measurement regions.
  - Builds a multimodal benchmark of depth, point clouds, mesh and measurements.
  - Its reported average chest MAE of 3.32 cm comes from a third-party summary only [Source](https://chatpaper.com/paper/153910) and is unverified (the CVF PDF returned 403).
- Related 2025 work:
  - SMPLest-X (arXiv 2501.09782) scales up expressive SMPL-X estimation [Source](https://arxiv.org/html/2501.09782).
  - A CVPR 2025 workshop paper converts 36 anthropometric measurements into SMPL-X shape parameters, i.e. the inverse direction, which is useful when the user provides some tape values [Source](https://openaccess.thecvf.com/content/CVPR2025W/CVSPORTS/papers/Ludwig_Leveraging_Anthropometric_Measurements_to_Improve_Human_Mesh_Estimation_and_Ensure_CVPRW_2025_paper.pdf).

### Inferences
- Shape regressors are trained mostly on pseudo-labelled in-the-wild data with weak shape supervision and shape priors. SHAPY explicitly names these priors as pulling other methods toward average shapes. Regressors therefore tend to predict near-average β: errors are low for average bodies and large for high or low BMI.
- HMR 2.0 / 4DHumans, CLIFF, TokenHMR, Multi-HMR and PIXIE are optimised for pose (MPJPE). They are not expected to beat SHAPY-class shape accuracy without extra supervision. Specific shape numbers for these models were not retrieved here.
- Practical use of a mesh in a prototype:
  - Use it to get a body-part-aware, pose-normalised representation (canonical A/T-pose).
  - Then either fine-tune β with a silhouette, keypoint and height loss (SMPLify-X style, front + side), or feed features into a direct measurement regression head.
  - Fixing height in the fit removes the scale ambiguity.
- Mesh-based measurement gives consistent definitions (convex-hull girths ≈ tape around the body) and covers all tailoring measures (neck, sleeve, inseam) from one model. That is a real advantage over 2D.

### Gaps
- Metric (cm) measurement errors for HMR 2.0, TokenHMR, Multi-HMR, PIXIE, CameraHMR, PromptHMR and SAM 3D Body were not found in the sources retrieved. Their papers report pose or shape-scaled metrics.
- The full tables of the CVPR 2025 focused-model paper and of MeasureXpert (ICCV 2025) could not be retrieved; both pages returned 403.

## 3. Direct anthropometry-from-image models (BodyM, MeasureNet, etc.)

### Takeaway
Directly regressing measurements from front + side silhouettes or segmentations, plus height and weight, is the most accurate published family. With 2-3 views plus metadata, errors are about 1-2 cm MAE for most girths and under 1 cm for some linear measures. This beats mesh-then-measure by roughly 1.5-3x on the same data.

### Cited Findings
- BodyM / BMnet (Ruiz et al., Amazon, 3DV 2022) [Source](https://arxiv.org/abs/2210.05667):
  - Dataset: 2,505 real subjects (train 2,018 / Test-A 87 / Test-B 400), with more than 8,000 front and lateral silhouettes plus height, weight and 14 measurements.
  - The 14 measurements are ankle, arm length, bicep, calf, chest, forearm, head-to-heel, hip, leg length, shoulder breadth, shoulder-to-crotch, thigh, waist and wrist.
  - Ground truth comes from Treedy photogrammetry scans posed to an A-pose.
  - Capture: subjects wore tight-fitting clothing in A-pose. Train and Test-A were shot in a well-lit indoor setup; Test-B was photographed with varied camera orientation and lighting.
  - Only silhouettes are released; RGB is withheld for privacy.
  - Architecture: front and side silhouettes are concatenated into a 640×960 image, with constant height and weight channels added. This feeds a MNASNet backbone and an MLP that outputs the 14 measurements directly.
  - Adversarial augmentation uses an SMPL-based differentiable simulator to find hard (mostly high-BMI) shapes.
  - Ablation on Test-A (mm):

    | Setting | Chest MAE | Hip MAE | Waist MAE | TP50 |
    |---|---|---|---|---|
    | Single view | 34.0 | 31.0 | 31.9 | 17.1 |
    | Front + side | 28.7 | 28.3 | 27.3 | 14.9 |
    | Front + side + height | 19.4 | 16.0 | 18.7 | 8.0 |
    | Front + side + weight | 15.2 | 10.5 | 13.7 | 7.2 |
    | Front + side + height + weight | 15.9 | 9.7 | 15.4 | 7.3 (TP90 18.4) |

    Weight helps more than height.
  - Per-measurement MAE (mm, Test-A, adversarial augmentation, reduced-training-set table):

    | Ankle | Arm length | Bicep | Calf | Chest | Forearm | Head-to-heel | Hip | Leg length | Shoulder breadth | Shoulder-to-crotch | Thigh | Waist | Wrist | Overall |
    |---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
    | 7.6 | 9.9 | 11.3 | 10.9 | 23.0 | 7.2 | 9.2 | 18.1 | 15.0 | 7.7 | 9.3 | 14.1 | 21.1 | 5.5 | 12.1 |

  - Comparison with mesh methods on BodyM (single view, no metadata):

    | Method | Overall TP90 (mm) |
    |---|---|
    | SPIN | 81 |
    | STRAPS | 104 |
    | Sengupta et al. | 69 |
    | BMnet | 42 |

  - On BodyFit real subjects, BMnet's overall MAE was 9.7 mm (male) vs 11.0 for Yan et al., and 9.0 mm (female) vs 10.5.
  - Errors on high-BMI adversarial bodies were much larger: 92.2 vs 34.8 mm mean for random samples.
- MeasureNet (Choudhary et al., Microsoft, npj Digital Medicine 2023) [Source](https://www.microsoft.com/en-us/research/uploads/prod/2023/10/Nature_WHR_Antonio.pdf):
  - Pipeline: the app captures front, side and back colour photos with voice guidance, plus user-entered height, weight and sex. Images are segmented into 23 body parts. A ResNet-18-based network with self-attention regresses the girths directly.
  - Trained only on synthetic SMPL renders, with importance sampling matched to NHANES demographics.
  - Validation: 1,200 participants against trained-staff tape, per NHANES protocol.
  - Waist-to-hip ratio MAE: 0.012 (men) and 0.017 (women), with MAPE about 1.35%. This is less than half the self-measurement error (MAE 0.026 / 0.024).
  - Circumference MAE (mm):

    | Group | Views | Hip | Waist | Chest | Thigh | Calf | Bicep |
    |---|---|---|---|---|---|---|---|
    | Men | 3 | 14.4 | 16.4 | 15.9 | 11.7 | 9.7 | 8.0 |
    | Men | front + side | 16.0 | 17.5 | 17.8 | – | – | – |
    | Women | 3 | 14.4 | 21.7 | 20.1 | 11.1 | 7.1 | 8.2 |
    | Women | front + side | 21.9 | 24.0 | 22.3 | – | – | – |

  - Sex-specific models beat sex-neutral ones.
  - Limitation: the synthetic generator models only minimally clothed bodies, so loose clothing causes a domain gap.
- Smith et al. ("Towards accurate 3D human body reconstruction from silhouettes", cited in both papers above):
  - On the simulated benchmark, overall MAE was 2.72 mm, vs 3.78 for Dibra et al. and 1.97 for BMnet. This is synthetic data and much lower than real-world error [Source](https://arxiv.org/abs/2210.05667).
  - On MeasureNet's real men: hip 24, waist 26, chest 26 mm [Source](https://www.microsoft.com/en-us/research/uploads/prod/2023/10/Nature_WHR_Antonio.pdf).
- A 115-participant study (British Journal of Nutrition, 2023) found waist and hip circumference from two smartphone ML apps equivalent to tape, with differences of about 0.5-1.9 cm [Source](https://www.cambridge.org/core/services/aop-cambridge-core/content/view/49AFA085C23914A64D2B89CBBD8C8BD8/S0007114523000090a.pdf/evaluation-of-automated-anthropometrics-produced-by-smartphone-based-machine-learning-a-comparison-with-traditional-anthropometric-assessments.pdf). Only seen via a search snippet.
- Reference noise: intra-observer tape measurement error ranges from 2 to 20 mm [Source](https://pmc.ncbi.nlm.nih.gov/articles/PMC11480043/). Only seen via a search snippet.
- Rotation-video smartphone 3D scanning (not two stills) reported TEM of about 0.5 cm (0.9%) on circumferences (Frontiers in Medicine 2024) [Source](https://frontiersin.org/journals/medicine/articles/10.3389/fmed.2024.1485450/pdf). Only seen via a search snippet.

### Inferences
- For a prototype, the most defensible path is a direct regressor:
  - Inputs: front + side part-segmentation, height, and weight if obtainable.
  - Training: synthetic SMPL-X renders (unlimited labelled data, MeasureNet-style), with BodyM silhouettes for real-data fine-tuning and evaluation. BodyM is publicly available for research.
  - Calibration: a small in-house tape-measured set to correct definition offsets.
- Realistic error targets with 2 photos and height: about 1-2 cm on girths and under 1 cm on shoulder breadth, arm length and wrist. Chest and waist are the worst measurements.
- BodyM and MeasureNet were both captured in tight or minimal clothing and A-pose, so these numbers are upper bounds for casual-clothing capture.
- Neck and inseam are not among the 14 BodyM outputs (the closest are shoulder-to-crotch and leg length). Neck appears only in the BodyFit table, whose values were not extracted.

### Gaps
- No peer-reviewed accuracy numbers from Bodygram, 3DLOOK, MTailor or Esenca were found in this pass.
- Per-measurement neck error from images was not extracted.
- BodyM Test-B numbers are in the supplementary material, which was not read.

## 4. Scale calibration, perspective, clothing, pose and camera height

### Takeaway
Monocular images have no absolute scale. Entering height is the most common and lowest-effort fix, and it strongly reduces error (BodyM: chest MAE 28.7 -> 19.4 mm). Reference objects and checkerboards help but add user effort, and the paper on this trade-off finds stability improves with calibration effort. Tight clothing, a clear A-pose, and camera distance of roughly 0.5-3 m are recurring prerequisites.

### Cited Findings
- Height as scale: adding height to front + side silhouettes cut BodyM error from 28.7/28.3/27.3 to 19.4/16.0/18.7 mm (chest/hip/waist). Weight cut it further [Source](https://arxiv.org/abs/2210.05667).
- MeasureNet takes height, weight and sex as inputs, and renders its synthetic training data over varied camera height, depth and focal length to be robust to capture geometry [Source](https://www.microsoft.com/en-us/research/uploads/prod/2023/10/Nature_WHR_Antonio.pdf).
- Calibration options compared in the Symmetry 2023 paper [Source](https://www.mdpi.com/2073-8994/16/1/49/htm):
  - Checkerboard is the most reliable.
  - User height is error-prone; up to 70% of users may not know it precisely.
  - Credit-card-sized objects are another option.
  - Errors grew when the camera was under 0.5 m or over 3 m from the subject.
- Smartphone methods that use height avoid requiring a reference object. Credit-card or phone references were found inconvenient because the object must be at hand [Source](https://www.proquest.com/docview/2539622730). Only seen via a search snippet.
- Smartphone photogrammetry 3D scanning showed systematic circumference underestimation, partly attributed to residual scaling error. The authors recommend an external physical scale reference (arXiv 2608.12827, 2026) [Source](https://arxiv.org/pdf/2608.12827). Only seen via a search snippet.
- Weak-calibration study (arXiv 2601.01639, Jan 2026): more user calibration effort gives more stable circumference estimates [Source](https://arxiv.org/abs/2601.01639).
- Perspective: CameraHMR shows that estimating the camera field of view, instead of assuming a fixed or weak-perspective camera, improves body fit [Source](https://arxiv.org/pdf/2411.08128). Smith et al. and BodyM both note body measurement is ambiguous for subjects at variable distance without metadata [Source](https://arxiv.org/abs/2210.05667).
- Clothing:
  - SHAPY is worse than silhouette methods on tight-clothing SSP-3D but more robust to varied clothing in the wild [Source](https://ar5iv.arxiv.org/html/2206.07036).
  - MeasureNet names loose clothing as its main domain gap [Source](https://www.microsoft.com/en-us/research/uploads/prod/2023/10/Nature_WHR_Antonio.pdf).
  - The Symmetry paper requires fitted clothing and saw errors rise with creases [Source](https://www.mdpi.com/2073-8994/16/1/49/htm).
- Pose:
  - BodyM and SHAPY measure in a canonical A-pose or T-pose [Source](https://arxiv.org/abs/2210.05667); [Source](https://ar5iv.arxiv.org/html/2206.07036).
  - A weak A-pose with arms near the torso breaks side-width extraction [Source](https://www.mdpi.com/2073-8994/16/1/49/htm).

### Inferences
- Perspective geometry:
  - With a pinhole camera, near body parts appear larger. The front-to-back depth of the torso (about 25-30 cm) at a 2 m distance introduces roughly ±7% scale variation between the front surface and the body centre. Feet and head also scale differently from the torso if the camera is tilted.
  - Recommended capture: camera at about waist or chest height, phone vertical (check with the IMU), about 2-3 m away, full body in frame, and focal length or field of view from EXIF.
  - These figures are derived from geometry, not sourced.
- Phone LiDAR and depth (iPhone Pro, ARKit) give metric scale directly and remove the need for height. No paper retrieved quantifies its benefit for clothed-body measurements. Treat it as an optional enhancement.
- ArUco/checkerboard or A4 paper placed at the person's depth gives scale. Placed elsewhere, it is subject to the same perspective error. Height entry is simpler and is what both large-scale systems (BodyM, MeasureNet) use.
- A-pose (arms about 30-45° from the torso) is the practical standard: it frees the torso silhouette for chest and waist widths and keeps the arms measurable. T-pose distorts shoulder and chest.

### Gaps
- No controlled study was found that quantifies error vs camera height, tilt or distance for photo-based measurement.
- No study was found that directly compares A4, credit-card, ArUco and height-entry calibration on the same subjects.
- No quantified LiDAR-vs-RGB comparison for tailoring measurements was found.
- No quantified effect of loose vs tight clothing in cm was found; papers state it only qualitatively.
