# Bulk uniform sizing workflow and what a factory needs as output

Research date: 2026-12-16. About 20 tool calls. This file adds to `research_notes/Factory measurement market/factory_workflow.md` and `reports/Factory measurement market.md` and does not repeat them: Arrow SizeUp, the Balochistan and FBR pre-bid clauses, the CAD MTM mechanics, the 3DLOOK/Mirrorsize pricing and the Lahore police 2017 misfit are covered there.

Most public sources on uniform programmes are vendor marketing. Hard figures (throughput, exchange rates, spare percentages) are rare. Each figure below is labelled with its evidence type. Several DLA and PPRA documents returned 403 or redirected (listed under Gaps).

## 1. How suppliers collect sizes today for orders of hundreds to thousands of people

### Takeaway
There are four methods. (a) Try-on "fit-line" events with a full size run. (b) Supplier tape teams after the award, which is the Pakistan government norm. (c) The buyer supplies a size-by-quantity list from HR or a self-report. (d) Digital self-entry or photo tools. Per-person time on try-on is about 15 min in planning guides. One real event fitted about 270 to 550 people a day with a multi-tent setup. No source gives people per hour per measurer for tape teams.

### Cited Findings
- Augusta University "Fit-Line" (US, 2016-era archive): 268 employees on day 1 and nearly 550 on day 2, so over 800 in two days, of a 7-day try-on event. It used portable fitting tents, mirrors and pop-up dressing rooms on every wall. Staff count and time per person are not given. — [Jagwire, Augusta University](https://jagwire.augusta.edu/archives/46799)
- Planning guidance: "Set a clear timeline (e.g., 15 minutes per person) and utilize department supervisors". Schedule groups by shift, department or location. — search snippet from uniform-vendor planning guides ([All Seasons Uniforms](https://www.allseasonsuniforms.com/blog/team-fit-session-uniform-sizing-checklist); [Cintas newsroom 2026](https://www.cintas.com/about/newsroom/details/why-employee-choice-matters-in-uniform-programs)). The figure is a guideline, not a measurement.
- FBR Customs, Digital Enforcement Stations uniform RFB (2026): 3,304 complete uniforms, delivered to Islamabad, Multan and Karachi within 120 days of award. "The required sizes of all components of uniforms with quantity" and "site wise distribution, sizes with quantities" are conveyed by the purchaser "before or at the time of signing of contract". So in this FBR model the **buyer** supplies the size list, not the supplier. Quantities may be cut by up to 15%. Specs follow Customs General Order No. 01 of 2022. — [FBR RFB, DES uniforms](https://download1.fbr.gov.pk/Tenders/2026461145423959RFB-Uniforms-DESDesignandAccessoriesofUniform.pdf)
- Punjab Police stitched-uniform bidding document (No. 133, FY2025-26): the 20-page text has **no clause on sizes, measurement or fitting**. It covers quantity variation "as per PPR-2014", packing, and a packing list "identifying contents of each package". Sizing is handled outside the bid document. — [Punjab Police bidding doc 133](https://punjabpolice.gov.pk/system/files/Tender%20%26%20Bidding%20Document_133.pdf)
- Digital self-entry: Bodi.Me Size-Me has wearers enter "a few simple inputs" on mobile, with no photos needed. It claims >1.5M recommendations, >100,000 wearers supported in 2025, and >95% engagement (vendor marketing). — [PCIAW article promoting Bodi.Me](https://pciaw.org/how-to-equip-10000-troops-with-the-right-uniform-size/)
- 3DLOOK describes fitting sessions with "hundreds of end-wearers measured one by one" as "time-consuming for everyone involved" (vendor). — [3DLOOK Uniform Pro](https://3dlook.me/blog/introducing-uniform-pro/)

### Inferences
- Pakistan has two procurement patterns, and the product must serve both. In **pattern A** (Balochistan Assembly, NHMP-type cutting/stitching contracts) the supplier measures every person after the award, so the output is a per-person card. In **pattern B** (FBR, likely Punjab Police) the buyer gives a size × quantity list at contract signing. In pattern B the factory does not control measuring, so the pitch is either to the buyer's HR/logistics wing or to the supplier as a "we'll produce the size list for you" service.
- Using the 15 min/person try-on guideline, 1,000 people need about 250 fitter-hours. That is about 4 fitters for 8 working days. A 1–2 min photo capture at a single station is the comparison point (estimate, not measured).

### Gaps
- No source gives tape-team size, days on site or people per hour per measurer for Pakistani suppliers. Ask 2–3 suppliers directly.
- The NHMP PPRA tender PDFs (ppra.org.pk/doc/...) now redirect to ppra.gov.pk and could not be read.

## 2. What the factory needs from measuring (outputs) and how it flows into production

### Takeaway
The factory's planning input is a **garment × size × quantity matrix**, often split per delivery site. It is turned into a size ratio for cut-order planning, plus a 2–5% excess-cut allowance, and markers are built per ratio. Per-person outputs (name lists, packing lists) matter for distribution. Specials or MTM are handled as a separate exception list. Public sources did not document per-person name labelling for uniforms.

### Cited Findings
- Size ratio to cut quantity: sum the ratio parts and divide the order quantity by that sum. Worked example: 10,000 pcs at S:M:L:XL = 1:2:2:1. Rounding in a colour-and-size breakdown gave 10,006. — [Online Clothing Study](https://www.onlineclothingstudy.com/2013/05/how-to-calculate-size-wise-cut-quantity.html); [OCS cut order planning](https://onlineclothingstudy.com/2021/03/cut-order-planning-making-economical.html)
- Excess cutting: exporters typically cut about 2–5% over the order quantity, depending on fabric and processes. The merchandiser sets it. A 3/5/7% figure is also cited for covering defects and size mismatches. A cut-to-ship ratio near 98% is "very good". — [OCS cut-to-ship](https://onlineclothingstudy.com/2013/10/what-is-cut-to-ship-ratio-in-apparel.html); [Apparel Resources](https://apparelresources.com/?p=57341) (industry blogs, rules of thumb)
- Tenders want site-wise distribution as well as size-wise quantities ("site wise distribution, sizes with quantities"). — [FBR RFB](https://download1.fbr.gov.pk/Tenders/2026461145423959RFB-Uniforms-DESDesignandAccessoriesofUniform.pdf)
- Packing list per package is a required delivery document (Punjab Police). — [Punjab Police doc 133](https://punjabpolice.gov.pk/system/files/Tender%20%26%20Bidding%20Document_133.pdf)
- Digital sizing vendors sell three outputs: individual size recommendations, "predict the right quantity of each size before production" (a size forecast), and allocation guidance during distribution (vendor marketing). — [PCIAW/Bodi.Me](https://pciaw.org/how-to-equip-10000-troops-with-the-right-uniform-size/)
- US military: a DLA records schedule describes a Military Clothing Database used to "forecast future clothing needs", holding uniform sizes and body measurements for recruit inventories. — [National Archives schedule N1-361-06-001](https://www.archives.gov/records-mgmt/rcs/schedules/departments/department-of-defense/defense-agencies/rg-0361/n1-361-06-001_sf115.pdf)

### Inferences
Output set the app should produce. This is a design proposal grounded in the findings above:
1. **Order matrix:** garment × size × quantity, with sub-totals per site/department and per gender. This is the tender's "sizes with quantities" annex.
2. **Size ratio + cut plan:** ratio per garment, with a configurable excess-cut % (default 3%) and an optional spare/buffer % for new joiners.
3. **Exceptions list:** people outside the chart or with large secondary-dimension residuals, flagged MTM or alteration, with their measurements.
4. **Per-person list:** employee ID, name, department, site, size per garment. Used for bundling, labels and sign-off on distribution.
5. **Packing list per site/box.**
6. **Measurement export (CSV/XLSX):** for CAD MTM (see the earlier note) or for manual cutting masters.

### Gaps
- No public source on spare/buffer percentages for uniform contracts (as distinct from excess cutting). The DTIC report ADA296095 analyses a "10% tariff size variance" but was not read.
- No source on per-person name labels or bundle tags in uniform programmes.
- ERP integration practice (which ERPs Pakistani uniform makers use) was not found.

## 3. Size charts, grading and fit options in uniform contracts

### Takeaway
Military systems use many sizes. Adjective sizes (5–6) are for fit-tolerant items, numeric sizes (one per inch) for fit-critical items, and US Army coats come in 70 sizes, with 5 length models. Corporate programmes use far fewer sizes. Pakistani tenders reference a spec document (e.g. Customs General Order 01/2022) for design and fabric. No size chart appeared in any tender text read.

### Cited Findings
- US Army TM 10-227 (older doctrine; check the edition):
  - Adjective sizes: "five or six sizes" for less fit-critical items. Example: Large undershirt for a 42–44 in chest.
  - Numeric sizes: "one size for each inch of body measurement".
  - "Uniform coats are available in 70 separate sizes".
  - Five length models: XS, S, R, L, XL.
  - Drop (chest − waist) "normally ranges from four to seven inches".
  - Special-measurement clothing goes to people who cannot be fitted by altering tariff sizes.
  
  — [TM 10-227 sec. 1-4](https://clothingandindividualequipment.tpub.com/TM-10-227/css/TM-10-227_9.htm)
- DLA counts: 140 sizes of combat boots and 155 sizes in the Airman Battle Uniform. It manages >50,000 line items once sizes are counted, and holds about $44M of inventory at 8 recruit training centres. — [DLA Clothing & Textiles](https://www.dla.mil/TroopSupport/ClothingandTextiles/)
- A 1993 DLA study (DMRD 903 size reduction) notes that DoD carries many more sizes per article than private industry (dated). — [DTIC ADA265051](https://apps.dtic.mil/sti/pdfs/ADA265051.pdf)
- A 2022 DLA Navy brief reports that a handful of core sizes account for roughly 79–90% of demand per item. Taken from a search snippet; the PDF returned 403, so this is unverified. — [DLA Navy brief 2022](https://www.dla.mil/Portals/104/Documents/TroopSupport/CloTex/2022%20JAPBI/05%20Revised%20JAPBI%202022%20Navy%20Brief%20(FINAL).pdf)
- FBR Customs uniform specs follow Customs General Order No. 01 of 2022 (design, insignia, accessories). Sizes come separately at contract signing. — [FBR RFB](https://download1.fbr.gov.pk/Tenders/2026461145423959RFB-Uniforms-DESDesignandAccessoriesofUniform.pdf)

### Inferences
- The app's size-chart model needs a **girth size plus a length model** (e.g. 40R and 40L), not just S/M/L. It also needs a "drop" or fit type (regular/slim/athletic) as a second axis, because military and police jackets and trousers grade this way.
- If 79–90% of demand falls in a few core sizes, the commercial value lies in getting the tails right: the exceptions list and the ratio of edge sizes. That is where overstock and remakes happen.

### Gaps
- No Pakistan police/army size chart or tariff was found in public text. It is likely in annexes, General Orders, or with the Central Police Stores. Ask a supplier for a sample size annex.
- Fit-preference handling (regular vs slim) in corporate bulk orders is undocumented beyond vendor guides.

## 4. What goes wrong today (quantified where possible)

### Takeaway
Every hard figure is vendor-reported. Uniform return rates of about 15% fell to about 5% with digital sizing (Bodi.Me, no client named). 3DLOOK reports 67% fewer returns for Burlington Medical (in the earlier note). Suppliers' exchange policies show that wrong-size exchanges are routine and windows are short (10 working days to 30 days). Custom-branded items are often non-returnable.

### Cited Findings
- "Return rates in some uniform applications" went from about 15% to 5% (vendor marketing, no methodology). — [PCIAW/Bodi.Me](https://pciaw.org/how-to-equip-10000-troops-with-the-right-uniform-size/)
- Exchange policies: an NZ council uniform store accepts exchanges only within 10 working days of the order. A UK supplier allows 30 days. Logo-printed workwear in the wrong size cannot be returned unless the supplier caused the error. One supplier redoes wrong-size custom orders at a 75% discount. — [Auckland Transport uniforms](https://uniforms.at.govt.nz/pages/returns-exchanges); [Perry Uniform](https://www.perryuniform.co.uk/how-to-return); [Droppe help](https://help.droppe.com/en/article/what-if-the-size-isnt-right-for-an-item-i-received-12get8w/); [Ultimate](https://knowledge.beultimate.com/knowledge/what-if-i-have-a-problem-with-the-sizing-of-my-apparel)
- US Coast Guard (2024–25): shortages of specific uniform items (blue windbreaker, dress pants) show size-level stock-outs in a large programme. — [MyCG](https://www.mycg.uscg.mil/News/Article/4284583/coast-guard-uniform-blue-windbreaker-and-dress-pants-in-short-supply/)
- Tender quantity variation (Punjab Police "as per PPR-2014"; FBR up to −15%; FBR Lahore airport customs "increase or decrease ... according to the available budget"). Totals can shift after sizing, so size ratios must be re-scalable. — [Punjab Police doc 133](https://punjabpolice.gov.pk/system/files/Tender%20%26%20Bidding%20Document_133.pdf); [FBR RFB](https://download1.fbr.gov.pk/Tenders/2026461145423959RFB-Uniforms-DESDesignandAccessoriesofUniform.pdf); [FBR Lahore airport notice](https://download1.fbr.gov.pk/Tenders/2025112415112111462TenderNoticeAirportLahore22.12.2025.pdf)

### Inferences
- Pitch metrics for a pilot: remake/alteration rate per 100 people, the share of people needing a second size, and leftover pieces per size after distribution. None is published for Pakistan, so the pilot must measure the baseline.

### Gaps
- No independent figure for exchange rate, alteration cost, or leftover stock in uniform programmes. No Pakistan figure at all.

## 5. Who operates measuring and what training they have

### Takeaway
At try-on events, supplier staff and department supervisors run the sessions. In Pakistan, government tenders assign measuring to the supplier, who in practice sends tailors or cutting masters (the earlier note; no Pakistani source on staffing or training). No public training standard exists for uniform measurers.

### Cited Findings
- Guides recommend using "department supervisors" to run fit sessions and a supervisor at each session. — [All Seasons Uniforms](https://www.allseasonsuniforms.com/blog/team-fit-session-uniform-sizing-checklist)
- Supplier responsibility for body measurements in Pakistani contracts: see the Balochistan clause in the earlier note.

### Inferences
- The app's operator is likely a merchandiser or junior tailor at the supplier, or a client HR or admin clerk in the FBR-style model. The UI should therefore need no tailoring knowledge: roster in, photos, auto-size out.

### Gaps
- No data on the training, pay or day rate of measurers in Pakistan.

## 6. Pakistan specifics: suppliers, tenders, order sizes

### Takeaway
Order sizes run from hundreds (FBR collectorate notices of 400–800 pieces per item) to thousands (FBR DES 3,304 complete uniforms) and to 250k-scale police programmes (earlier report). Punjab Police uses prequalified domestic OEMs. Public supplier profiles advertise "custom measurement production" but give no process detail.

### Cited Findings
- FBR Customs House Karachi notice lists per-item quantities such as 800 pcs and 400 pcs. Islamabad enforcement evaluates item-wise for male and female staff. — [FBR Karachi notice](https://download1.fbr.gov.pk/Tenders/2025641464047769TenderNoticeCustomHouseKarachi25.06.2025.pdf); [FBR Islamabad enforcement](https://download1.fbr.gov.pk/Tenders/2025111012112354212TenderNoticeCOCEnforcementIslamabad27.11.2025.pdf)
- FBR DES: 3,304 complete uniforms, 120-day delivery, 3 cities. — [FBR RFB](https://download1.fbr.gov.pk/Tenders/2026461145423959RFB-Uniforms-DESDesignandAccessoriesofUniform.pdf)
- Punjab Police prequalification for stitched uniform 2026-27 is open to domestic OEMs and state-owned enterprises. — [Punjab Police PQ](https://punjabpolice.gov.pk/system/files/Prequalification%20of%20Stitched%20Uniform.pdf)
- A trade-portal listing for an institutional supplier advertises "custom measurement production, consistent size standardization" and large government orders (marketing). — [Pakistan Trade Portal](https://pakistantradeportal.gov.pk/product/tactical-defense-institutional-uniform-supply-solutions-6549)
- Master Textile Mills exhibits at Intersec Dubai, a security and uniform fabric show (a fabric and uniform supplier). — [Intersec exhibitor page](https://intersec.ae.messefrankfurt.com/dubai/en/exhibitor-search/exhibitor-search.detail.html/master-textile-mills-ltd.html)
- Directories of Pakistani uniform suppliers. — [Fibre2Fashion](https://www.fibre2fashion.com/garments/pakistan-uniforms-suppliers-p365-c126)

### Inferences
- A 120-day delivery window with sizes fixed at contract signing means measuring has to finish in the first 2–3 weeks. Speed of turning a roster into a size matrix is a real constraint the product addresses.

### Gaps
- No named Pakistani supplier publicly describes its measuring process. Pakistani school and corporate uniform sizing was not found (likely age sizes or S–XL retail charts).
- Army procurement goes through MoDP and DGP and is not public in detail.
