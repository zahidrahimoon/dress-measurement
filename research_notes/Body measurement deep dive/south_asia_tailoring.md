# South Asian (Pakistani/Indian) Tailoring Context for Photo-Based Body Measurement

Research date: 2026-12-15. About 25 tool calls. Most tailoring-practice sources are blogs, retailer guides and app listings, not textbooks or peer-reviewed work. Treat them as practitioner evidence. Claims marked (UNVERIFIED) come from a single non-primary source or from a company's own marketing.

## 1. Standard measurement list, local terms, and how each is taken

### Takeaway
A South Asian tailor's form for a kameez/kurta plus shalwar/salwar usually has 12–16 fields. The core ones are lambai (length), teera (shoulder), chhaati (chest), kamar (waist), hip, baanh/aasteen (sleeve), baazu (bicep), baghal/armhole, gala (neck, plus neck depths), shalwar length, patt (thigh) and mohri/paincha (ankle opening). Several of these are style choices, not body measurements: lengths "to desired hem", mohri, ghera (flare), neck depth. A photo-based system therefore has to output a smaller set of true body dimensions and leave the style fields to the user or tailor.

### Cited Findings
- Punjabi/Hindi measurement terms and landmarks (silai.app guide):
  - chhaati (chest/bust): fullest part of the chest, tape level under the arms and across the back.
  - kamar/lakk (waist): natural waist, found by bending sideways.
  - kulhe/hip: fullest part of the seat.
  - teera/moddha (shoulder): across the back, shoulder bone to shoulder bone.
  - baanh/aasteen (sleeve): shoulder bone over a slightly bent elbow to the wrist bone.
  - baazu (bicep): fullest part of the upper arm.
  - baghal (armhole): around the shoulder joint, over the top and under the arm.
  - lambai (kameez length): side of neck at the shoulder down to the hem.
  - gala: base of the neck, plus front and back neck depths ("aage/piche gale di gehrai").
  - salwar length: from the drawstring waist down the outside of the leg to the ankle bone.
  - patt/jangh (thigh): fullest part of the upper leg.
  - mohri/paincha (ankle opening): circumference of the hem opening.
  - ghera (hem flare): set by the tailor from the style, in metres, and not measured on the body.
  - [silai.app – Punjabi suit measurements](https://silai.app/guides/punjabi-suit-measurements)
- Typical values in the same guide: kameez size equals bust in inches. Bust runs 81 cm (size 32) to 112 cm (size 44), waist 66–97 cm, hip 89–119 cm, kameez length 95–112 cm (37–44 in), salwar length 95–108 cm. Finished mohri, with ease included: churidar 18–22 cm (+8–15 cm gather), plain 25–30 cm, semi-patiala 30–36 cm, patiala 36–41 cm, palazzo/sharara 50 cm and up. The guide says "Give body measurements only; the tailor adds ease for the style you choose." — [silai.app](https://silai.app/guides/punjabi-suit-measurements)
- A Pakistani tailor's site lists 8 kameez-shalwar measurements:
  - shoulder width across the back, tip to tip
  - chest at the fullest part just under the armpits
  - natural waist
  - fullest hip
  - neck at the base where the collar sits, with room for two fingers
  - kameez length from the shoulder to the desired length (knee or below)
  - sleeve from the shoulder to the wrist, arm slightly bent
  - shalwar length from the waist to the desired length
  - The diagram also mentions a "bottom opening". — [JM Tailor – Kameez Shalwar](https://sites.google.com/view/jmtailor/kameez-shalwar)
- Kameez length is measured from the centre of the shoulder, or the shoulder/neck point, straight down to the desired end. — [Utsav Fashion](https://www.utsavfashion.com/blog/how-to/measure-salwar-kameez); [Libaas Studio size guide](https://buildsbyaliyan.github.io/libaas-studio/sizeguide.html)
- Pakistani measurement-book apps store the fields teera, shalwar and paincha, among others. — [Digital Tailor (Google Play)](https://play.google.com/store/apps/details?id=com.darzi.digitaltailor)
- Retail guides say salwar waist is taken at the natural waist or slightly lower, wherever the drawstring is tied. — [Stringnthread](https://www.stringnthread.com/blogs/news/salwar-kameez-measurements-guide)
- Pakistani online stitching services commonly ask for a well-fitted sample garment, either picked up by a rider or measured by the customer, rather than for body measurements. — [Dawn Images](https://images.dawn.com/news/1173797); [Dawn Images](https://images.dawn.com/news/1173783)
- ISO 8559-1:2017 has 122 measurements and ISO 7250-1 has 62, with 25 overlapping. INDIAsize used 121 measurements drawn from ISO 8559, ISO 7250 and NIFT-defined additions: 23 vertical, 13 breadths/depths, 5 arcs, 33 girths, 32 surface distances, 5 hand/foot, 2 other, 7 calculated. — [Anand et al., 3DBODY.TECH 2022](https://proc.3dbody.tech/papers/2022/2238anand.pdf)

### Inferences
- Where tailor practice differs from ISO 8559-1 (based on general knowledge of ISO 8559-1 definitions; confirm against the standard text):
  - **Shoulder/teera:** tailors measure across the back between the shoulder bones, which roughly matches ISO "back shoulder width" (shoulder point to shoulder point over C7). They do not use "shoulder length" (neck point to shoulder point). Some tailors take half of teera.
  - **Sleeve/baanh:** taken from the shoulder bone with the arm slightly bent. This is closest to ISO "arm length" (shoulder point to wrist via the elbow). It is not centre-back-to-wrist.
  - **Kameez length/lambai:** a style length from the high-shoulder (neck) point to a chosen hem. ISO equivalents are neck point to knee or similar, but the target landmark varies by fashion, so the system should report fixed landmarks (HPS-to-waist, HPS-to-hip, HPS-to-knee, HPS-to-ankle) and let the user choose.
  - **Armhole/baghal:** usually a loop around the shoulder joint through the axilla. ISO "armscye girth" is similar, but it depends on the scanner and is notoriously unreliable from 2D photos.
  - **Neck/gala:** taken at the base of the neck, sometimes with a two-finger allowance built in. That makes it a garment measurement, not ISO neck-base girth.
  - **Mohri/paincha, ghera, neck depth:** pure design parameters. Do not predict them from photos.
  - **Shalwar length:** taken from the drawstring waist along the outside of the leg to the ankle bone. This is close to ISO "outside leg length", but from the tie-point rather than the natural waist.
- An MVP field set for Pakistan menswear: kameez length (style), teera, chest, waist (kamar), hip/daman area, sleeve, cuff/wrist, collar/neck, shalwar length, paincha (style), and optionally armhole and thigh. Womenswear adds bicep, front and back neck depth, and dart-related bust point measurements. (Inference from the field lists above.)

### Gaps
- No authoritative Urdu tailoring glossary was found. Several terms vary by region and source:
  - "daman": colloquially the kameez hem or hem circumference (ghera), not the hip.
  - "mori/mohri": used both for the sleeve cuff opening and for the shalwar ankle opening.
  - "bazu": used for sleeve length in some Pakistani shops and for bicep girth in Punjabi guides.
  - These usages could not be confirmed with a citable source. Validate them with 5–10 Pakistani tailors in interviews.
- Did not obtain the ISO 8559-1 text, so the ISO comparison above is inference.

## 2. Ease allowances and acceptable error

### Takeaway
Published ease figures for kameez and kurta are inconsistent and come from hobbyist or practitioner sources:
- Full chest ease ranges from roughly 2–3 in (fitted women's kameez) to roughly 6 in or more (quarter-pattern drafts and loose men's kurta).
- Hip ease is about 2–2.5 in minimum.
- Traditional loose silhouettes are "forgiving of fit", which means the error budget for chest and hip girths is larger than for Western fitted garments.
- Tailors routinely leave 1.5–2 in side-seam allowance so a garment can be let out, which is an explicit way of absorbing measurement error.

### Cited Findings
- Women's kameez full-circumference chest ease: about 2 in slim (cotton/silk), 2.5–3 in regular comfort fit, and 3 in for sheer fabrics. Hip ease at least 2–2.5 in. Leave 1.5–2 in internal allowance on the kameez sides so it can be let out later. — [Boutique AI guide](https://boutiqueai.in/blog/salwar-suit-and-kurti-measurement-guide)
- Quarter-chest drafts:
  - Vani's blog adds about 1.5 in per quarter (about 6 in total) for a close fit, and 2–2.5 in per quarter more for looser fits; it adds about 2 in at the hip. — [Vani's blog](https://artvani-vani.blogspot.com/2010/01/simple-kameez.html)
  - Gazal's blog adds 1–2 in. — [gazals-blog](http://gazals-blog.blogspot.com/2011/08/kameez-with-darts.html)
  - Sudha's draft uses quarter hip + 1 in. — [Sudha's Apparel Patterns](http://exploringdesigns.blogspot.com/2016/08/how-to-make-kameez-pattern.html)
  - These conflict with the Boutique AI figures. Whether the drafts' "+X" is per quarter or per half is ambiguous, so it is unclear whether the 2–3 in figures and the roughly 6 in figure describe the same fit level.
- Men's shirt ease, applied across chest, waist and hip: extreme-slim 3.5 in (9 cm), slim 4.75 in (12 cm), normal 6.25 in (16 cm), loose 7.75 in (20 cm). A men's pattern commonly adds 3–4 in. Total ease for a loose blouse or dress is 5–8 in. — [Search summary of ease references incl. Threads Magazine](https://www.threadsmagazine.com/membership/pdf/260641/T221-FT-Ease-Place.pdf); [Wikipedia – Ease (sewing)](https://en.wikipedia.org/wiki/Ease_(sewing))
  - Note that these figures came via a search summary, and the per-figure sources were not individually verified.
- A retail kurta listing states the garment chest is 6 in more than the labelled size. (UNVERIFIED, single product listing.) — via search results
- Retailers advise sizing up when unsure around the bust or hips, because "it's easier for a tailor to take an outfit in than to let it out". — [Lashkaraa](https://www.lashkaraa.com/blogs/lashkaraa/indian-suit-measurements)
- NIFT's Anand: traditional Indian silhouettes (kurtas, sarees, relaxed men's shirts) were more forgiving of fit than today's fitted styles. — [Forbes India, Sep 2026](https://www.forbesindia.com/article/life/measuing-up-indias-search-for-the-right-fit/2998714/1)
- A salwar kameez study of college girls found that salwar fit complaints were most often "too loose" at the leg, hip and ankle. — [ResearchGate – Salwar Kameez Designing for College Going Girls](https://www.researchgate.net/publication/274889148_SALWAR_KAMEEZ_DESIGNING_FOR_COLLEGE_GOING_GIRLS)

### Inferences
- Error budget for girths:
  - For loose men's shalwar kameez/kurta, with total chest ease of about 6–8 in (15–20 cm), a chest girth error of ±1 in (±2.5 cm) is probably absorbable.
  - For a fitted women's kameez, with ease of 2–3 in, the tolerance is closer to ±0.5–0.75 in (±1.5–2 cm).
  - Side-seam allowances of 1.5–2 in give a further corrective buffer, but only for under-estimates (letting out). Over-estimates are corrected by taking in, which is easier.
- Error budget for linear measurements:
  - Errors on shoulder (teera) and sleeve are less forgiving. Shoulder seams sit at a landmark, so ±1 cm is a reasonable target.
  - Lengths are chosen by the customer, so error there matters less.
- A photo system should be biased slightly toward over-estimating girths rather than under-estimating them. This matches the "easier to take in" norm.

### Gaps
- Found no Pakistani tailoring textbook, TEVTA/NAVTTC curriculum, or peer-reviewed source giving standard ease per garment. Also found no study quantifying how much measurement error tailors tolerate before a fit complaint. Both need primary research, such as tailor interviews or fit trials.

## 3. Pakistani / South Asian anthropometric data and sizing systems

### Takeaway
- India now has a national 3D-scan sizing dataset (INDIAsize): more than 25,000–26,000 people scanned, with 14 male and 13 female size charts released from 2 January 2026.
- Pakistan has no national sizing survey. Only small university theses exist, such as UMT Lahore's MS theses on womenswear (more than 200 women, 2015) and menswear (2016), a doctoral womenswear study, and ergonomics studies on students.
- Pakistani brands use borrowed or perception-based sizes.

### Cited Findings
- INDIAsize (NIFT, Ministry of Textiles) design and size charts:
  - Target more than 25,000 people aged 15–65, by stratified sampling from Census data (age, region, sex, income, rural/urban).
  - Six cities: New Delhi, Chennai, Kolkata, Mumbai, Hyderabad, Shillong.
  - Non-contact 3D whole-body scanning using depth-sensor scanners (three procured), scanning more than 120 points in standing and sitting postures.
  - Followed ISO 8559, ISO 7250 and ISO 20685.
  - Pilots: 379 people scanned, of whom 133 were also manually measured by two trained measurers, to validate scanner accuracy against tape. A further 270-person system pilot.
  - Facial recognition and Aadhaar checks to prevent duplicates.
  - Planned outputs: size charts, drop values, body shape categories, and a "Size identification number".
  - The paper cites projected apparel returns of 30–40%, with poor fit as the main reason.
  - — [Anand et al., 3DBODY.TECH 2022](https://proc.3dbody.tech/papers/2022/2238anand.pdf)
- Results (Forbes India, Sep 2026):
  - More than 26,000 people scanned.
  - 27 charts (14 men, 13 women) under a "National Apparel Sizing Framework".
  - Mass-market charts are free to download. Other size categories cost about 20,000 (currency garbled in the source, presumably INR) per chart.
  - Regional analysis did not produce separate regional body categories.
  - Indian fat distribution differs from Western norms.
  - Brands report 30%+ returns.
  - The IN tag standard is "soon to be finalised".
  - — [Forbes India](https://www.forbesindia.com/article/life/measuing-up-indias-search-for-the-right-fit/2998714/1)
- Other secondary reports on INDIAsize:
  - Charts were shown at Bharat Tex 2025 and available from 2 January 2026.
  - Women show more roundness in the biceps, thighs and calves; men are leaner at the hip, thigh, calf and bicep.
  - The size sets cover about 87% of the population.
  - Some say ₹20,000 per chart for the full set, which conflicts with Forbes India's "free mass-market charts".
  - The Textiles Committee is developing "IN" labels.
  - — [OnlineClothingStudy, Jan 2026](https://www.onlineclothingstudy.com/2026/01/indiasize-body-size-charts-now.html); [Business Standard](https://www.business-standard.com/amp/india-news/one-parameter-less-confusion-india-moves-towards-standard-clothing-sizes-126073000775_1.html); [Onmanorama, Nov 2026](https://www.onmanorama.com/news/business/2026/11/07/goodbye-to-ill-fitting-clothes-india-gets-its-own-clothing-size-chart.html); [NPR, May 2026](https://www.npr.org/2026/05/02/nx-s1-5734003/is-there-a-standard-indian-body)
  - These came via a search summary. The pricing and coverage figures conflict across sources, and nift.ac.in was unreachable for direct confirmation.
- Earlier Indian anthropometric surveys (1963, 1969, 1985) were anthropological, not apparel-focused. A prior commercial survey had a small, non-representative sample. — [Anand et al. 2022](https://proc.3dbody.tech/papers/2022/2238anand.pdf)
- Pakistan, womenswear (UMT Lahore MS thesis, Shawana Khalil, 2015): aimed at a standard size for women aged 18–25. More than 200 women measured, and local western and ethnic brands' size charts reviewed. Neither government nor industry had sponsored anthropometric sizing research. — [UMT eScholar](https://escholar.umt.edu.pk/items/4c17347d-a566-4c02-ad75-83d7f194125f)
- Pakistan, menswear (UMT thesis, 2016): Pakistan lacks a formal size system, and brands follow "sizes based on perception". — [UMT eScholar](https://escholar.umt.edu.pk/items/20e7646e-4216-4c62-b20d-52eb52a3a215)
- Pakistan, doctoral womenswear study, described as the first anthropometric sizing study exclusively of Pakistani women. It argues that local brands rely on international size data that fits South Asian women poorly. Author, year and results were not retrieved. — [UMT eScholar](https://escholar.umt.edu.pk/items/60c7584b-1843-4c4d-bf51-e8ae53298b97)
- Pakistan, ergonomics: 383 university students in Multan measured on 23 dimensions for chair design. — [PMC10641341](https://pmc.ncbi.nlm.nih.gov/articles/PMC10641341). A separate study compared ATM dimensions against Pakistani anthropometry. — [IJST](https://indjst.org/articles/ergonomics-estimation-and-dimensions-of-atm-usage-in-pakistan)

### Inferences
- INDIAsize is the closest population prior for Pakistani bodies, especially the North-region (Delhi) subset, given shared Punjabi and North Indian populations. Buying or licensing the relevant charts could seed priors for a body-shape model.
- No public Pakistani dataset is large enough to train or validate a CV model. The product would need its own tape-measured ground-truth collection in Pakistan.

### Gaps
- No NTU Faisalabad sizing study was found in the searches.
- No mean values from the UMT theses were retrieved (PDFs not parsed).
- INDIAsize's actual dimension tables and scanner brand were not accessed.
- nift.ac.in did not resolve from the fetch tool.

## 4. Existing local and regional products (photo/AI measurement and online tailoring)

### Takeaway
- No Pakistani AI/photo body-measurement startup with visible traction was found.
- Pakistan's "online tailoring" is logistics-led. Riders pick up fabric plus a sample garment, or customers type in tape measurements. Examples are Stitch My Fabric, Darzi Ghar, SEEDO and many OLX tailors.
- Digital tools for Pakistani tailors are offline measurement-book apps.
- In India, Mirrorsize (2-photo, claimed ~1 cm), Binks (YC, CV-based custom clothing), Perfit, The Body Match and Bigthinx/Lyfsize exist. Global players (3DLOOK, Bodygram, Abody, Choozr, Mezer) are also accessible.

### Cited Findings
- Mirrorsize:
  - Founded around 2018; parent Mirrorsize US Inc. (New Jersey), with India R&D in Delhi/Noida.
  - Two photos give measurements and a size recommendation in about 17 s. Works on a ≥2 MP front camera.
  - Claims ~1 cm accuracy and claims it handles loose garments such as salwar kameez. (UNVERIFIED, company claim, no independent study.)
  - Early user: Get Stitched (Delhi boutique). Targets brands and made-to-measure clothiers.
  - App reviews report "too far/not far enough" positioning glitches.
  - — [YourStory 2019](https://yourstory.com/2019/01/say-bye-ill-fitting-clothes-with-mirrorsize); [App Store](https://apps.apple.com/us/app/mirrorsize/id1436267533); [Mirrorsize About](https://www.mirrorsize.com/about-us); [Retail4Growth](https://www.retail4growth.com/products/mirrorsize-india-launches-3d-body-scanning-tech-4381)
- Binks: YC-backed Indian custom clothing startup using computer vision for body measurements combined with questionnaire answers to customise patterns. Funding not found. — [TechCrunch](https://techcrunch.com/?p=1868421)
- Perfit Fashion (Kerala-origin): 3D body scanning for fashion and healthcare. Undisclosed seed round from Unicorn India Ventures. — [Apparel Resources](https://apparelresources.com/technology-news/retail-tech/indian-fashion-tech-startup-perfit-fashion-raises-seed-funding/)
- The Body Match (Chennai): AI and 3D modelling to cut e-commerce returns. — [YourStory 2025](https://yourstory.com/2025/04/chennai-startup-recuding-apparel-return-rate-with-ai-the-body-match)
- Bigthinx Lyfsize: 2 smartphone photos give 44 measurements. The company's country was not confirmed as Indian. — [CB Insights](https://www.cbinsights.com/investor/bigthinx)
- Bodygram (not Indian) reportedly raised $17M. — [Dealroom](https://app.dealroom.co/companies/bodygram)
- Other AI scanning apps (global):
  - 3DLOOK Mobile Tailor: more than 85 measurements in under 60 s, aimed at tailors. — [3DLOOK](https://3dlook.ai/mobile-tailor/)
  - Abody.ai: more than 20 measurements from a ~25 s scan. — [Abody](https://www.abody.ai/)
  - Choozr: 2 selfies, front and side. — [Choozr](https://choozr.ai/)
  - Mezer: CV-based scan. — [Google Play](https://play.google.com/store/apps/details?id=com.mezerme.mezer&hl=en_US)
- Indian on-demand tailoring services (not CV): Urban Tailor (women's on-demand tailoring, seed funded by ex-Myntra executives) and TailoreMade. — [Inc42](https://inc42.com/startups/urbantailor-raises-seed-fund); [YourStory](https://yourstory.com/2017/08/tailoremade-statup-app-tailoring-service)
- Indian tailor-side SaaS: silai.app (measurement forms and guides) and Boutique AI (boutique management). — [silai.app](https://silai.app/guides/measurement-form); [boutiqueai.in](https://boutiqueai.in/blog/salwar-suit-and-kurti-measurement-guide)
- Pakistan:
  - Stitch My Fabric (Karachi, ~2015, Zahir Rahimtoola): online stitching of lawn, free fabric pickup within Pakistan, targets overseas buyers. — [Express Tribune](https://tribune.com.pk/story/951816/entertainment); [Dawn Images](https://images.dawn.com/news/1173797)
  - Darzi Ghar: home pickup/drop, customer sends measurements. — [Gust](https://gust.com/companies/darzi-ghar)
  - SEEDO: women's online tailoring app launched during the 2020 lockdown. — [BOL News](https://www.bolnews.com/technology/2020/04/seedo-provides-online-tailoring-service-during-lockdown-for-women/amp)
  - ClickToStitch (Clickaramat Pvt Ltd). — [Gust](https://gust.com/companies/clicktostitch)
  - Tailor App (Pakistani developer): offline customer-measurement storage. — [Google Play](https://play.google.com/store/apps/details?id=com.tailorapp.mhpartner&hl=en_US)
  - Digital Tailor (darzi): stores teera, shalwar, paincha and similar fields. — [Google Play](https://play.google.com/store/apps/details?id=com.darzi.digitaltailor)
  - The current operating status of the 2015–2020 Pakistani services is unverified.
- Many brick-and-mortar tailors list on OLX in Karachi and Lahore. — [OLX Pakistan tailor services](https://www.olx.com.pk/tailor-services_c707008)

### Inferences
- The Pakistani gap is real. The incumbent workflow is "send a sample garment" or "measure yourself with a tape". A photo-based system would compete mainly with the sample-garment habit.
- A credible wedge is a B2B2C integration: a tailor measurement-book app with photo capture, or unstitched brands offering "stitching with photo measurements".
- Mirrorsize's claim to handle salwar kameez suggests that loose clothing during capture is a known regional problem. Pakistani users, especially women, may refuse tight clothing for photos. Privacy and cultural acceptability are likely adoption blockers. (Inference, not sourced.)

### Gaps
- Could not find pricing, traction or accuracy data for any Pakistani player.
- "Tailorbird" and "Fitsize" did not appear in searches. Their existence and details are unverified.
- No TechJuice/Dawn coverage of a 2024–2026 Pakistani AI tailoring startup was found. This does not prove none exists; a targeted check of TechJuice, Invest2Innovate and NIC incubator listings is recommended.

## 5. Market: Pakistan's unstitched fabric and custom tailoring market

### Takeaway
Unstitched fabric dominates Pakistani women's wear: more than two-thirds of lawn sales are unstitched, so most garments pass through a darzi. Reliable market-size figures don't exist. Estimates for the lawn market range from Rs50bn to Rs400bn, and leading brand revenues are about Rs10–25bn each (2023).

### Cited Findings
- More than two-thirds of the lawn market is unstitched suits. — [Dawn](https://www.dawn.com/news/1684337)
- Lawn market estimates: Edbiz Consulting put it at no less than Rs50bn per year. Other stakeholders put it at Rs400bn, which a Karachi trader disputed and an analyst called conservative. About 700 million metres of lawn is bought annually. The figures come from different years and conflict. — [Dawn](https://www.dawn.com/news/1684337); [Dawn Images](https://images.dawn.com/news/1189920)
- 2023 revenues: Gul Ahmed over Rs25bn, Khaadi Rs16bn, Sapphire Rs10bn. Khaadi's CEO cited "unparalleled demand" for unstitched. — [Dawn](https://www.dawn.com/news/1684337) (via search summary; exact article attribution not re-verified)
- Women traditionally buy unstitched fabric and take it to a tailor, a process described as "hassle-ridden". — [Scribd report](https://www.scribd.com/document/323128257/Report)
- Mordor Intelligence's USD 1.15bn (2025) figure is for Pakistan home textiles, not apparel. Do not use it. — [Mordor Intelligence](https://www.mordorintelligence.com/industry-reports/pakistan-home-textiles-market)

### Inferences
- The addressable behaviour is large: most Pakistani women's outfits, and many men's shalwar kameez, are custom-stitched. Monetisation would come from brands (unstitched plus stitching add-on), tailors, and diaspora customers.

### Gaps
- No credible estimate was found for:
  - the number of tailors in Pakistan
  - average stitching prices
  - the custom tailoring services market value
  - the diaspora online-stitching volume
- No credible 2025–2026 lawn or unstitched market report was found.
