# Does a 2-photo phone measurement beat simpler methods for bulk uniform sizing? (evidence review, Dec 2026)

Scope: independent and academic evidence only. Vendor claims are labelled. This does not repeat `/home/zahid/360-Office/dress-computervision/reports/Body measurement deep dive.md` (which covers SOTA model numbers) or `own_analysis_size_simulation.md` (the project's ANSUR size simulation). Those are referenced where needed.

## Q1. How accurate is photo-based anthropometry for chest, waist and hip, and how does loose clothing affect it?

### Takeaway
Under lab conditions (tight clothing, A-pose, 3D-scan ground truth), the best academic two-view models with height and weight reach about 1-2.4 cm MAE on girths. Independently tested commercial phone apps on real people in minimal clothing reach RMSE 5-6.5 cm on waist and 4.7-5.8 cm on hip, with individual 95% limits of agreement of ±7-12 cm. No published study quantifies girth error under a loose kameez-type garment.

### Cited Findings
- **Academic, best case.** BMnet ablation on BodyM Test-A (n=87, tight clothing, photogrammetric-scan ground truth), MAE in mm (chest / hip / waist): two-view silhouettes only 28.7 / 28.3 / 27.3; plus height 19.4 / 16.0 / 18.7; plus height and weight 15.9 / 9.7 / 15.4. The final model with full training and augmentation reaches about 1.1-1.9 cm. Without metric inputs (height, weight), two silhouettes alone give about 2.7-2.9 cm, and **most of the gain comes from height and weight, not from the image** — [BodyM paper, Amazon (ar5iv 2210.05667)](https://ar5iv.labs.arxiv.org/html/2210.05667)
- BodyM has **no height-and-weight-only baseline**, so the paper cannot show how much the photos add beyond the metadata — [BodyM](https://ar5iv.labs.arxiv.org/html/2210.05667)
- Silhouette methods tested on CAESAR scans (synthetic or scan-rendered silhouettes, not phone photos): Smith '19 chest 12.5, waist 15.8, hip 9.3 mm; Dibra '16 22.8 / 24.0 / 20.0 mm. Single-image mesh methods are far worse: HMR 92.8 / 118 / 68.7 mm; SMPLify 57.5 / 74.7 / 39.7 mm — compiled in [Bartol et al. 2022, Sensors](https://pmc.ncbi.nlm.nih.gov/articles/PMC8914647)
- **Independent, real-world.** Graybeal et al. 2023, British Journal of Nutrition, n=115, two commercial apps (MeThreeSixty on iPhone and Samsung, myBVI) against tape. Subjects wore minimal clothing (sports bra with tight shorts, or compression shorts).
  - Waist bias −1.6 to −2.5 cm; women's waist under-estimated by 3.0-4.0 cm.
  - Hip bias +1.9 to +3.7 cm.
  - RMSE: waist 5.2-6.5 cm, hip 4.7-5.8 cm.
  - 95% LoA: waist ±9.0 to ±12.4 cm, hip ±6.7 to ±10.7 cm.
  - Switching phone between iPhone and Samsung gave a waist precision error of 1.91 cm, against 0.54-0.87 cm on the same device.
  - Authors advise caution "given the range of individual error".

  — [Graybeal et al. 2023 (PMC10442791)](https://pmc.ncbi.nlm.nih.gov/articles/PMC10442791/)
- A 2026 technical review of an AI body-composition app reports waist LoA of ±9.6 to ±12.9 cm and hip LoA of ±6.5 to ±7.2 cm, with hip over-estimated by 3.5 cm (men) and 3.9 cm (women) — [Clinical Nutrition ESPEN review, 2026](https://www.sciencedirect.com/science/article/pii/S2405457726002019)
- A 2025 review finds smartphone waist-to-hip results "inconsistent" because of limited algorithm refinement, inconsistent validated controls and no standard scanning protocols — [Springer BioMedical Engineering OnLine 2025 (reference PDF)](https://link.springer.com/content/pdf/10.1186/s12938-025-01480-8_reference.pdf)
- 3DLOOK and Verifyt apps (n=6, iPhone 12, independent CVPR 2025 test), chest / waist / hip MAE in cm: 3DLOOK 5.21 / 4.29 / 5.62; Verifyt 3.63 / 8.30 / 1.19. Very small n — cited in the project deep dive from [CVPR 2025 Focused model](https://openaccess.thecvf.com/content/CVPR2025/papers/Chen_A_Focused_Human_Body_Model_for_Accurate_Anthropometric_Measurements_Extraction_CVPR_2025_paper.pdf)
- **Vendor claims (not independently verified):** 3DLOOK, Bodygram and Mirrorsize advertise about 1 cm-level accuracy. Mirrorsize claims this holds for salwar kameez, but publishes no study — [YourStory on Mirrorsize](https://yourstory.com/2019/01/say-bye-ill-fitting-clothes-with-mirrorsize); [3DLOOK](https://3dlook.ai/mobile-tailor/)
- **Loose clothing.** Size Stream's industry paper: a clothing-unaware model lost about 44-48% relative accuracy in loose clothing, and a clothing-aware model cut the loss to +10-15%. "Loose" in that study meant T-shirts and sweatpants, not a full-length robe — [Size Stream, 3DBODY.TECH 2025](https://proc.3dbody.tech/papers/2025/2504.pdf). A 2026 four-person monocular study found that loose garments inflate the segmentation width, which systematically over-estimates waist — [arXiv 2601.01639](https://arxiv.org/pdf/2601.01639)

### Inferences
- Our pipeline is uncalibrated, hand-built geometry on MoveNet plus DeepLab, run on phone photos of clothed workers. On the evidence it should be expected to perform at commercial-app level (waist RMSE about 5-6 cm) or worse, not at BMnet level (about 1.5 cm). BMnet needed about 2,000 scanned subjects and learned regression.
- The ablation suggests the information in the image is mostly about **shape given scale**. Without height and weight, two silhouettes already give about 2.8 cm in tight clothing. The rest comes from metadata the app already collects.

### Gaps
- No independent study tests photo girth accuracy on South Asian workers, or in shalwar kameez or work uniforms.
- No published centimetre error exists for photos over loose, knee-length garments.
- No independent validation of Bodygram or 3DLOOK on n>30 with tape ground truth was found (3DLOOK white papers are vendor-produced).

## Q2. How accurate are height + weight (+ sex) regressions, and does the photo add much beyond them?

### Takeaway
A plain linear regression on height and weight predicts girths with MAE of about 2-4 cm. That beats every single-image mesh method and matches or beats the independently tested commercial phone apps. Only well-trained two-view models in tight clothing clearly beat it. The only head-to-head comparison is indirect, across different datasets.

### Cited Findings
- Bartol et al. 2022, *Sensors*: a linear model with height and weight as the only inputs, fit separately by sex.
  - ANSUR (6,068 samples), chest / waist / hip MAE: **29.1 / 37.9 / 21.6 mm**.
  - BODY-fit+W: 30.3 / 39.5 / 28.0 mm.
  - It beats HMR, ExPose and SMPLify (single-image) on all three girths, but loses to two-view and scan methods such as Smith '19 (12.5 / 15.8 / 9.3 mm).
  - The authors call it a baseline that "future methods should not perform worse than", and caution that comparisons span different datasets.

  — [Bartol et al. 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC8914647)
- A peer reviewer of the Bartol paper could not fully reproduce the ANSUR MAEs and cited a male chest MAE of 24.1 mm. Treat the baseline numbers as approximate (±0.5 cm) — [MDPI review report](https://mdpi.com/1424-8220/22/5/1885/review_report)
- The project's own ANSUR II simulation (2,041 held-out men, tape ground truth): height-and-weight regression RMSE is chest 3.2, waist 4.4, hip 2.6 cm. Women's figures from priors are chest 4.3, waist 4.8, hip 2.9 cm — `own_analysis_size_simulation.md` (same folder)
- Compare commercial apps on real people in minimal clothing: waist RMSE 5.2-6.5 cm and hip 4.7-5.8 cm ([Graybeal 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC10442791/)). These are **higher than the height-and-weight regression's tape-exact RMSE on ANSUR**. The populations and ground truth differ, so this is indicative, not a controlled test.
- Large-sample waist prediction (n=60,740) from height, weight, BMI, age, race and sex: XGBoost improved on linear regression to "varying degrees". BMI, weight and Asian ethnicity were the top predictors, which shows **ethnicity shifts the prior** — [search result, BMC Med Res Methodol 2021](https://bmcmedresmethodol.biomedcentral.com/articles/10.1186/s12874-021-01242-9)
- Self-reported height and weight correlate about 0.98 and 0.97 with measured values, but people over-report height by about 1.3 cm and under-report weight by about 1.5 kg — [Krul et al. 2009, TNO](https://publications.tno.nl/publication/4906495/ZCuulY/krul-2009-regional.pdf)

### Inferences
- **The photo must beat about 3 cm chest, 4-4.5 cm waist and 2.5-3 cm hip RMSE to add anything.** Published independent app results do not clear that bar for waist and hip. Only lab-grade, learned two-view regressors with height and weight do.
- The regression's error lies mostly in **body-shape outliers**: big belly at a given BMI, muscular chest, wide hips. That is exactly where the photo could add information, but only if it measures shape reliably. Loose clothing hides those regions.
- Weight on a scale costs one second and is the single most informative input in BMnet's ablation. The cheapest upgrade to the current app is measured (not self-reported) height and weight.

### Gaps
- **No study was found that compares a phone-photo method against a height-and-weight baseline on the same subjects.** This is the critical missing experiment, and the product team can run it cheaply on its own pilot data.
- No Pakistani or South Asian height-and-weight-to-girth regression was found, so ANSUR (US soldiers) priors may be biased for a factory workforce.

## Q3. How does girth error translate into wrong-size rate, and what do real sizing programmes achieve?

### Takeaway
Even with good measurements, real programmes report only about 40-70% "correct size" against the size actually chosen on try-on, because fit preference and garment construction dominate. The best reported operational outcome is Singapore's: 6% of scanned recruits needed a later uniform change, against a historical 15-20% kit-exchange rate. Body measurement narrows the choice to one or two neighbouring sizes; it does not remove try-on.

### Cited Findings
- **New Zealand Defence Force** (Applied Ergonomics 2021): decision trees on 3D-scanner measurements predicted combat shirt and trouser size with about **58% and 62%** accuracy, and models ranged from 40% to 65%. Weight and waist girth were the strongest predictors. The authors say more research is needed before fully automated scan-based sizing. Detail is from the abstract and search snippets only: the full text was blocked (403), so the exact "correct size" definition is unverified — [Applied Ergonomics abstract](https://www.sciencedirect.com/science/article/abs/pii/S000368702100082X); [AUT repository](https://openrepository.aut.ac.nz/items/b780467d-b4bf-4ee5-95d5-5c0e569e243d)
- **Singapore Armed Forces** pilot: 3D body and foot scanning of 1,171 pre-enlistees (May 2016). Only **6%** needed a uniform size change during enlistment, against "15 to 20 percent from each BMT intake" doing kit exchanges before. The baseline counts all kit exchanges, so the comparison is approximate. This is a defence-ministry publication, not a peer-reviewed study — [Pioneer, "The Ultimate Fitter"](https://defencepioneer.sg/pioneer-articles/THE-ULTIMATE-FITTER)
- **US Coast Guard** (Natick TR-01/015, Brantley 2001): field evaluation of scanner-based size prediction at Cape May, May-November 2000. The full text was blocked (403), so the commonly quoted "71%" figure **could not be verified** — [DTIC ADA393633](https://apps.dtic.mil/sti/pdfs/ADA393633.pdf). A programme manager stated scanner sizing accuracy "matches that of our expert manual measurers". This is a programme or vendor statement, not data — [Fibre2Fashion](https://www.fibre2fashion.com/news/world-textiles-research-news/newsdetails.aspx?news_id=57925)
- **US Navy women's uniforms:** 906 women measured and test-fitted to find their best-fitting size. Body circumferences were the most indicative of garment size for all six garments — [DTIC ADA249782 (abstract via search)](https://apps.dtic.mil/sti/html/tr/ADA249782/index.html)
- Fit preference: a DTIC thesis found that adding fit-preference adjustments to self-measurements improved prediction of the optimal size, but wide variation in self-measurements limited the gain — [DTIC ADA373267](https://apps.dtic.mil/sti/pdfs/ADA373267.pdf)
- The project's own simulation, using a perfect-rule ground truth on an app chart with about 7 cm intervals:
  - Height and weight alone pick the right size for 74.7% of men, and 100% are right or one size off.
  - A photo with 3 cm SD error blended with height and weight gives 83%; with 1 cm SD error, 93%. Even a perfect 1 cm measurement leaves about 7% wrong at size boundaries.
  - Source: `own_analysis_size_simulation.md`

### Inferences
- With size intervals of 4-7 cm, a girth SD of about 2 cm already puts a person whose true value falls near a boundary (roughly a third to half of the population) at risk of a neighbouring size. Measured "correct" rates in the field (58-62% NZDF) sit **below** what the simulations predict even for the regression baseline. That suggests garment fit and preference, not measurement error, is the binding constraint.
- Self-reported size (option b) has no direct accuracy study for uniforms. Self-reported waist correlates 0.89-0.95 with measured waist ([PubMed 2090285](https://pubmed.ncbi.nlm.nih.gov/2090285/)), but size labels vary across brands, so a worker's retail size does not map onto a factory's chart. The 15-20% exchange baseline in Singapore (try-on or self-report era) is the best proxy.
- **Size-set try-on (option c) is effectively the gold standard** used to define "correct size" in these studies. Its cost is time and logistics, not accuracy. The value of any prediction is in cutting try-ons to one or two per person and in setting the size-mix order before production.

### Gaps
- The Coast Guard 71% figure is unverified (DTIC blocked automated access).
- No peer-reviewed comparison of self-reported size against fitted size for workwear or uniforms was found.
- No study reports the wrong-size rate for phone-photo sizing in a bulk programme.

## Q4. How reliable is manual tape measurement, the realistic gold standard?

### Takeaway
Trained measurers disagree by about 1-1.5 cm on chest and waist girth, more on waist because the landmark is ambiguous. Test-retest precision by the same expert is about 0.6 cm. Any photo method's "error" therefore includes 1+ cm of reference noise, and an untrained factory tape is worse.

### Cited Findings
- Bartol et al. list "expert error (ANSUR)" of **12 mm for chest and 12 mm for waist**. These are the ANSUR allowable inter-observer errors — [Bartol et al. 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC8914647)
- Expert tape test-retest in Graybeal 2023: waist precision error 0.63 cm (ICC 0.998), hip 0.65 cm (ICC 0.997), from the same trained investigators under laboratory conditions — [Graybeal 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC10442791/)
- ISO 20685-1 sets maximum allowable errors for scan-derived measurements relative to ISO 7250 manual measurements. A scanner validation found that all circumferences except calf exceeded the ISO allowable margins — [CMS conferences paper](https://openaccess.cms-conferences.org/publications/book/978-1-958651-97-1/article/978-1-958651-97-1_25). Another paper reports only one measurement meets ISO 20685 under current industry practice — [Ergonomics 2021 (informahealthcare)](https://informahealthcare.com/doi/full/10.1080/00140139.2021.1931473)
- ANSUR II's observer-error chapter (Gordon et al. 2014, NATICK/TR-15/007) holds the definitive inter-measurer figures. The full text was blocked from automated access — [DTIC ADA611869](https://apps.dtic.mil/sti/pdfs/ADA611869.pdf)

### Inferences
- A realistic floor for "photo vs tape" disagreement is about 1-1.5 cm on girths, even for a perfect photo system. Factory staff with a day's training will likely be at 1.5-3 cm, which is similar to the height-and-weight regression error on hip.
- Validation against a single untrained tape measurer will make any method look worse than it is. Use two measurers and average them.

### Gaps
- The exact ISO 20685-1 allowable-error table (often quoted as about 9 mm for circumferences) could not be verified: the standard is paywalled, and IS 17030 Part 1 is an identical free Indian adoption to check.
- ANSUR II per-dimension observer error values could not be verified (DTIC returned 403).

## Q5. Conclusion: where does the photo add value, and where is it noise?

### Takeaway
Against the three alternatives, the evidence is as follows. Against (a) height + weight + sex regression, an uncalibrated 2-photo pipeline is **not shown to be better**, and on independent app evidence is probably worse for waist and hip. Against (b) self-reported size, any measurement-based method is likely better, but unquantified. Against (c) try-on, the photo cannot replace it, only shorten it. The photo's defensible value is narrow: flagging body-shape outliers and lengths, given fitted clothing and local calibration.

### Cited Findings
- Image information beyond metadata is real but modest in lab settings: BMnet's waist error falls from about 2.7 cm (silhouettes only) to about 1.5 cm when height and weight are added, so the metadata carries a large share of the information ([BodyM](https://ar5iv.labs.arxiv.org/html/2210.05667)). The height-and-weight-only waist MAE is about 3.8 cm ([Bartol](https://pmc.ncbi.nlm.nih.gov/articles/PMC8914647)). So a good learned two-view model takes waist from about 3.8 cm to about 1.5 cm in tight clothing. An untrained or uncalibrated pipeline in street clothes does not (commercial apps' waist RMSE 5-6.5 cm, [Graybeal](https://pmc.ncbi.nlm.nih.gov/articles/PMC10442791/)).
- Field sizing accuracy with full 3D scans is only 58-62% (NZDF), so even perfect measurement is not "correct size" ([Applied Ergonomics 2021](https://www.sciencedirect.com/science/article/abs/pii/S000368702100082X)).
- Weight and waist were the strongest size predictors in the NZDF trees ([same](https://www.sciencedirect.com/science/article/abs/pii/S000368702100082X)), so measured weight is a key input.

### Inferences
- **Where the photo plausibly adds value:**
  1. Body-shape outliers that the height-and-weight prior gets wrong (large abdomen or drop, very muscular chest, wide hips). This needs fitted clothing at the waist.
  2. Lengths (sleeve, torso, inseam), where keypoints are robust even in clothing and the height prior is weak for inseam (ANSUR crotch-height prior MAE 1.84 cm, per the deep dive).
  3. A consistency check that catches mistyped height or weight.
  4. An audit trail: a photo record for disputes.
- **Where it is noise:**
  1. Waist and hip girth under loose shalwar kameez or overalls. The silhouette is an upper bound only.
  2. Chest and hip from an uncalibrated pipeline, where error (likely ≥4-5 cm) exceeds the height-and-weight prior's.
  3. Any person near a size boundary, where fit preference dominates.
- **Recommended evidence-based design for factories:**
  1. Measured height and weight (scale plus wall chart) feed a regression prior, which gives the predicted size and its neighbour.
  2. Try on the predicted size, then the neighbour if needed.
  3. The photo is optional, used to flag outliers and estimate lengths, and blended in only after a local pilot shows it beats the prior.
- **Decisive experiment:** about 100 workers per sex, each with measured height and weight, two-tape girths, photos and the **size kept after try-on**. Compare the size-hit rate of (a) height and weight, (b) photo, (c) photo blended with height and weight, (d) self-reported size. Without this, no claim that the photo "beats" simpler methods is defensible.

### Gaps
- No same-subject comparison of photo, height-and-weight, self-report and try-on for size assignment exists in the literature found.
- The project pipeline's own error has not been measured against tape. Every inference about it here is by analogy to other systems.
