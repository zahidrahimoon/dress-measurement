# Problem Statement: Photo-Based Measuring and Sizing for Garment and Uniform Factories

**Project:** dress-computervision | **Version:** v0.4 | **Date:** 2026-12-15
**Changes from v0.3:** the customer is now garment and uniform **factories and suppliers** (B2B, installed at the factory or the client's site), not individual tailors. The new framing draws on `BUSINESS_CASE.md`. The technical findings are in `RESEARCH_REPORT.md`; the working proof of concept is in `poc/` and `app/`.

## 1. Background
- **Volumes:** Pakistan's police forces, motorway police (NHMP), PIA, provincial assemblies, banks, hospitals and security companies buy hundreds of thousands of uniforms every year. Punjab Police alone plans more than 253,000 uniforms for about Rs2bn, roughly Rs7,900 per uniform.
- **Who carries the fit risk:** tenders push it onto the supplier. The winning bidder measures the staff, and must replace or alter rejected garments at its own cost.
- **How measuring is done today:** tailors tour police lines and offices with tapes, or staff try on sample sizes. Both are slow, vary from tailor to tailor, and are recorded on paper.
- **Documented failures:** in 2017 "most officials could not fit into" the new Punjab Police uniform, and distribution was delayed. Police Lines keep tailors busy altering issued sizes.

## 2. Problem
Uniform suppliers and garment factories lack a fast, affordable and auditable way to measure a whole workforce. The same tool should also turn those measurements into what production needs:
- a size per person from the factory's own size chart;
- a list of who needs made-to-measure;
- a size-by-quantity cut plan;
- a card per person for the cutting room.

The tools on the market do not fit this buyer:
- **Foreign phone apps** (3DLOOK, Mirrorsize, Esenca, Bodygram) charge in USD, about Rs465–1,400 per scan, on one-year contracts. None has local support. None offers offline camp mode, roster import or cut-plan export.
- **Booth scanners** cost $4k–60k and are fixed, not portable.

No Pakistani competitor or deployment was found.

## 3. Customers and use cases (ranked beachhead)
| Rank | Customer | Use case | What they buy |
|---|---|---|---|
| 1 | Pre-qualified police and law-enforcement uniform suppliers (Punjab Police, Customs, Sindh Police) | Ready-stitched graded supply | Size tariff from a measured sample, a size per officer, fewer free remakes |
| 2 | Cutting-and-stitching contractors (NHMP, PIA, assemblies) | Measure every person at a camp | Per-person measurements and tailor cards at camp speed |
| 3 | Corporate and airline uniform rollouts (banks, hospitals, security firms, PIA crew) | Fitting days, then measurement links for new hires | Station plus dashboard |
| 4 | Sialkot custom teamwear and leather exporters | Remote measurements from overseas clients | Self-capture link (later) |
| — | Export bulk factories, retail brands | Graded production / e-commerce | Not targets for now |

**Buyer:** the supplier's owner or head of production, because the supplier pays for every misfit.

## 4. Objective
A portable **measuring station** plus an **Android app (React Native)**. The station is a phone on a tripod, a backdrop, floor marks and a height board. Together they:
1. import the client's roster: employee ID, name, department, sex, height, weight;
2. measure each person from a front and a side photo plus height (and weight) in about 1–2 minutes (to be confirmed in the pilot), with consent recorded and no photos stored;
3. give 15 tailoring body measurements with confidence flags;
4. allocate a size from the factory's chart, or flag the person for made-to-measure;
5. produce a cut plan by size and by department, tailor cards, and a CSV export for production or made-to-measure software (Gerber, Lectra, Optitex, Tukatech);
6. later: build a "size chart from your workforce" study, and a self-capture link for remote staff.

## 5. Outputs
**Per person:**
- The 15 body measurements, unchanged from v0.3: height, kameez length, shoulder (teera), sleeve, chest, waist, hip, neck, armhole, bicep, wrist, shalwar length, inseam, thigh and ankle.
- Each measurement has a tolerance tier (tight or standard) and a confidence level. Neck and armhole are always flagged "tape by hand".
- Size, nearest standard size, and the difference in cm from it on each controlling measurement.

**Per order:**
- Counts by size, with a spare allowance for exchanges.
- Size counts by department.
- The list of people who need made-to-measure.
- People still to measure.
- Printable tailor cards.
- A CSV with consent time, size, nearest size, differences, every measurement and notes.

Style fields (paincha, ghera, hem, neck depth) and ease stay outside the model, in editable tables.

## 6. Installation and capture
- **Portable kit, set up in a room within an hour:**
  - a mid-range Android phone on a tripod at 1.0–1.3 m height, 2.5–3.5 m from the person;
  - a matte backdrop that contrasts with clothing, and diffuse front light;
  - floor marks for the front and side poses;
  - a height board (stadiometer) and a calibration board;
  - a curtained booth with a same-gender operator.
- **Capture:** fitted clothing (vest and trousers, or a kameez tightened with a belt) and an A-pose. The app checks the phone is level and retakes automatically.
- **Processing:** on the phone itself; no server, laptop or internet needed. A laptop server version (`poc/`) also exists.

## 7. Privacy and consent (product features, not overhead)
Pakistan has no enacted data protection law yet (the bill has Cabinet approval but has not passed Parliament), so the defaults are GDPR-style:
- consent per person in Urdu and English, recorded with a time;
- photos processed in memory and discarded;
- the employer sees sizes; the supplier keeps raw measurements under access control, with a stated retention period;
- any reuse of the data for sizing studies needs separate opt-in consent;
- female operators measure women, and anyone can opt out to a tape.

## 8. Licence rule
The shipped product uses only parts whose code, weights and training data all allow commercial use.
- **Proof of concept today:** MoveNet and DeepLabV3 on LiteRT (Apache-2.0), plus ANSUR II priors.
- **Research only:** SMPL, BodyM, BEDLAM, Sapiens.
- **Needs legal review:** SAM 3D Body.

## 9. Key challenges
1. **Field accuracy:** the system is uncalibrated, Pakistani bodies are missing from published training data, girths under a loose kameez are unproven, and neck and armhole have no image evidence.
2. **Thin evidence for return on investment:** no public remake rate, tailor day rate or camp cost exists for Pakistan. Supplier interviews must supply them.
3. **Women's acceptance:** whether women will agree to be photographed.
4. **Procurement timing:** tenders are annual.
5. **Channel concentration:** a few suppliers dominate.
6. **Foreign competition:** an entrant could cut PKR prices.

## 10. Pilot and success criteria
**Pilot:**
- One live order of 150–300 people at one supplier.
- 50–80 of them also tape-measured by two tailors.
- Neck and armhole taped for everyone.
- Calibration fitted on the first taped half and tested on the second.

| Metric | Pass bar (agree with the customer) |
|---|---|
| Station size vs size kept after try-on | ≥ 85% exact, ≥ 97% within one size |
| Alteration and remake rate, 30 days after delivery, vs the supplier's previous order | ≥ 30% fewer (baseline collected first) |
| Throughput | ≥ 40 people per hour per station; at least 3× a tailor |
| Accuracy vs tape, fitted clothing (mean absolute error) | Lengths and shoulder ≤ 1.5 cm; chest, waist and hip ≤ 2.5 cm |
| Cut-plan accuracy | Each size bucket within ±5 percentage points of the final distribution |
| Opt-out rate | < 10% for men; reported separately for women |
| Time from end of camp to cut plan | Same day |

Technical targets per measurement are unchanged from v0.3: a tight tier ≤ 1–1.5 cm, standard lengths ≤ 2 cm, girths ≤ 3 cm, each judged at P90 per measurement.

## 11. Business model (proposals to test in interviews; all assumptions)
| Item | Price |
|---|---|
| Pilot | Free, or Rs25k |
| Camp measuring | Rs150 per person, minimum Rs30k per order |
| Station licence | Rs35–50k per month, including 500 people |
| Station kit | Rs80–150k, at cost |
| CAD/MTM mapping | Rs50–100k one-off |
| Size chart from workforce data | Rs150–300k per study |

At Rs150 per person, the fee is under 2% of a Rs7,900 uniform. It pays for itself if it prevents one remake in about 53 people.

## 12. Out of scope (v1)
- Retail and e-commerce size recommendation.
- Measuring a garment laid flat.
- Automatic pattern generation.
- Several people in one photo.

## 13. Open questions (to answer in ~10 supplier interviews and the pilot)
1. What are the real remake and alteration rates, tailor day rates and measurement-camp costs?
2. How long does one person take by tape, and how long at the station?
3. What share of a workforce falls outside standard sizes?
4. Will suppliers pay per person, or treat measuring as overhead?
5. How do women staff accept being photographed, with a female operator and no photo storage?
6. What error does a loose or tightened kameez add to waist and hip?

## 14. Deliverables and status
| # | Deliverable | Status |
|---|---|---|
| 1 | Technical research (`RESEARCH_REPORT.md`) | Done |
| 2 | Market and go-to-market research (`BUSINESS_CASE.md`) | Done |
| 3 | Proof-of-concept server: measuring, sizing, orders, roster, cut plan, tailor cards, CSV (`poc/`) | Done, uncalibrated, 14 tests passing |
| 4 | Android app in React Native that runs fully on the phone (no server, no internet permission): measuring, sizing, orders, roster, cut plan, tailor cards, CSV (`app/`, `DressMeasure-poc.apk`) | Built; matches the Python reference within 0.5 cm in tests; not yet run on a real phone |
| 5 | Supplier interviews (about 10) | Next |
| 6 | Pilot with calibration on one live order | After interviews |
| 7 | Offline camp mode, Urdu interface, workforce size-chart study | Roadmap |
