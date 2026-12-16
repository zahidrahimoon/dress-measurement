# Factory Measurement Workflow: From Measuring a Workforce to Cutting Garments

Research date: 2026-12-15. Budget-limited pass (~16 tool calls). Most uniform-workflow sources are vendor marketing. CAD vendor MTM file formats are poorly documented in public. Anything marked **[UNVERIFIED]** comes from general domain knowledge and has no source found in this pass.

## 1. Uniform/workwear program workflow and size allocation

### Takeaway
Western uniform programs still run mostly on **try-on "size runs"** (sample garments in every size) or self-measurement forms, not on body measurement. The output is a per-person chosen size plus alteration notes, compiled into a spreadsheet or order system. Pakistani government tenders put the measuring work on the winning supplier: it measures staff after the award, and the buyer supplies the size breakdown at contract signing. No public source gives the % of a workforce that falls outside standard sizes.

### Cited Findings
- Arrow Uniforms (NZ) "SizeUp" rollout steps: consultation (team size, timelines, locations), then on-site fitting from a van with "a full size range of your chosen garments". Chosen sizes are recorded on paper forms, spreadsheets or the client's system, then compiled for ordering. Items needing tailoring are noted at fitting and altered in-house before dispatch. Preferred sizes are saved in the myArrow portal for reorders. The page gives no figures for throughput, fit rate or exchanges. — [Arrow Uniforms](https://arrowuniforms.co.nz/blogs/stay-sharp-blog/sizeup-mobile-uniform-fitting-service-rollouts)
- A "uniform fit session" is a scheduled event where employees try samples across a full "size run" before the bulk order. The guide includes a checklist that every sample size is on hand, and a supervisor. — [All Seasons Uniforms](https://www.allseasonsuniforms.com/blog/team-fit-session-uniform-sizing-checklist)
- Vendors recommend a pilot group across departments and body sizes before full rollout. They recommend collecting size data privately and stating that it is used only for fit, plus a feedback/exchange channel after rollout. For remote staff they suggest emailing a self-measurement guide. — [Lands' End sizing guide](https://business.landsend.com/articles/employee-uniform-sizing-guide); [Lands' End size-inclusive program](https://business.landsend.com/articles/building-a-size-inclusive-uniform-program); [Alsco](https://alsco.com/resources/uniform-sizing-and-fitting-guide-how-to-do-it-right)
- "Workwear sizing ... often differs significantly from retail clothing, making a try-on essential." — [Brook Taverner / Work Uniform Company](https://workuniformcompany.co.uk/blogs/news/workwear-sizing-guide)
- Special sizes: US AbilityOne lists "special cuts/measurements" garments for non-tariff sizes. In the US Air Force process, the member tries several standard sizes first, and a special order is placed only if none fits. — [AbilityOne](https://abilityone.gov/procurement_list/product_clothing_uniforms.html); [AFLCMC](https://www.aflcmc.af.mil/NEWS/Article/3693787/special-order-uniforms-provide-accommodations/)
- More sizes means more inventory: this is the stated trade-off in government uniform programs. — [Federal News Network (sponsored)](https://federalnewsnetwork.com/fed-thread/2026/10/one-size-fits-government-the-challenge-to-outfit-the-federal-workforce/)
- Photo-based competitor in this exact workflow: 3DLOOK "Uniform Pro" (launched April 2021) is a phone-based measuring and size-recommendation system that replaces in-person fitting events. Partners include Fechheimer (Berkshire Hathaway) and Unisync. Burlington Medical (radiation aprons) reported a 67% return reduction over 5 months (vendor-reported). — [3DLOOK blog](https://3dlook.me/blog/introducing-uniform-pro/); [Multichannel Merchant](https://multichannelmerchant.com/?p=147726); [Textile World – Unisync](https://www.textileworld.com/?p=72975); [just-style](https://www.just-style.com/news/3dlook-data-helps-improve-fit-of-apparel-uniforms)
- Pakistan: a Balochistan Assembly uniform tender (FY2021-22) says "The successful bidders shall take body measurements of the staff" before tailoring shalwar kameez and other items. — [Balochistan Assembly bidding docs](https://pabalochistan.gov.pk/storage/6102/Bidding-Documents-for-Procurement-of-Uniform-for-F-Y-2021-22.pdf)
- Pakistan: in FBR uniform-tender pre-bid minutes, "Size details and quantity distribution will be provided to the successful bidder before or at the time of signing of contract" (so the buyer supplies a size-by-quantity breakdown). — [FBR pre-bid minutes](https://download1.fbr.gov.pk/Tenders/202655115353304MOMPrebidandResponsetoQueries.pdf)
- Pakistan: the Parliamentary Services tender specifies quantities per role, e.g. "White Shalwar Kameez for Office Attendants, two Suits for Each". — [PIPS tender](https://www.pips.gov.pk/wp-content/uploads/2026/02/Tender-documents-for-Uniform.doc)

### Inferences
- The workflow a factory will recognise is: roster import (employee ID, name, gender, department/role, site, garment entitlements) → measurement camp → per-person size per garment, plus alteration flags (sleeve/length) and an MTM flag → order summary pivot (garment × size × quantity, per site/department) → production → per-person bundle labels (employee ID, name, department, garment, size) → distribution sign-off → exchange log. The product should export each of these stages as CSV/XLSX.
- In Pakistan government tenders, the supplier does the measuring after the award, so the station's buyer is the **supplier/factory**, not the institution. The size-by-quantity breakdown in the FBR minutes is the deliverable the product would automate.
- Size allocation logic **[UNVERIFIED, standard practice]**: choose a size per garment from 1–2 controlling ("primary") dimensions (shirt/kameez: chest and neck or shoulder; trousers/shalwar: waist and hip, plus inseam or length as a separate length grade). Pick the smallest size whose body range plus the fit-preference ease covers the person. Flag for MTM or alteration when the person is outside the chart's range or when the residual on a secondary dimension exceeds a tolerance (commonly about ±1 grade step, roughly 2–5 cm on girths).

### Gaps
- No source found for the share of a workforce needing special/MTM sizes. Anecdotally single-digit % **[UNVERIFIED]**. The DTIC special-measurement report (ADA333485) may contain military figures, but it returned 403.
- No public data on exchange/return rates for camp-measured vs try-on programs.
- Per-person labelling and packing conventions were not documented in any fetched source.

## 2. MTM production in factories: CAD modules, inputs, required measurements, ease

### Takeaway
All the major CAD systems run MTM the same way: a **graded base pattern + alteration rules tied to numbered points + a measurement/size table**. The system picks the nearest base size and applies the differences between the person's measurements and that size. Public documentation of the exact import formats is thin. CSV/size-table import and XML order files are referenced, but no schema is public. To be safe, the product should export a per-person table of named measurements in configurable units, keyed to the factory's measurement names, plus a nearest-size + delta view.

### Cited Findings
- Gerber AccuMark MTM: builds custom garments from a base size using size code tables and alteration rules. Lectra describes MTM automation "from pattern modification to complex order creation". — [Lectra Gerber AccuMark](https://www.lectra.com/en/products/gerber-accumark-accunest-fashion); [AccuMark v12.2 product sheet](https://pdf.directindustry.com/pdf/gerber-technology-lectra-company/en-accumark-v122-product-sheet/55072-953774.html)
- An academic AccuMark MTM implementation (trousers) works in steps:
  1. Define critical alteration points from body measurements (waist, hip/seat, thigh, knee, ankle girths; inseam and body rise lengths).
  2. Build a grading rule table from the ASTM D5585 size table off a size-8 base.
  3. Assign a unique alteration number to each point and write alteration rules with 5 movement types (hold/extension/clockwise/counterclockwise/X-Y move). Example: a waist change is distributed 25% to each side-seam waist point and 12.5% to the dart points. The inseam change moves the hem points 100% in X, the knee 50%.
  4. Enter the individual's body measurements into an MTM size table as a "custom size" and generate it via the "Alteration Setup"/"Altered Size" windows.
  
  — [Automatic Pattern Generation Process for MTM, JTATM (NCSU)](https://jtatm.textiles.ncsu.edu/index.php/JTATM/article/view/2465)
- AccuMark batch processing can import CSV into a defined storage area. The source is about batch parameter tables, so it is unconfirmed for MTM measurements. — [AccuMark WhatsNew (Scribd)](https://www.scribd.com/document/521779837/WhatsNew-PE); AccuMark v16 adds alteration with Multi-Dimensional Grading — [Lectra AccuMark v16 WhatsNew](https://go.lectra.com/rs/448-ANF-726/images/AccuMark-v16.0-WhatsNew_PE-en.pdf)
- Lectra Modaris uses a "dynamic measurement chart". Changing measurement values linked to points instantly alters the pattern pieces. Lectra's "Fashion On Demand" (2025) automates on-demand production "from order reception to production development". — [Lectra](https://www.lectra.com/en/library/solving-the-challenges-of-pattern-development-with-advanced-cad-software); [wallstreet-online / Lectra release](https://www.wallstreet-online.de/nachricht/11062025-lectra-lectra-makes-history-with-fashion-on-demand-fashion-s-first-end-to-end-personalization-offer/2)
- Optitex "Modulate" is a parametric MTM engine that defines "the dimensions designated for alteration". Optitex pattern import needs AAMA/ASTM DXF + .RUL (grading) files. — [Optitex Implementation Guide (Scribd)](https://www.scribd.com/document/492188824/Optitex-Implementation-Guide); [Optitex help – import](https://help.optitex.com/1382687/Content/Optitex_2D/Import_best_practices_for_standard_formats.htm); [Optitex Measurement Charts](https://help.optitex.com/1382687/Content/Optitex_2D/Measurement_Charts.htm)
- Tukatech: TUKAweb MTM takes customer measurements "online, in-store, or through body-scanning solutions", adjusts the base pattern, builds the marker for fabric width and sends the file to the factory. TUKAcad can import or type body-scan measurements, find the closest standard size, show differences, and generate an XML file (G2 listing, secondary). — [Tukatech MTM](https://tukatech.com/news/complete-made-to-measure); [G2 TUKAcad](https://www.g2.com/products/tukacad/discuss)

### Inferences
- What the product should export for MTM: (a) the person's measurement table (named points, units, method, measurement confidence); (b) nearest standard size per garment and the per-measurement delta from it. The delta is what the alteration rules consume. Field names must be mappable to each factory's CAD measurement names, so ship a configurable column-mapping template rather than a fixed schema.
- Body vs garment measurements: CAD alteration usually takes **body** measurements and adds ease inside the rules or the base pattern **[UNVERIFIED as a general rule]**. The product should output body measurements and keep ease and fit preference as separate, explicit fields.
- Typical shirt/kameez MTM inputs **[UNVERIFIED, tailoring practice]**: neck, chest, waist, hip/seat, shoulder width, sleeve length, armhole/bicep, wrist, garment length (kameez length is a style choice, often 38–44 in for men's kameez). Shalwar/trouser inputs: waist, hip, length, bottom/ankle opening, plus thigh, knee, rise and inseam for trousers.

### Gaps
- No public schema for AccuMark MTM, Lectra MTM, Optitex Modulate or Tukatech XML order files. Confirm with vendor support or a factory's CAD operator.
- Assyst/Human Solutions MTM was not researched.
- No source found for vendor-specific ease defaults.

## 3. Building and validating size charts from workforce data

### Takeaway
The established method is: measure a population per ISO 8559-1 definitions → choose key (primary) dimensions, often via PCA → cluster or bivariate-tabulate the sample → set size intervals and percentile ranges → validate with "aggregate loss of fit" / coverage. A "size chart from your workforce" feature is a feasible, well-precedented analytic, using the same methods as the military and national studies below.

### Cited Findings
- Gupta & Gangadhar (2004): PCA to pick key measurements; 11 size charts covered 95% of the population; validated by aggregate loss of fit. — [IJCST, DOI 10.1108/09556220410555641](https://dx.doi.org/10.1108/09556220410555641)
- An Indian men's bottom-wear study surveyed 2,401 men aged 18–29 on 14 dimensions (ISO 8559 measurement). It used PCA + two-step cluster analysis and validated with Euclidean-distance aggregate loss. Six size charts were selected. — [Inderscience](https://inderscience.com/filter.php?aid=109207)
- A New Zealand Defence Force study clustered 3D scan data of 1,003 personnel and compared clustering methods for military clothing size prediction. — [Kolose et al.](https://education.und.edu/research/_files/docs/kolose-cluster.size.prediction.4.military.clothing.pdf)
- Ghanaian children's size charts: PCA chose height, chest and waist as key dimensions, then clustering and percentile-based charts. Another study used ISO 8559 (2017; 2018) protocols for key dimensions, clusters and size intervals. — [Twum PhD 2023, MMU](https://e-space.mmu.ac.uk/633564/1/PhD_Thesis_final_-_Adwoa_T._Twum_2023.pdf); [JHER](https://journals.heran.org/index.php/JHER/article/download/560/497/993)
- The MMU model for turning anthropometric survey data into size charts. — [Emerald, 10.1108/14502190810873821](https://www.emerald.com/insight/content/doi/10.1108/14502190810873821/full/html)

### Inferences
- Feature spec: given N measured employees, output (1) coverage of the factory's existing chart (% fitting each size within tolerance, % outside → MTM); (2) a proposed chart (k sizes per garment from k-means/two-step clustering on primary dimensions, with interval rounding); (3) aggregate-loss comparison of existing vs proposed charts; (4) the size × quantity order summary. Sample sizes in the studies above are 1,000–2,400, so warn that small workforces (<200) give unstable charts.
- ISO 8559-2 (primary/secondary dimensions per garment type) and ISO 8559-3 (developing body measurement tables) are the right standards to cite. ASTM D6240 covers the development of body measurement tables (for men's/women's tables) **[UNVERIFIED: standard text not fetched]**.

### Gaps
- No ISO 8559-2/-3 or ASTM D6240 text was retrieved. Their exact primary-dimension definitions and interval recommendations are unconfirmed.

## 4. Station setup and throughput

### Takeaway
No standards body specifies a photo-capture station. Patents and research give working values: camera at about 1.3 m height, subject 1–1.5 m away for depth cameras (further for RGB full-body), front + side views, consistent lighting, and a plain background. Scanners capture in about 8–10 s per stance and the whole process takes "minutes" per person. Manual tape is called "time-consuming", but one study found scanning slightly *slower* overall. No reliable per-person tape time was found.

### Cited Findings
- Depth-camera patent: camera about 1.3 m above ground, subject 1.0–1.5 m away (accuracy drops if too near or far); side camera at about 0.7 m. — [US 11527026](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/11527026)
- Full-body photo extraction patent: front + side (sometimes 45°) photos, about 10 ft from the phone, front and side under similar lighting. — [US 10321728](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/10321728)
- Image scale depends on both capture distance and body size, so distance must be known or calibrated. Background cropping removes interference. — [arXiv 2404.09301](https://arxiv.org/html/2404.09301v2)
- SizeUK scanners needed "8 to 10 seconds per stance"; the whole process took minutes per person. — [IEEE Spectrum](https://spectrum.ieee.org/sizing-us-up)
- Manual measurement is "time-consuming and challenging to perform within acceptable intra- and inter-individual error margins in large studies". — [PMC5345820](https://pmc.ncbi.nlm.nih.gov/articles/PMC5345820); but 3D laser scanning was "slightly more time consuming but better accepted" than classical anthropometry — [Sci Rep 2016](https://dx.doi.org/10.1038/srep26672)
- Caliper/tape, scanner and digital tape gave "generally compatible" measurements in a law-enforcement anthropometric survey. — [PMC11061802](https://pmc.ncbi.nlm.nih.gov/articles/PMC11061802)

### Inferences
- Recommended station (design proposal, not a sourced standard):
  - Matte, uniform, contrasting background (mid-grey or green).
  - Diffuse, even front lighting with no hard shadows.
  - Fixed tripod at about 1.0–1.3 m, at a fixed 2.5–3.5 m distance for full-body RGB in portrait.
  - Floor footprint markers for front and side poses.
  - An ArUco/ChArUco board or a known-height reference on the background wall for scale and lens calibration.
  - Height entered from a stadiometer as an extra scale anchor.
  - A screened, curtained booth with a same-gender operator.
- Throughput estimate **[UNVERIFIED]**: photo capture is about 30–60 s per person, plus roster lookup and pose coaching, so 40–80 people/hour per station is plausible. A full manual tape set (10–15 points) by a trained tailor is commonly 5–10 min/person (about 6–12/hour). Validate both in a pilot.

### Gaps
- No primary source for manual tape time per person or for photo-station throughput.
- No vendor (3DLOOK/Bodygram) station spec was retrieved. Those products are phone self-capture, not station-based.

## 5. Data/privacy obligations (Pakistan focus)

### Takeaway
As of late 2026, Pakistan still has **no enacted comprehensive personal data protection law**. The Personal Data Protection Bill (2023 draft, also called "Act 2025") has Cabinet approval but has not passed Parliament. Obligations today come from contract, sectoral rules and PECA 2016. The product should still adopt GDPR-style consent and minimisation, because the bill is expected to pass and export buyers (EU brands) expect it.

### Cited Findings
- "As of May 2026, Pakistan has no comprehensive, enacted personal data protection law"; the latest draft was approved by the Federal Cabinet but not passed by Parliament. — [Chambers Data Protection & Privacy 2026 – Pakistan](https://chambers.com/practice-guides/guides/data-protection-privacy-2026/pakistan/law-and-practice)
- Editorials in Oct 2026 still call for enactment ("Pakistan can no longer wait for personal data protection law"). — [Express Tribune](https://tribune.com.pk/story/2625470/pakistan-can-no-longer-wait-for-personal-data-protection-law); [Dawn](https://www.dawn.com/news/2016342)
- MoITT said in Mar 2025 the draft would be finalised in two weeks. By Sept 2025 it told a Senate committee the draft was prepared and in consultation. The Digital Nation Pakistan Bill passed despite objections that the data protection bill was unresolved. — [ARY News](https://arynews.tv/approval-of-personal-data-protection-bill-further-delayed/); [Business Recorder](https://www.brecorder.com/news/amp/40345006)
- Overview of the status and draft contents. — [DLA Piper](https://www.dlapiperdataprotection.com/index.html?t=law&c=PK); [Digital Rights Foundation submission](https://digitalrightsfoundation.pk/wp-content/uploads/2024/09/Final-Submission-to-MoITT-by-DRF_Pakistans-Personal-Data-Protection-Bill.pdf); [GenderIT](https://genderit.org/index.php/articles/between-privacy-and-power-fine-line-pakistans-data-protection-bill)
- Uniform vendors advise collecting size data privately and stating it is used only for fit. — [Lands' End](https://business.landsend.com/articles/employee-uniform-sizing-guide)

### Inferences
- Design defaults:
  - Written/recorded consent per employee, in Urdu and English.
  - Process photos on-device or delete them right after extraction; keep only measurements plus a silhouette or nothing.
  - The employer gets sizes only. Raw measurements stay with the factory, access-controlled.
  - Set a retention period.
  - Women are measured by female operators behind screens, can opt out to self-reported or tape measurement, and are photographed in close-fitting clothing, never undressed.
- Cultural sensitivity around photographing women in Pakistan makes "no photo stored" a selling point, not just compliance **[inference]**.

### Gaps
- No source found on Pakistani labour-law or HR rules about measuring employees, or on women-operator norms in measurement camps (practice is widely assumed, but no source was retrieved).
- The bill's final text on biometric/sensitive data (whether body images count as sensitive) was not verified.

## 6. Shalwar kameez / kurta sizing in Pakistan

### Takeaway
Retail ready-to-wear uses S/M/L/XL **garment-measurement** charts (neck, shoulder, chest, sleeve, length) that vary by brand. Institutional uniforms (government, police, assemblies) are typically **made per person from individual body measurements** taken by the supplier after award, or supplied against a size breakdown from the buyer. No national standard size system for shalwar kameez was found.

### Cited Findings
- Example menswear chart (garment, inches), S/M/L/XL: Neck 15/16/17/18; Shoulder 17.25/18.25/19.25/20.25; Chest (half) 21.5/23/24/25.5; Sleeve 24/25/25.5/27; Kameez length 53/56/58/61 (this length figure looks like it includes shalwar or is mislabelled, so treat it as suspect). — [Alqamees](https://alqamees.com/sizing-guide)
- Chest, shoulder and length vary "meaningfully between brands even within the same labelled size"; shoulder is the most critical fit point. — [Alkaram Studio guide 2026](https://www.alkaramstudio.com/blogs/pages/men-kurta-shalwar-kameez-and-waistcoat-the-complete-stitched-menswear-guide-pakistan-2026)
- Kameez measurement method: shoulder tip to tip across the back; sleeve from shoulder edge to the desired end; length from the neck-shoulder point down over the chest to the desired hem. — [String n Thread](https://www.stringnthread.com/blogs/news/salwar-kameez-measurements-guide)
- Balochistan Assembly: the supplier takes staff body measurements for shalwar kameez. Punjab Police runs annual stitched-uniform procurement (FY2025-26 bidding docs; 2026-27 prequalification). The text of the downloaded bidding doc contains no size chart (likely in scanned annexes). — [Balochistan](https://pabalochistan.gov.pk/storage/6102/Bidding-Documents-for-Procurement-of-Uniform-for-F-Y-2021-22.pdf); [Punjab Police bidding doc](https://punjabpolice.gov.pk/system/files/Tender%20%26%20Bidding%20Document_133.pdf); [Punjab Police prequalification](https://punjabpolice.gov.pk/system/files/Prequalification%20Notice_3.pdf)

### Inferences
- For Pakistani institutional orders, the product's core value is replacing the tailor's measuring tour (per-person measurement card → cutting master). The output should look like a tailor's card: kameez length, chest, waist (daman), hip, shoulder, sleeve, cuff, collar/neck, armhole; shalwar length, paincha (ankle opening), waist/asan. These cards feed manual cutting, not CAD, in most local units **[UNVERIFIED]**.
- For larger exporters and uniform factories with CAD, the size-allocation + order-summary + MTM-delta outputs from Sections 1–2 apply.

### Gaps
- No size charts for police, school or hospital shalwar kameez were found. Pakistani school uniforms are commonly sold in age/numeric sizes by retailers **[UNVERIFIED]**.
- No PSQCA standard for shalwar kameez sizing was found (not searched exhaustively).
- No data on what share of Pakistani uniform factories use CAD MTM vs manual cutting.
