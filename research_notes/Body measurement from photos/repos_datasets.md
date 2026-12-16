# Open-source repos and datasets for body measurements from photos

(Researched 2026-12-15. Star counts are from GitHub page snapshots fetched on that date. Where a last-commit date is missing, the GitHub page did not show it.)

## Q1: Which GitHub repos already output body measurements (cm) from 1-2 photos?

### Takeaway
No single permissively licensed repo goes all the way from a phone photo to accurate tailoring measurements. The usable building blocks are:
- **Image to mesh:** SHAPY (non-commercial) or SAM 3D Body (SAM License, appears to allow commercial use).
- **Mesh to cm:** SMPL-Anthropometry (MIT code, but it needs SMPL or SMPL-X model files, which are non-commercial).
- **Quick 2D baseline:** MediaPipe-based APIs such as javtahir/live-measurements-api (MIT, roughly ±2–3 cm self-reported).

### Cited Findings

**Ranked list**

1. **SHAPY, muelea/shapy** (https://github.com/muelea/shapy)
   - Inputs and outputs: takes one image plus OpenPose keypoints. Outputs SMPL-X shape, or metric height, weight, and chest, waist and hip circumference.
   - Extra tools: Virtual Measurements (SMPL betas to anthropometrics), and S2A/A2S, which map between attribute ratings and shape.
   - Popularity: 392 stars, 62 forks, 25 commits.
   - License: "non-commercial scientific research purposes". Commercial licensing goes through ps-licensing@tue.mpg.de.
   - Source: [GitHub](https://github.com/muelea/shapy)
2. **SMPL-Anthropometry, DavidBoja/SMPL-Anthropometry** (https://github.com/DavidBoja/SMPL-Anthropometry)
   - License: MIT for the code.
   - Popularity: 326 stars, 38 forks, 58 commits, 1 open issue, Docker setup, no releases.
   - Inputs: SMPL or SMPL-X betas plus gender, or vertices. The user must supply the SMPL/SMPL-X .pkl files.
   - Outputs, in cm: head, neck, chest, waist, hip, wrist, bicep, forearm, arm length, inside leg, thigh, calf, ankle, shoulder breadth and height. It also gives height-normalised measurements and an MAE evaluation helper.
   - Limitation: it assumes a neutral T-pose. The README points to a separate repo for posed bodies.
   - The TODO list says STAR and SUPR are not yet implemented.
   - Source: [GitHub](https://github.com/DavidBoja/SMPL-Anthropometry)
3. **SAM 3D Body, facebookresearch/sam-3d-body** (https://github.com/facebookresearch/sam-3d-body)
   - Popularity: 3.8k stars.
   - Inputs: a single image, with optional keypoint or mask prompts.
   - Outputs: a full-body 3D mesh in Meta's MHR body model. It does not output cm measurements directly, and SMPL output is not mentioned.
   - License: "SAM License". It grants a "non-exclusive, worldwide, non-transferable and royalty-free limited license" to use, reproduce, distribute and modify. The restrictions are trade controls (military), legal compliance, no reverse engineering, passing on the agreement, acknowledgement in publications, and a patent-litigation termination clause. There is no explicit non-commercial clause.
   - Sources: [GitHub](https://github.com/facebookresearch/sam-3d-body), [LICENSE](https://github.com/facebookresearch/sam-3d-body/blob/main/LICENSE)
4. **live-measurements-api, javtahir/live-measurements-api** (https://github.com/javtahir/live-measurements-api)
   - License: MIT. The README explicitly allows personal or commercial use with credit.
   - Popularity: 49 stars, 39 forks, 4 commits.
   - Interface: a Flask POST endpoint taking a required front image, an optional side image and `user_height_cm`.
   - Outputs, in cm: shoulder width, chest width and circumference, waist width, waist, hip width, and hip circumference (side image required).
   - Approach: MediaPipe Pose, an A4 sheet as the scale reference, MiDaS depth, and contour widths with an ellipse model for circumferences.
   - Accuracy: about ±2–3 cm, self-reported.
   - Source: [GitHub](https://github.com/javtahir/live-measurements-api)
5. **karanrampal/measurements**
   - A FastAPI project aiming to get height, chest, arm length and leg length from one RGB image. I did not open the repo, so license and maturity are unknown.
   - Source: [search result](https://github.com/karanrampal/measurements)
6. **a2b_human_mesh, kaulquappe23/a2b_human_mesh**
   - Converts anthropometric measurements into SMPL-X shape, the reverse direction. Useful for a "measurements to avatar" step.
   - Source: [search summary of the paper](https://ar5iv.labs.arxiv.org/html/2210.05667) (I did not verify the repo directly)
7. **ClothHMR, starVisionTeam/ClothHMR**
   - Mesh recovery for people in loose clothing, which matters because shalwar kameez is loose. License not checked.
   - Source: [search result](https://arxiv.org/pdf/2101.02515)

Other context:
- MediaPipe pipelines need a scale reference such as user height, an A4 sheet or a known distance. Accuracy depends on pose and photo quality. [Roboflow blog](https://roboflow.com/blog/body-measurement); [arXiv 2601.01639](https://arxiv.org/html/2601.01639v1)
- BodyM baselines: the BodyM project page mentions no baseline code. [BodyM page](https://adversarialbodysim.github.io/)

### Inferences
- **Fastest commercial-safe prototype:** fork live-measurements-api (MIT) as a 2D baseline, then upgrade to SAM 3D Body (SAM License) plus Anny or MHR (Apache-2.0) as the body model.
- **Missing piece for the upgrade path:** a permissive "mesh to tape measurement" module. SMPL-Anthropometry's plane-cut and landmark logic is MIT code, but its landmark indices are tied to SMPL topology. It would need re-indexing for MHR or Anny vertices, which is likely a small effort.
- **SHAPY:** best academic accuracy reference, and fine for internal R&D benchmarking. It cannot ship commercially without an MPI licence.

### Gaps
- Last-commit dates were not visible on the fetched GitHub pages.
- karanrampal/measurements, ClothHMR and a2b_human_mesh licenses were not verified.
- I found no independently validated accuracy numbers for the MediaPipe repos.
- I did not confirm whether a measurement tool built on SAM 3D Body or MHR exists.

## Q2: Body-model license issues and commercial options

### Takeaway
SMPL, SMPL-X, STAR and SUPR are all non-commercial by default, and commercial use needs a paid licence via Meshcapade or MPI. The truly open alternatives are NAVER's Anny and Meta's MHR (both Apache-2.0), the successor to ATLAS.

### Cited Findings
- **SMPL-X:**
  - Licensed only for "non-commercial scientific research, non-commercial education, or non-commercial artistic projects". "Any other use, in particular any use for commercial ... purposes is prohibited."
  - For commercial use, email smpl@max-planck-innovation.de. It is "available for commercial licensing through Meshcapade.com."
  - Source: [SMPL-X model license](https://smpl-x.is.tue.mpg.de/modellicense.html)
- **SMPL:**
  - Owned by Max-Planck-Gesellschaft (MPG). "Meshcapade has an exclusive license to use and sub-license the use of the SMPL Model to its customers."
  - No public pricing. Contact sales@meshcapade.com.
  - Source: [Meshcapade SMPL page](https://meshcapade.com/smpl)
- **STAR:** same non-commercial wording. "Available for commercial licensing through Meshcapade.com". [STAR license](https://star.is.tue.mpg.de/license.html)
- **SUPR:** "Software Copyright License for non-commercial scientific research purposes". Commercial use via ps-licensing@tue.mpg.de. [SUPR GitHub](https://github.com/ahmedosman/SUPR)
- **Anny (NAVER LABS Europe, 2025):**
  - Code is Apache-2.0. Bundled MakeHuman assets are CC0 1.0.
  - The optional "smplx" topology is non-commercial and downloaded separately.
  - Popularity and activity: 684 stars. v0.6.2 was released 2026-10-26 with SMPL-H support.
  - Covers bodies from infants to elders. Its shape space is "phenotype" parameters in [0,1] plus local changes.
  - Sources: [GitHub naver/anny](https://github.com/naver/anny); [NAVER blog](https://europe.naverlabs.com/blog/anny-a-free-to-use-3d-human-parametric-model-for-all-ages/); [arXiv 2511.03589](https://arxiv.org/abs/2511.03589v2)
- **ATLAS (Meta and CMU, ICCV 2025):**
  - Decouples skeleton and shape. Learned from 600k scans captured with 240 cameras. 77-joint skeleton.
  - Its license was not found. Its successor is MHR.
  - Source: [ICCV paper](https://openaccess.thecvf.com/content/ICCV2025/html/Park_ATLAS_Decoupling_Skeletal_and_Shape_Parameters_for_Expressive_Parametric_Human_ICCV_2025_paper.html)
- **MHR (Momentum Human Rig, Meta):**
  - Apache-2.0. 940 stars.
  - 45 identity shape parameters, 204 pose parameters, 72 expression parameters, 7 levels of detail, neural pose correctives.
  - It is the body model used by SAM 3D Body.
  - Sources: [GitHub MHR](https://github.com/facebookresearch/MHR); [MHR paper](https://arxiv.org/html/2511.15586v1)

### Inferences
- **Anny + MHR:** the only fully commercial-friendly parametric body stack found. SAM 3D Body + MHR forms an end-to-end commercial-friendly image-to-mesh path, subject to the SAM License terms. Have a lawyer review the SAM License.
- **Using Anny:** avoid the optional smplx topology.
- **Hidden licence dependency:** any pipeline that loads SMPL .pkl files carries an MPI/Meshcapade licence dependency, even if the surrounding code is MIT. This includes SMPL-Anthropometry, SHAPY and most HMR/SMPLify forks.

### Gaps
- Meshcapade commercial pricing is not public.
- I could not find ATLAS's standalone license.
- Neither Anny nor MHR ships with a built-in tape-measure module, as far as the fetched pages show.

## Q3: Datasets with ground-truth body measurements

### Takeaway
BodyM is the best fit for phone-photo measurement, but it is CC BY-NC 4.0 and silhouettes only. NOMO-3d provides tailor tape-measure ground truth and is research-only. ANSUR II gives 93 tape measures in CSV form with no images. CAESAR scans cost about €1,095 via WEAR.

### Cited Findings

| Dataset | Size | Ground truth | Images | License / access | Link |
|---|---|---|---|---|---|
| **BodyM (Amazon)** | >8,000 silhouettes, >2,500 subjects | Height, weight, plus 14 measurements computed from 3D scans | Front and side silhouettes, A-pose, tight clothing. Test-B taken in less controlled conditions | CC BY-NC 4.0, hosted on AWS Open Data Registry | [project](https://adversarialbodysim.github.io/) |
| **NOMO-3d-400-scans** | 194 male and 181 female scans | Tailor tape measures. The paper pipeline reports 2.5–16 mm MAE | 3D scans | CC BY 4.0 label, but "scientific purpose" only. Companies must contact NOMO | [Zenodo](https://zenodo.org/records/3735905) |
| **BODY-fit / BODY-rgb (NOMO-3d-4K)** | 1,474 male and 2,675 female scans (as fits). RGB set: 86 male and 108 female | SMPL/CAESAR template fits, plus manual tape measures for the RGB subjects | Rendered images, plus real RGB for 194 subjects | Raw scans withheld for privacy, contact the authors. Sizey Ltd is listed for commercial use | [Zenodo](https://zenodo.org/records/5172126); [portal](https://researchportal.tuni.fi/fi/datasets/body-fit-and-body-rgb-nomo-3d-4k-scans/) |
| **SSP-3D** | 311 images of sportspeople | Pseudo-GT SMPL shape from multi-frame fitting, plus silhouettes. No tape measures | In-the-wild (Sports-1M), tight clothing | MIT (repo). Needs SMPL model files separately | [GitHub](https://github.com/akashsengupta1997/SSP-3D) |
| **HBW (SHAPY)** | Size not stated in DATA.md | Not stated in DATA.md. Per the SHAPY paper, 3D scans of subjects (not verified here) | In-the-wild photos | Download from shapy.is.tue.mpg.de. Test GT is private. License not stated in DATA.md | [DATA.md](https://github.com/muelea/shapy/blob/master/documentation/DATA.md) |
| **Model Agency (SHAPY)** | Not stated in DATA.md | Agency-listed height and chest/waist/hip, plus attribute ratings | Model photos from agency websites | Download from the SHAPY site. License not stated | [DATA.md](https://github.com/muelea/shapy/blob/master/documentation/DATA.md); [repo](https://github.com/muelea/shapy) |
| **CAESAR** | (count not verified) US and European adults | 3D scans plus traditional anthropometry | 3D scans | SAE owns the name. WEAR sells the US scans for €1,095 (€595 for members) on USB | [WEAR](https://bodysizeshape.com/page-1855750); [NIST](https://www.nist.gov/node/760531) |
| **ANSUR II** | 4,082 men and 1,986 women (US Army, 2012) | 93 tape and caliper measures | None publicly (3D data withheld) | Public CSVs on Penn State OpenLab. No explicit license found | [OpenLab](https://www.openlab.psu.edu/ansur2/); [Army](https://www.army.mil/article/188601/for_good_measure_natick_releases_raw_data_from_army_wide_anthropometric_survey); [Health.mil](https://ph.health.mil/topics/workplacehealth/ergo/Pages/Anthropometric-Database.aspx) |

- ANSUR II caveat: the male and female files should be analysed separately. Combining them gives a sample that is not representative of any real population. [Health.mil](https://ph.health.mil/topics/workplacehealth/ergo/Pages/Anthropometric-Database.aspx)

### Inferences
- **BodyM:** the closest match to the target task (front plus side photos to 14 measurements). CC BY-NC means it is usable for R&D and benchmarking, but a model trained on it for a commercial product is legally grey and needs legal review.
- **ANSUR II:** usable (license permitting) as a statistical prior, for example a regressor from height, weight and a few measures to the rest. It is US-military, so the population differs from Pakistani customers.
- **Validation set for tailoring:** NOMO's tailor-measured ground truth matches what tailoring needs (tape measures, not scan-derived values). For local accuracy, the team should still collect its own small tape-measured validation set.

### Gaps
- HBW and Model Agency sizes and licenses are not shown in DATA.md. Check shapy.is.tue.mpg.de after registering.
- CAESAR subject counts and the official SAE licence terms were not verified.
- "BUG" dataset not researched.
- The ANSUR II terms of use were not found.

## Q4: South Asian / Pakistani body datasets or sizing data

### Takeaway
I found no public Pakistani or South Asian image-plus-measurement dataset suitable for training. The only leads are a paediatric health anthropometry dataset and two small academic sizing theses (raw data probably available on request only).

### Cited Findings
- **Paediatric health dataset:** a *Data in Brief* (2020/21) dataset of 10,782 Pakistani children and adolescents aged 2–19 from four cities. It covers height, weight, waist, hip and other circumferences, and is aimed at nutrition and obesity research. [PMC7749368](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7749368/); [DOAJ](https://doaj.org/article/f58d9abc351640c29aba81bc93571d50)
- **Menswear sizing thesis:** "Standardization of body sizes for menswear in Pakistan" (UMT, 2016). Measured 150 men and produced a size chart. It notes that local manufacturers base sizes on perception, surveys, feedback or pattern grading. [UMT eScholar](https://escholar.umt.edu.pk/items/20e7646e-4216-4c62-b20d-52eb52a3a215)
- **Womenswear sizing study:** a Pakistani women's sizing study describes itself as the first of its kind. It found that women's body measurements "varied a lot" from those used by brands. [Deposito Legale](https://tesidottorato.depositolegale.it/handle/20.500.14242/116685)

### Inferences
- The team will need to collect its own Pakistani tape-measured data for both validation and calibration. Use shalwar kameez-specific measures such as kameez length, shoulder, chest, waist, hip, sleeve, armhole, shalwar length and paicha (hem). Even 100–300 subjects would beat any available public proxy.
- **Prioritised shortlist for building a prototype without training from scratch:**
  1. live-measurements-api (MIT) as the 2D baseline.
  2. SAM 3D Body + MHR/Anny for the 3D path.
  3. SMPL-Anthropometry logic, re-targeted, for measurement extraction.
  4. BodyM and NOMO for offline benchmarking (non-commercial).
  5. Own local data collection.

### Gaps
- Other South Asian datasets were not searched in depth, for example Indian national sizing surveys such as "INDIAsize" (NIFT). These are worth a follow-up search.
- Raw data availability for the Pakistani theses is unconfirmed.
