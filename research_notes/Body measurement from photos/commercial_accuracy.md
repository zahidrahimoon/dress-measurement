# Commercial photo-based body measurement: products and accuracy vs. tailoring tolerances (as of Dec 2026)

Overall picture: vendors claim about 1-2 cm typical error (often "96-97%"). Almost none of these claims are peer-reviewed or independently validated. Independent studies of 2-photo apps find **group-mean bias of about 2-4 cm** on waist and hip. **Individual limits of agreement are about ±7 to ±12 cm.** That is far outside the ISO 20685-1 scanner tolerances (≤9 mm for large girths) and outside the roughly ±1-1.5 cm a made-to-measure shirt maker allows.

## Commercial products: input, outputs, claimed accuracy, validation, API, pricing

### Takeaway
Most products take 2 photos (front + side) plus height. Every accuracy figure found is self-reported. 3DLOOK states this outright: no peer review, details under NDA. Esenca's figures are the most detailed but are also self-reported. Presize was bought by Meta in 2022 and is no longer an independent product. No public pricing was found for any B2B API.

### Cited Findings
**3DLOOK (Mobile Tailor / YourFit)**
- Input: 2 smartphone photos, fully clothed, any background. Real-time pose guidance blocks capture until alignment is correct. Clothing type (sport, regular, oversized) is detected and corrected for. Bad scans trigger a retake — [3DLOOK accuracy framework](https://3dlook.ai/content-hub/mobile-body-scanning-accuracy/)
- Claim: "about 96-97%" accuracy, with typical absolute error of 1.5-2.0 cm per measurement against expert pattern-maker tape. Based on internal validation with 5 repeated scans per person. Repeatability is 0.40 cm session-to-session against 3D-scanner averages (ISO 8559-1:2017 benchmark), and under 1 cm for most measurements in a customer dataset — [3DLOOK](https://3dlook.ai/content-hub/mobile-body-scanning-accuracy/)
- **Vendor disclaimer:** the claims are "not clinically validated, peer-reviewed, or third-party validated". Full methodology is NDA-only. The page gives no per-body-part breakdown and says only that error "varies by body part". The NCSU Wilson College of Textiles work is described as dataset enrichment, not independent validation. Validated population: ages 16-78, height 150-220 cm, weight 38-210 kg, US and Europe only — [3DLOOK](https://3dlook.ai/content-hub/mobile-body-scanning-accuracy/)
- Outputs 85+ measurements. An API is available in the enterprise tier. Pricing is not public — [Esenca competitor roundup (competitor-authored)](https://esencasizing.com/top-ai-body-measurement-tools/)
- 3DLOOK says it took part in an IEEE mobile body-scanning standards study, and reports a "34% reduction in average repeatability error" for 3 POMs. No IEEE result numbers were found — [3DLOOK IEEE post](https://3dlook.ai/content-hub/3dlook-is-a-member-of-the-mobile-body-scanning-standards-developed-by-ieee/)

**Bodygram**
- Input: front + side photos. Height is **required** (500-2500 mm). Bodygram's docs recommend the photo method "when the most accurate measurements are needed". The older Estimation API is deprecated in favour of the Bodygram Platform — [Bodygram SDK reference](https://developers.bodygram.com/body2fit/headless-sdk/sdk-reference/); [Bodygram Estimations overview](https://developers.bodygram.com/estimations/); [Bodygram Scan API](https://developers.bodygram.com/scan/api/)
- No vendor-published accuracy study was found. A third-party site attributes a "±0.5 inch" claim to Bodygram, but this is unverified — [bodytypecalc.com](https://bodytypecalc.com/en/guides/body-type-from-photo)

**MTailor**
- 2020 press release: app v4.2 uses iPhone LiDAR and claims "half-inch accuracy, better than a professional tailor". This is a company claim and no independent validation was found — [PR Newswire 2020](https://www.prnewswire.com/news-releases/mtailor-launches-the-most-accurate-phone-bodyscan-system-ever-301187137.html)

**Esenca Sizing**
- Input: 2 smartphone photos (Body Pro). "Body Light" uses self-reported inputs only. Claims ±5 mm accuracy and ±3 mm repeatability for medical use — [Esenca roundup](https://esencasizing.com/top-ai-body-measurement-tools/); [Esenca tech spec](https://esencasizing.com/measurement-intelligence-spec/)
- Essity compression case study: 91.4% of circumference measures had absolute error under 0.75 cm (self-reported) — [Esenca/Essity case](https://esencasizing.com/case-studies/essity-case-study/)
- The "91-97%" workwear figures (Lavans, MEWA) are **fit/sizing success rates, not measurement error**. Esenca's own pages are inconsistent (91-97% on one, 91-98% on another) — [Esenca roundup](https://esencasizing.com/top-ai-body-measurement-tools/); [PSA workwear article](https://psa.page/en/anbieter-blog/ki-gestuetzte-koerpervermessung-erreicht-97-passformgenauigkeit-beim-groessten-workwear-rollout-europas/)

**Mirrorsize**
- Front + side photos. Claims about ±1.27 cm on circumferences. API and SDK available — [Esenca roundup (competitor-authored)](https://esencasizing.com/top-ai-body-measurement-tools/)

**SnapMeasureAI**
- Claims an average error of about ⅝ inch (about 1.6 cm) across 18 measurements. Not independently verified — [SnapMeasureAI](https://snapmeasureai.com/)

**Shaku**
- 2-photo app. Explicitly does not publish an accuracy figure — [Shaku](https://shaku.tech/app)

**Nettelo**
- Only user reviews were found, and they conflict. One user reports app values much larger than tape (neck 16 in, waist 34.75 in, bust 42 in). Another says the app is "as accurate as by hand" — [JustUseApp reviews](https://justuseapp.com/en/app/919119051/nettelo/reviews)

**Presize**
- Munich startup founded in 2019. Meta took 100% ownership, reported in April 2022 and confirmed in August 2022. The brand was absorbed into Meta, so it is no longer a buyable product — [FashionUnited](https://fashionunited.com/news/fashion/meta-acquires-presize-betting-on-virtual-sizing-technology/2022042647258); [Munich Startup](https://www.munich-startup.de/en/news/presize-acquisition-by-facebook-now-official)

**Size Stream (MeThreeSixty)**
- Free consumer app: 2 photos give a 3D model. Independent validation is below (Graybeal 2023). Size Stream's own accuracy claims were not found — [bodytypecalc.com](https://bodytypecalc.com/en/guides/body-type-from-photo); [Graybeal et al. 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC10442791/)

**Others named in the sources**
- Bold Metrics uses no photos (4-6 questionnaire inputs, 50+ measurements). Sizekick is "Hohenstein-validated", but no figures were found. Bodi.Me offers an API. Bodd uses a kiosk — [Esenca roundup](https://esencasizing.com/top-ai-body-measurement-tools/)
- Prism Labs (body-composition focus) reports circumference MAE of 2.5 cm, with a newer claim of 1.2 cm. Both are self-reported — [Prism Labs](https://www.prismlabs.tech/blog/why-body-scanning-with-clinical-grade-validation-matters)

### Inferences
- The realistic headline across vendors is "about 1.5-2 cm typical error on circumferences, under ideal conditions, against the vendor's own chosen reference". Percentages like "97%" sound strong, but on a 100 cm chest they still mean about 3 cm.
- Height is the scale anchor in 2-photo systems (Bodygram requires it), so any error in user-entered height propagates proportionally into every length and girth.
- For a Pakistan/South Asia use case, 3DLOOK's validated population (US and Europe) does not cover the target users. That is a material risk.

### Gaps
- No public API pricing was found for 3DLOOK, Bodygram, Esenca, Mirrorsize or Size Stream (B2B, quote-based).
- Nothing reliable was found on "Sizer", Fit Freedom, Tailor4Less (its measurement method), or Meshcapade's accuracy claims. Meshcapade is a SMPL-based avatar/API company; it was not covered by these searches.
- No per-measurement error tables were found from any vendor.

## Independent studies: smartphone photo vs. tape / 3D scanner

### Takeaway
Independent evidence is thin and mostly covers waist and hip from 2-photo apps (MeThreeSixty, myBVI). Group-mean bias is about 2-4 cm. Waist is underestimated, especially in women. Hip is overestimated, especially in Black participants. Individual limits of agreement are ±7-12 cm. Repeat-scan precision (0.5-1.9 cm) is far better than accuracy.

### Cited Findings
- **Graybeal, Brandner, Tinsley (2023), *British Journal of Nutrition* 130(6):1077-1087**
  - Setup: n=115 adults (69 F, 46 M); apps MeThreeSixty (iPhone 12 Pro and Galaxy S21+) and myBVI; 2 images (front + profile), duplicate scans; reference was trained-investigator tape at the iliac crest (waist) and widest hip — [PMC10442791](https://pmc.ncbi.nlm.nih.gov/articles/PMC10442791/)
  - Mean differences, app minus tape: **waist −1.6 to −2.5 cm** and **hip +1.9 to +3.7 cm**. All were statistically significant — [PMC10442791](https://pmc.ncbi.nlm.nih.gov/articles/PMC10442791/)
  - **Limits of agreement were about ±9 to ±12 cm for waist and ±7 to ±11 cm for hip.** There was proportional bias for hip in all apps — [PMC10442791](https://pmc.ncbi.nlm.nih.gov/articles/PMC10442791/)
  - Precision error, waist: tape 0.63 cm, ME360 iPhone 0.54, Samsung 0.87, myBVI 1.12, cross-phone 1.91 cm — [PMC10442791](https://pmc.ncbi.nlm.nih.gov/articles/PMC10442791/)
  - Subgroups: **women's waist was significantly underestimated by all apps** while men's waist was not, and hip overestimation was larger in Black/African American participants. The authors cite clothing, body size and fat distribution as landmarking error sources — [PMC10442791](https://pmc.ncbi.nlm.nih.gov/articles/PMC10442791/)
  - Waist:hip ratio failed equivalence because the opposite biases compound — [PMC10442791](https://pmc.ncbi.nlm.nih.gov/articles/PMC10442791/)
- **Waist from 3D smartphone apps vs. tape:** MAE 3.4 ± 2.6 cm with small but significant bias — [PMC11606355](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11606355/)
- **MeThreeSixty vs. 3DLOOK in Pakistani women (home self-scans):** reported a standard allowable error of about 2.5 cm. The full text could not be retrieved (academia.edu returned 403), so the venue and per-measurement detail are unverified — [academia.edu listing](https://www.academia.edu/114284695/Comparison_of_3D_Body_Scanning_Mobile_Applications_A_Study_of_MeThreeSixty_and_3D_Look_Mobile_Apps_Body_Measurements)
- **Smartphone silhouette method (MDPI *Electronics* 2021, 10(11):1338):** about 95.6% (2D) and 95.7% (3D reconstruction) accuracy on waist, hip and thigh girths, and 96.2% in fitted clothing. These are research prototypes, not commercial apps — [MDPI](https://www.mdpi.com/2079-9292/10/11/1338)
- **Smartphone photogrammetry (PolyCam video, not 2-photo) vs. Fit3D scanner:** n=144 pregnant participants, average bias under 16 mm at 4 landmarks, ICC above 0.8; on a mannequin, bias under 3.5 mm with no difference from tape. The search summary noted a consistent negative bias, suggesting scaling error — [Cheng et al., arXiv 2608.12827 (Aug 2026)](https://arxiv.org/abs/2608.12827)
- **Learned estimators degrade sharply on body shapes outside the training distribution:** mean error 34.8 mm vs. 92.2 mm between the two groups — [arXiv 2210.05667](https://arxiv.org/pdf/2210.05667)

### Inferences
- **Fairly reliable:** height-derived lengths (given entered height), hip and waist ranking and classification (about 90% correct for abdominal-obesity classification in Graybeal), and repeatability for tracking change over time.
- **Unreliable:**
  - Absolute waist in women and absolute hip (systematic offsets of 2-4 cm)
  - Any individual measurement (LoA ±7-12 cm)
  - Derived ratios
  - Bodies or populations outside the training set
- No independent per-measurement data was found for neck, bust/chest in women, or arm/shoulder. Their reliability for these is **unknown rather than demonstrated**. Occluded or soft-tissue sites (bust, neck) are plausibly worse, but that is not evidenced here.
- Multi-view video or photogrammetry (e.g., PolyCam) appears to do markedly better than 2-photo regression, though the evidence is limited (one study, mostly sub-2 cm).

### Gaps
- No peer-reviewed independent validation of Bodygram, 3DLOOK (except the unverified Pakistan study), MTailor, Esenca or Nettelo was found.
- The 2021 *Sensors* and *Textile Research Journal* / IJCST studies with per-measurement tables for chest, neck and shoulder were not retrieved within this search budget.
- The IEEE mobile body-scanning study (IEEE 3D Body Processing group) results were not found.

## Tailoring tolerances: ISO 20685, ANSUR, and what tailors accept

### Takeaway
The ISO 20685-1:2018 maximum mean error for scanner-derived measurements is 4-9 mm. A commercial MTM shirt maker allows about ±0.6 cm per half-width, or about ±1.3 cm on chest circumference. Even the vendors' own 1.5-2 cm typical-error claims sit at or beyond the edge of shirt tolerance. Independent per-person errors are several times larger.

### Cited Findings
- **ISO 20685-1:2018 maximum mean differences (scanner vs. traditional):**

  | Measurement type | Max mean difference |
  |---|---|
  | Segment lengths and body depths | 5 mm |
  | Body heights | 4 mm |
  | Large circumferences | 9 mm |
  | Breadths and small circumferences | 4 mm |

  Sources: [ISO 20685-1:2018 sample (iteh)](https://cdn.standards.iteh.ai/samples/63260/dea930c399014d029ae05da8df410465/ISO-20685-1-2018.pdf); [BAuA validation paper](https://www.baua.de/DE/Angebote/Publikationen/Aufsaetze/artikel4047.pdf?__blob=publicationFile&v=3)
- **ANSUR allowable errors** are derived from the mean absolute difference between trained measurers. A critique notes these rest on about 10 participants and lack rigour — [Parker et al., 3D Body Scanning reliability](https://braceworks.ca/wp-content/uploads/2021/06/3D-Body-Scanning-has-Suitable-Reliability-17298parker.pdf); [Gryphon/Ergonomics 2021](https://www.tandfonline.com/doi/full/10.1080/00140139.2021.1931473)
- **Even hardware scanners often miss these tolerances.** One validation found most measures exceeded the ISO 20685-1:2018 maximum. Another found 90% of scanner differences fell inside the ANSUR interval, while manual tape measures mostly fell outside — [BAuA](https://www.baua.de/DE/Angebote/Publikationen/Aufsaetze/artikel4047.pdf?__blob=publicationFile&v=3); [Koval 2020, 3DBODY.TECH](https://proc.3dbody.tech/papers/2020/2035koval.pdf)
- **Manual tape is also imperfect:** trained tape precision in Graybeal was about 0.63-0.65 cm — [PMC10442791](https://pmc.ncbi.nlm.nih.gov/articles/PMC10442791/)
- **Proper Cloth (MTM shirts) sewing tolerances:** ±0.25 in (about ±0.6 cm) on chest, midsection, bottom and yoke half-widths, and ±3/16 in on sleeve width. That implies about ±1.3 cm on circumference, though the page has an internal inconsistency on waist — [Proper Cloth](https://propercloth.com/reference/accepted-sewing-tolerances-for-proper-cloth-garments/)
- **Le Chemiseur:** a ±1 cm difference between the customer's measurement and the fit key is "perfectly normal". Target chest ease is about 3 cm pinchable fabric per side. Slim fit removes 1 cm and a looser fit adds 1-2 cm — [Le Chemiseur FAQ](https://faq.lechemiseur.fr/en/article/afn51y/reader/compact/)
- **Ease for ready-made tailored jackets (Japanese study):** bust 5.6-9.9%, waist 7.6-17.8%, hip 2.6-8.6% — [IJCST 2017](https://www.emeraldinsight.com/insight/content/doi/10.1108/IJCST-02-2017-0015/full/html)

### Inferences
- **Fitted, structured garments:** for a fitted shirt or dress (bust/chest), ±1-1.5 cm is the realistic acceptance band.
- **Loose garments:** a loose kameez or shalwar has larger ease (no source found; typically several cm), so ±2-3 cm on chest, waist or hip is likely tolerable. Lengths (kameez length, sleeve) matter more visually, but they scale from height and are probably among the better-estimated dimensions.
- **Placement of current 2-photo tech:**
  - Adequate for size recommendation (S/M/L) and for loose-fit garments.
  - Marginal for kameez/shirt made-to-measure without a tailor check.
  - Not adequate for fitted women's bodices, where the women's waist and bust bias are documented or unknown.

### Gaps
- The per-measurement ANSUR allowable-error table (e.g., chest or waist circumference in mm) was not retrieved from a primary source.
- No published tolerance or ease standard for shalwar kameez specifically was found.
- The ISO 7250-1 measurement definitions were not reviewed in this search.

## Best-practice capture protocol

### Takeaway
The common protocol across vendors and studies:
- Front + profile photo, with user height entered.
- Fitted or minimal clothing; vendors claim to correct for looser clothing.
- Guided A-pose with real-time pose-alignment checks and automatic retake.
- The same device and setup for repeat scans.

### Cited Findings
- 2 photos (front and side), with real-time pose guidance that does not advance until aligned. Clothing is detected and corrected for. Clear capture instructions and deployment-specific quality thresholds are still needed — [3DLOOK](https://3dlook.ai/content-hub/mobile-body-scanning-accuracy/)
- Bodygram requires front and side photos plus height in mm — [Bodygram SDK](https://developers.bodygram.com/body2fit/headless-sdk/sdk-reference/)
- **Cross-phone variability:** switching phones raised waist precision error from about 0.5-0.9 cm to 1.91 cm, so keep the device consistent. The study also flags clothing as an error source — [PMC10442791](https://pmc.ncbi.nlm.nih.gov/articles/PMC10442791/)
- **Fitted clothing helped:** accuracy was 96.2% in fitted clothing in the MDPI silhouette study — [MDPI](https://www.mdpi.com/2079-9292/10/11/1338)
- Clothme publishes consumer photo guidance (not reviewed in detail) — [Clothme](https://clothme.io/blog/try-this-for-size)

### Inferences
- Recommended protocol, synthesized and not from a single source:
  - Form-fitting clothing, hair tied up
  - A-pose with arms about 30-45° from the body, feet hip-width apart, plus a true 90° side profile
  - Phone vertical at about waist height, about 2-3 m away, so the full body fills most of the frame
  - Plain, contrasting background and even lighting
  - Accurately measured height
  - Same phone for repeat scans
  - Average 2-3 captures
- Camera height and distance values are common practice and were not confirmed by a primary source in this search.

### Gaps
- No primary vendor document specifying camera height and distance was retrieved.
- No study quantifying the error contribution of A-pose vs. T-pose or of camera height was found.
