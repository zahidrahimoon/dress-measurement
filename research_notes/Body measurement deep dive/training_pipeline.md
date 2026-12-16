# Training pipeline: direct body-measurement regressor (front+side images + height -> cm), synthetic data, local calibration

Research date: 2026-12-15. Licence facts were checked against licence files and pages where noted. Anything not checked is listed under Gaps.

## 1. How MeasureNet and BMnet generated data and trained

### Takeaway
Both systems regress measurements directly (no mesh reconstruction at inference), take height (plus weight, plus sex for MeasureNet) as input, and use SMPL-based synthetic bodies. MeasureNet trained on about 1M synthetic bodies sampled to match a real-scan population. The inputs were rendered with real-person textures and then passed through a 23-class body-part segmenter, so the model sees segmentations, not RGB. BMnet used binary silhouettes and a MNASNet backbone. It was pre-trained on 2,018 real BodyM subjects, fine-tuned on adversarially sampled synthetic SMPL bodies, then fine-tuned again on real data. Note on attribution: MeasureNet (Choudhary et al., npj Digit Med 2023, 6:168) is an **Amazon (Halo)** paper; the PDF is only hosted on microsoft.com (co-author Criminisi). It is not a Microsoft paper.

### Cited Findings
**MeasureNet (Choudhary, Iyer, Smith, Li, Sippel, Criminisi, Heymsfield; npj Digital Medicine 2023, doi:10.1038/s41746-023-00909-5)**
- The data was "collected by Amazon vendors in commercial settings". Data is available on request "and approval of Amazon Ltd". — [PDF (microsoft.com mirror)](https://microsoft.com/en-us/research/uploads/prod/2023/10/Nature_WHR_Antonio.pdf); [DOI](https://dx.doi.org/10.1038/s41746-023-00909-5)
- Synthetic body sampling: (1) SMPL was fitted to **3,500 laser 3D scans** as a bootstrap set and proxy for North American shape distribution. (2) A sex-specific **GMM with 4 clusters** (chosen by BIC) was fitted to sex, weight, height, hip, waist, chest, thigh and bicep. (3) **Importance sampling** across clusters generated "approximately one million 3D body shapes with ground truth measurements". The distribution was checked against NHANES. — [PDF](https://microsoft.com/en-us/research/uploads/prod/2023/10/Nature_WHR_Antonio.pdf)
- Camera: orientations sampled in **-15 to +15 degrees about each axis**. Renders were kept valid only if the body was visible from the top of the head to the knees. — same
- Appearance: textures were transferred from real people, using a library of **~40,000 texture images** extracted from trial users (different from test users). Bodies were rendered on random indoor backgrounds, then segmented by the same segmentation network used at test time. Because of this, no synthetic segmentation-noise augmentation was needed. — same
- Input representation: the network takes **23-class semantic segmentation** maps, not RGB. The authors report (Supp. Note 8) that training on textured colour images "generalizes poorly when tested on real examples compared to segmented images". A binary silhouette input was worse than the part segmentation: for men, hip MAE was 31.80 mm with 1 view + Sil + SMPL vs 25.36 mm with 1 view + SMPL. — same
- Architecture: a modified **ResNet-18 + squeeze-excitation** per view (front, side, back), features concatenated, then **ResNet-4 + self-attention + FC**. **Swish** replaced ReLU; this cut dead connections from ~50% to 0% and improved accuracy. Height, weight and sex go into the FC stage. Models are **sex-specific**. — same
- Outputs and loss: multi-task. The model predicts **112 dense circumference rings**, WHR (by regression, classification and ratio, then ensembled), SMPL shape and pose, camera, 3D joints and mesh volume. The auxiliary outputs serve only as regularisers. Loss weighting is **uncertainty-based (Kendall et al.)**: L = (1/w_i)·L_i + log(1+w_i). The dense rings let them choose, for each tape measurement, the ring that best aligns with staff tape. — same
- Results: direct prediction beat predict-SMPL-then-measure. For men with 3 views, direct MAE was **hip 14.38, waist 16.38, chest 15.90, thigh 11.69, calf 9.67, bicep 7.95 mm** (n=215 men, Human Solutions 3D scan GT). For women with 3 views, direct MAE was **hip 14.43, waist 21.67, chest 20.07 mm** (n=326). For men with 2 views (front+side), direct MAE was hip 15.97, waist 17.47, chest 17.83 mm. WHR MAE vs staff tape was **0.0122 (men, n=270), 0.0169 (women, n=280)**, against 0.0259 and 0.0239 for self-measurement. — same
- Synthetic-test MAE was lower than real (waist 7.22 mm vs 16–17 mm on real scans for men), which the authors attribute to the remaining synthetic-to-real gap. Stated limitations: the synthetic generator only models minimally clothed bodies, and the shape prior is biased toward North America (the 3,500 scans). The authors recommend adding scans from outside the US. — same
- Staff tape noise SD (mm), men/women: hip 14.48/11.84, waist 12.94/15.02, chest 14.90/13.93. Self-measurement noise was much larger (waist 23.69/34.77). Each person was measured twice by **two different trained staff**, following NHANES guidelines. — same

**BMnet / BodyM (Ruiz et al., "Human Body Measurement Estimation with Adversarial Augmentation", 3DV 2022 / arXiv 2210.05667, Amazon)**
- Inputs: front and lateral **binary silhouettes**, each 640×480, concatenated spatially to 640×960. Height and weight are added as constant-valued image channels, giving a 3×640×960 input. The backbone is **MNASNet (depth multiplier 1)**, followed by an MLP with 128 hidden units and **14 outputs**. — [arXiv PDF](https://arxiv.org/pdf/2210.05667)
- Ablation on BodyM Test-A (mm): multi-view+height+weight gives overall TP50 7.34, chest 15.92, hip 9.74, waist 15.44. Single view without metadata gives waist 31.93. Height and weight together roughly halve error. — same
- Synthetic data: gender-neutral **SMPL with 10 β**, poses sampled from real BodyM poses, and a differentiable soft rasteriser (SoftRas) for silhouettes. A 3-layer MLP trained on CAESAR predicts height and weight from β. The **Adversarial Body Simulator** runs gradient ascent on β (η=0.1, k=10 iterations), starting from β fitted to real training bodies and clamped to [-3,3]. Hard bodies are concentrated at high BMI. — same
- Training schedule: **pre-train on real BodyM, then fine-tune 10 epochs on synthetic adversarial samples (~10× the real data volume, never repeated), then fine-tune on real BodyM again** "to bridge the synthetic-to-real domain gap". L1 loss, Adam, lr 1e-3, batch 22, 150k iterations, lr dropped at 75% and 88%. — same
- Gain from adversarial augmentation is modest: up to ~10% lower error than no augmentation or random sampling. With full training data, multi-view waist MAE went from 13.40 to 13.00 mm. With reduced training data, waist went from 21.75 to 21.10 mm. — same
- Ground truth: **2,505 subjects** (train 2,018 / Test-A 87 / Test-B 400) and 8,978 silhouettes. Measurements come from **Treedy photogrammetric 3D scans registered to SMPL**, not from tape. The 14 measurements are vertex-path lengths on the mesh. Silhouettes were produced by semantic segmentation of RGB, so they contain real segmentation noise. Ethnicity: White 40%, Asian 30%, Black 14%. RGB is not released. — same; [AWS Open Data registry](https://registry.opendata.aws/bodym/)
- BodyM licence is **inconsistent**: the AWS registry text says CC BY-NC 4.0 but links to CC BY 4.0 legal code. The AWS Marketplace listing and mirrors say CC BY-NC 4.0. — [AWS registry](https://registry.opendata.aws/bodym/); [AWS Marketplace](https://aws.amazon.com/marketplace/pp/prodview-w3762gcflmhzk)

### Inferences
- A practical recipe can copy MeasureNet's sampling idea: fit a GMM to a real anthropometric table and importance-sample bodies. Its input choice also carries over: use body-part segmentation rather than RGB, and run the same segmenter on synthetic and real images. This is the main domain-gap control.
- BMnet shows that real-only training with silhouettes plus height and weight already gives about 1–1.5 cm waist and chest MAE on a matched population. Synthetic data mainly helps the tails (high BMI) and adds robustness.
- Front+side only (2 views) costs about 1–2 mm MAE relative to 3 views in MeasureNet.

### Gaps
- MeasureNet's renderer, exact pose sampling, epochs and optimiser are in the supplementary notes, which I could not access. The renderer is not named in the main text.
- I could not confirm whether BMnet used clothing in synthetic renders. Silhouettes came from a noise-free renderer and no clothing was mentioned.

## 2. Synthetic human data tools: which allow commercial use

### Takeaway
For a commercial product, the clean stack is **Anny (Apache-2.0 code + CC0 MakeHuman assets, native topology only)**, **MPFB2/MakeHuman assets (CC0; the Blender add-on code is GPL-3.0)**, or **Meta MHR (Apache-2.0)**, rendered yourself in Blender. BEDLAM, AGORA, SURREAL and Microsoft SynthMoCap/SynthBody are all **non-commercial**, and so are SMPL/SMPL-X themselves (commercial licence via MPI). Their licences also explicitly forbid training commercial models on the data.

### Cited Findings
- **BEDLAM**: non-commercial scientific research, education or art only. It prohibits "use in a commercial service" and using the data "to train models for commercial ... purposes". Commercial enquiries go to smpl@max-planck-innovation.de. — [BEDLAM licence](https://bedlam.is.tue.mpg.de/license.html)
- **AGORA**: non-commercial only. It prohibits training models for commercial purposes and redistribution. No commercial contact is listed on the page. — [AGORA licence](https://agora.is.tue.mpg.de/license.html)
- **SURREAL** (INRIA/MPI): "for the sole purpose of performing non-commercial scientific research". — [SURREAL LICENSE.md](https://github.com/gulvarol/surreal/blob/master/LICENSE.md)
- **Microsoft SynthMoCap** (SynthBody/SynthFace/SynthHand, the "Look Ma, no markers" data, SMPL-H based): Research Use of Data Agreement v1.0. It allows "non-commercial research" only, and the data and results may not be used "in any commercial offering ... or to improve any product or service". — [SynthMoCap LICENSE](https://github.com/microsoft/SynthMoCap/blob/main/LICENSE); [repo](https://github.com/microsoft/SynthMoCap)
- **Anny (NAVER LABS Europe)**: code is Apache-2.0 (© 2025 NAVER Corp.). MakeHuman-derived assets (`data/mpfb2`) and face units are CC0 1.0. The SOMA topology is Apache-2.0 (from NVlabs SOMA-X). The **`smplx` topology is non-commercial only**, and "the free install may download non-commercial only assets when needed". Anny is a differentiable PyTorch model covering "infants to elders" with phenotype parameters in [0,1] and a 104-bone rig. The README says its triangulated topology works directly with "downstream tools such as anthropometry". — [naver/anny README](https://github.com/naver/anny)
- Anny paper: model and code are released under Apache 2.0, and the model is calibrated to WHO population statistics. **Anny-One** is ~800k synthetic photorealistic images, and HMR models trained on it perform competitively. — [arXiv 2511.03589](https://arxiv.org/abs/2511.03589)
- **MPFB2 (MakeHuman for Blender)**: `LICENSE.ASSETS.md` is **CC0 1.0** and `LICENSE.CODE.md` is **GPL-3.0**. — [mpfb2 repo](https://github.com/makehumancommunity/mpfb2) (licence files fetched raw)
- **Meta MHR (Momentum Human Rig)**: LICENSE is **Apache 2.0**. It has 45 identity params (20 body, 20 head, 5 hands), 204 pose params, 72 expression blendshapes, 7 LODs and neural pose correctives. There are no built-in measurement tools; tools are provided for SMPL/SMPL-X conversion and glTF export. — [facebookresearch/MHR](https://github.com/facebookresearch/MHR)

### Inferences
- Anny and MHR are the strongest options. Anny has the advantage of WHO-calibrated phenotype controls (age, sex, weight, height, proportions), which suits population-targeted sampling such as South Asian adults. Avoid its `smplx` topology and any non-commercial downloads in a product build.
- GPL-3.0 on MPFB2 code matters only if you distribute that code. Generated meshes from CC0 assets are not encumbered. Rendering with Blender (GPL) does not encumber the rendered images.
- Any SMPL-based tool (SMPL-Anthropometry with SMPL, BEDLAM-style pipelines) needs a commercial SMPL licence from Max Planck Innovation / Meshcapade for product use. I did not verify that from the SMPL page; it is inferred from the BEDLAM, AGORA and SURREAL terms.

### Gaps
- I did not find the Anny-One dataset licence (the NAVER blog URL returned 404). Assume restricted until it is checked: it uses AMASS poses, and AMASS is non-commercial.
- MHR asset downloads (`mhr-download-assets`) have no separately stated licence in the README. The repo LICENSE is Apache-2.0, but whether the assets carry other terms is unconfirmed.
- I did not re-verify the SMPL/SMPL-X licence pages in this pass.

## 3. Generating ground-truth measurements from synthetic meshes

### Takeaway
There are two standard approaches. **Circumferences** come from plane-slicing the mesh at a landmark, choosing the slice that belongs to the right body part, and taking its perimeter (convex-hull perimeter mimics a taut tape). **Lengths** come from landmark-to-landmark distances or vertex-path (geodesic-like) sums. MeasureNet's useful addition is to compute many candidate rings (112) and pick the one that best matches real tape practice.

### Cited Findings
- **SMPL-Anthropometry (MIT licence)**: lengths are "distances between landmark points defined on the body model". Circumferences are plane cuts through a landmark, with the plane normal defined by two joints. Slices are filtered to the right body part via `smpl_body_parts_2_faces.json`. Measurements cover head, neck, chest, waist, hip, wrist, bicep, forearm and calf circumference, shoulder-to-crotch, arm length, inside leg, shoulder breadth and height. It is intended for the neutral T-pose and needs SMPL/SMPL-X model files. — [DavidBoja/SMPL-Anthropometry](https://github.com/DavidBoja/SMPL-Anthropometry)
- BMnet computed its 14 measurements as lengths of curves along pre-specified vertex paths, summing vertex-to-vertex distances. The function is differentiable, and the same function annotated BodyM. — [arXiv 2210.05667](https://arxiv.org/pdf/2210.05667)
- MeasureNet predicts 112 dense circumference rings and chooses, per measurement, the ring that minimises error against staff tape. The authors say this "reduce[s] the output domain gap" between synthetic GT and tape. — [MeasureNet PDF](https://microsoft.com/en-us/research/uploads/prod/2023/10/Nature_WHR_Antonio.pdf)

### Inferences
- For Anny or MHR meshes, port the SMPL-Anthropometry logic. Define landmark vertex indices and part-face maps once on the new topology; Anny also ships a `smpl` retopology option that could help transfer indices, though check its licence. Then: slice at the landmark plane, keep the connected contour belonging to the part, take the convex hull perimeter for torso girths, and use the raw perimeter for limbs.
- Generate rings at several offsets (for example, waist at the narrowest point, at the navel, and at the midpoint between rib and iliac crest). Then calibrate which definition matches your tape protocol using the real calibration set, as MeasureNet did.

### Gaps
- I did not retrieve ISO 8559-1 landmark definitions (paywalled). There is no verified open-source ISO 8559-1 implementation for non-SMPL meshes.

## 4. Synthetic-to-real domain gap: segmentation as input

### Takeaway
The best-evidenced gap reducer is to feed the regressor **segmentation maps produced by the same segmenter on both synthetic renders and real photos**, rather than RGB. Body-part segmentation also beat binary silhouettes in MeasureNet. Check licences: Sapiens is CC BY-NC 4.0 (not commercial). SAM2 is Apache-2.0 and SCHP is MIT (code).

### Cited Findings
- MeasureNet: using segmented images was better than textured colour images (Supp. Note 8). Running the real segmenter on realistic synthetic renders removed the need for synthetic segmentation-noise augmentation. Part segmentation beat silhouettes. — [MeasureNet PDF](https://microsoft.com/en-us/research/uploads/prod/2023/10/Nature_WHR_Antonio.pdf)
- BMnet: real silhouettes come from semantic segmentation and contain noise that the clean synthetic silhouettes lack. A final real fine-tune was used to close the gap. — [arXiv 2210.05667](https://arxiv.org/pdf/2210.05667)
- Licences: **Sapiens = CC BY-NC 4.0**, **SAM2 = Apache-2.0**, **SCHP (Self-Correction Human Parsing) code = MIT**. — [sapiens LICENSE](https://github.com/facebookresearch/sapiens/blob/main/LICENSE); [sam2 LICENSE](https://github.com/facebookresearch/sam2/blob/main/LICENSE); [SCHP LICENSE](https://github.com/GoGoDuck912/Self-Correction-Human-Parsing/blob/master/LICENSE)

### Inferences
- Commercial pipeline: use SAM2 for the person mask plus a commercially licensed part parser. SCHP's code is MIT, but its pretrained weights were trained on LIP/ATR/Pascal-Person-Part, whose terms are unverified. Alternatively, train your own part segmenter on synthetic renders, where part labels come free from the mesh.
- Clothing is the biggest remaining gap; MeasureNet only modelled minimal clothing. Users should be asked for tight clothing, as in BodyM, or clothing should be simulated in Blender.

### Gaps
- I did not verify SCHP pretrained-weight licences or the underlying LIP dataset terms. I found no head-to-head study comparing Sapiens, SAM2 and SCHP as regressor inputs.

## 5. Calibration sample size for a new population (e.g. Pakistani)

### Takeaway
I found no study that directly measures how many local subjects are needed to recalibrate a body-measurement regressor. Defensible numbers come from method-comparison statistics. About **100 subjects per sex** (Bland's rule of thumb) estimates bias and limits of agreement to about ±0.34 SD. Estimating a mean bias offset alone needs far fewer subjects (SE = SD/√n). A proper fine-tune benefits from hundreds: BMnet used 2,018 real subjects.

### Cited Findings
- Bland: the SE of a 95% limit of agreement is about √(3s²/n). **n=100 gives a 95% CI of about ±0.34s; n=200 gives about ±0.24s.** He recommends 100 as a good sample size. — [Bland, York](https://www-users.york.ac.uk/~mb55/meas/sizemeth)
- Lu et al. (2016) give a power-based sample size tied to predefined clinical agreement limits; the simple precision approach ignores Type II error. — [Lu et al., Int J Biostat 2016](https://doi.org/10.1515/ijb-2015-0039)
- MeasureNet's shape prior was biased to North America (3,500 US scans), and the authors call for scans from outside the US. Human Solutions validation data was ~90% Black and White participants. — [MeasureNet PDF](https://microsoft.com/en-us/research/uploads/prod/2023/10/Nature_WHR_Antonio.pdf)
- BMnet's final real-data fine-tune used 2,018 training subjects. — [arXiv 2210.05667](https://arxiv.org/pdf/2210.05667)
- ISO 20685-1:2018 (validating body dimensions from 3D scans) contains a section on sample size and subject selection and a method for estimating the number of subjects needed. The exact numbers were not visible. — [ISO 20685-1 preview (ANSI)](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+20685-1-2018.pdf)

### Inferences
These inferences come from the statistics above and are not separately sourced.
- **Bias-only correction** (constant offset per measurement and sex): with residual SD s ≈ 15–20 mm, as in MeasureNet's real-data errors, n=30 per sex gives SE ≈ 3–4 mm on the offset. This is good enough to remove systematic bias of 1–2 cm.
- **Linear correction** (slope plus intercept, y = a + b·ŷ): this needs coverage across the BMI and height range. Aim for 50–100 per sex, stratified by BMI.
- **Validation** (reporting limits of agreement with CIs): use about 100 per sex, held out from calibration.
- **Fine-tuning the network head** on local data: several hundred subjects, with BMnet's ~2,000 as the upper reference.
- A cheaper first lever is **re-sampling the synthetic shape prior**, by fitting the GMM or Anny phenotype distribution to local anthropometric survey data such as height, weight and waist. This shifts the training distribution before any local tape data is spent.

### Gaps
- I found no published study on transfer or recalibration sample size specifically for image-based anthropometry in South Asian populations. I did not retrieve the exact ISO 20685-1 sample-size formula.

## 6. Tape-measurement protocol for ground truth

### Takeaway
Use trained measurers following a written landmark protocol (ISO 8559-1 for apparel, NHANES/ISAK for clinical). Take **at least 2 measurements per site, ideally by 2 different measurers**, and average them. Track the technical error of measurement (TEM); a target of <1 cm for circumferences is commonly used. Tape noise itself is ~1.2–1.5 cm SD even for trained staff, which sets a floor on achievable "accuracy" against tape.

### Cited Findings
- MeasureNet ground truth: NHANES-guideline tape measurements by trained staff, with each person measured twice by two different staff. Staff noise SD (mm) was hip 14.5/11.8, waist 12.9/15.0 and chest 14.9/13.9 (men/women). Some participants had only one measurement, which the authors flag as a source of noisy GT. — [MeasureNet PDF](https://microsoft.com/en-us/research/uploads/prod/2023/10/Nature_WHR_Antonio.pdf)
- Ulijaszek & Kerr (Br J Nutr 1999) recommend reliability R > 0.95 where possible and give reference maximum TEMs. They note waist and hip show strong between-observer differences and should, where possible, be measured by one observer. — [PubMed 10655963](https://pubmed.ncbi.nlm.nih.gov/10655963)
- A training-guideline source cites an acceptable inter-observer TEM of <1 cm for waist and arm circumference, %TEM <2% inter-observer and <1.5% intra-observer. In the IDEFICS study, inter-observer circumference TEM was 0.18–1.01 cm. — search summary of [PMC3409225](https://pmc.ncbi.nlm.nih.gov/articles/PMC3409225) and related; secondary, so verify before quoting
- BodyM avoided tape and used 3D scans registered to SMPL as GT. — [arXiv 2210.05667](https://arxiv.org/pdf/2210.05667)

### Inferences
- Protocol: about 2–3 trained measurers, each trained to a TEM check on 10–20 pilot subjects. Measure each subject at least twice per site, preferably by two measurers, and add a third if the two differ by more than about 1 cm. Use a light, minimal or tight clothing standard. Record height with a stadiometer and weight with a scale. Photograph under the app's exact capture protocol in the same session.
- Because tape SD is ~1.3 cm, model MAE against single tape readings below ~1 cm cannot be demonstrated. Averaging two measurers reduces the GT noise by about √2.

### Gaps
- I could not access the ISO 8559-1:2017 and ISO 7250-1:2017 texts (paywalled), so their landmark definitions and any repeat-count guidance are not verified here. I found no verified ISAK-official TEM threshold for hip circumference.
