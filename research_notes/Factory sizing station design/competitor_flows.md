# Competitor workflows and screens for B2B uniform / mass sizing

Research date: 2026-12-16. Budget: about 20 tool calls. This file adds workflow and screen detail beyond `Factory measurement market/competitors_pricing.md`, which already covers prices, Mirrorsize MS Uniform features, the Esenca headline stats, the 3DLOOK XpertFit/ASI basics, and booth scanner prices. Almost every number here is a **vendor claim** unless it is marked independent. Pages that could not be read: sizer.me (SSL error), mediapost (403), and the 3DLOOK Uniform Pro blog (404 after redirect). Not researched for lack of budget: MTailor B2B, Fit:Match, Tailor4Less, Nettelo, Presize, Fit Freedom, TC2 army deployments, and South Asian equivalents beyond Mirrorsize.

## 1. End-to-end flow per product (users, screens, linking, outputs)

### Takeaway
Every phone-photo vendor uses the same basic pipeline:
1. The admin (HR or the uniform maker) sets up the organisation, with roles, garment rules and a size chart.
2. Each wearer receives a personal link by SMS, email or QR code.
3. The wearer self-scans with two photos (front and side) and enters height, weight and gender.
4. The system maps measurements to the maker's size chart, giving a size per item.
5. A web dashboard shows completion and pending people, sizes per person, and size distribution, with print, CSV or API output to the maker.

An operator, rep or "fit event" mode is offered alongside as a secondary option.

### Cited Findings
**3DLOOK (Mobile Tailor, Uniform Pro, XpertFit)**
- Uniform Pro was launched in April 2021. It takes front and side photos in tight clothing on any background, builds a 3D model with 63 measurement points, and the capture takes about 30 seconds. Results go to a web dashboard in real time, which "segments and analyzes" the data for pattern and grading decisions — [Multichannel Merchant](https://multichannelmerchant.com/?p=147726); [Just Style](https://www.just-style.com/news/3dlook-data-helps-improve-fit-of-apparel-uniforms)
- The Uniform Pro iOS app has two roles:
  - Sales reps collect measurements on their phone, see recommended sizes, link them to garments, and "manage fitting events from one app".
  - End-wearers get a guided flow from 2 photos, in "with a friend" or "by yourself" modes.

  Access is by invitation or login from a manager, and the app pairs with a desktop platform. The latest version is 1.3.0 from Nov 2021, which is old and suggests the product was folded into Mobile Tailor — [App Store](https://apps.apple.com/sk/app/uniform-pro/id1563033836?l=sk)
- Mobile Tailor sends scan links by email or SMS, uses QR codes for in-store flows, or embeds a widget on product pages. Reps can scan customers at on-site fit events, and a hands-free voice mode lets a wearer self-scan without a second person — [3DLOOK content hub](https://3dlook.ai/content-hub/how-mobile-body-measuring-software-solves-the-biggest-challenges-of-uniform-manufacturing/)
- A 3DLOOK page shows a Mobile Tailor admin list screen with employee name, size and status columns and selection checkboxes — [3DLOOK](https://3dlook.ai/?p=40457)
- ASI case study (published 24 Oct 2023, updated Jun 2026):
  - Employees received the scan link by SMS, with email also possible.
  - The admin panel uses visual cues for scan status and flags pending personnel.
  - Measurements are matched to available sizes and can be printed by admins.
  - Results (vendor-reported): manual measuring cost -24%, inventory cost -30%, time and admin -50%, surplus inventory -50%. No headcount is given. The pilot ran in one metro area before a national rollout.

  — [3DLOOK ASI](https://3dlook.ai/content-hub/case-study-asi-3dlook/)
- Unisync (Canada, 2021): wearers take front and side photos "while fully dressed" at home on a phone or tablet — [Textile World](https://www.textileworld.com/textile-world/knitting-apparel/2021/11/unisync-incorporates-3dlooks-fit-and-sizing-technology-to-introduce-unique-uniform-fitting-experience)
- XpertFit (Safariland, body armour) is voice-guided, uses "over 100 data points", and takes under 2 minutes. To get access you contact a sales rep. The page gives no accuracy data — [Safariland XpertFit](https://safariland.com/pages/xpertfit)
- 3DLOOK puts manual measuring at about 5 to 20 minutes per employee, and says its scan yields up to 70 measurements from 2 photos — [3DLOOK](https://3dlook.ai/?p=1921)

**Esenca** (EU workwear; customers include MEWA and Lavans)
- Users: HR and operations run the programme; employees and students self-measure.
- Invite: a personal link by email, SMS or instant messaging, with no app download.
- Employee flow: guided positioning with real-time feedback, about 30 seconds of measuring, then 20 to 30 seconds confirming details, then a fit preference (regular, trim or relaxed).
- Admin setup: garment rules by role, department, location or custom criteria. Each employee has a stored profile with a unique ID.
- Output: the system generates a size per required item. The employee or admin then reviews and approves.
- Dashboard:
  - completion rate by location
  - order status and inventory
  - size distribution analysis
  - reports
  - bulk order approvals
  - supplier management and budget
  - role-based access

  Data goes to the uniform supplier by API.
- Go-live takes 4 to 6 weeks, or 8 to 12 weeks for multi-site programmes.
- "Body Light" predicts children's sizes with no images.

— [Esenca uniform software](https://esencasizing.com/uniform-sizing-software/)

**Bodygram** (Japan)
- BONMAX (a corporate uniform maker serving about 5,000 companies) launched "Rakuraku Size" in Oct 2021:
  - The wearer self-measures on a smartphone or tablet: age, height, weight and gender, then front and side photos in clothing.
  - Bodygram estimates 24 measurements.
  - BONMAX's own algorithm turns them into a size.
  - It covers catalogue and custom orders, and replaced in-person visits, sample shipping and paper data entry.

  No numbers are given — [Bodygram BONMAX](https://www.bodygram.com/en/case-study/bonmax)
- The Tombow school-uniform case uses the same two-photo flow. It claims fewer sizing errors and returns but gives no figures — [Bodygram Tombow](https://www.bodygram.com/en/case-study/tonbo)
- Bodygram is notable because the maker keeps its own size-mapping logic and the vendor supplies only measurements.

**Sizer** (Israel)
- Landau Uniforms (healthcare) launched the white-label "Landau MyFit" app in Dec 2020:
  - It replaced full-day on-site sizing events that "disrupt patient care". Employees self-measure in a few minutes at home or at work.
  - The online dashboard "captures recommended sizes for each individual, at every client" and is used to tabulate the uniform order, with multi-account management and custom reports.

  — [Sizer Landau](https://sizer.me/?p=2370) (via search snippet; the page could not be fetched)
- Sizer redesigned its app specifically for uniform and workwear vendors — [Sizer](https://sizer.me/?p=113) (snippet)

**Bodi.Me Size-Me** (UK)
- The wearer self-serves on mobile using "a few simple inputs" (questionnaire-style). Scans or photos are used only if the client asks.
- It matches wearers to the customer's own size range and integrates with customer systems. Aggregated data predicts the quantity per size before production.
- Size-Me 5.0 (2025) added multilingual support and a 360° avatar.
- Vendor figures: over 1.5M recommendations in total, over 500k in 2025, over 100k wearers in 2025, over 95% engagement, and returns "from around 15% to 5%" in some uniform applications.

— [Soldier Systems, 30 Mar 2026](https://soldiersystems.net/2026/03/30/how-to-equip-100000-troops-with-the-right-uniform-size-first-time/); [PCIAW](https://pciaw.org/how-to-equip-10000-troops-with-the-right-uniform-size/)

**Bold Metrics**
- It sells "Virtual Sizer" to uniform makers to replace employee size-guessing and over-ordering. I found no airline case study. The public case studies are retail brands — [Bold Metrics blog](https://blog.boldmetrics.com/bold-metrics-virtual-sizer-helps-uniform-companies-scale-their-production-with-a-powerful-sizing-solution); [Virtual Sizer](https://www.boldmetrics.com/virtual-sizer)

**Mirrorsize**
- Marching band case study (19 Sep 2024): two photos, with instant recommendations through an ordering interface. Vendor figures: sales cycle -87.5%, returns -38.5%, travel cost -88%, operating cost -60%. No headcount or method is given — [Mirrorsize case](https://www.mirrorsize.com/case-study/mirrorsize-x-marching-band-case-study)

### Inferences
- The de facto screen set for a competitive app:
  - **Wearer:** consent, profile (height, weight, gender), pose guidance, front photo, side photo, confirm, fit preference, done.
  - **Admin web:** organisation, roles and garment rules, size chart upload, roster, invite, completion tracker with pending list, per-person sizes, size distribution by location, approve, export.
  - **Rep mode:** an event list, then scanning a person.
- The order link is a per-person tokenised URL tied to an employee ID inside an organisation or group. A QR code is used for walk-up or in-store flows.
- No vendor advertises offline use, bulk roster spreadsheet import, or a factory cut-plan export. Those remain the gaps noted in the pricing file.

### Gaps
- No vendor shows actual dashboard screenshots with column definitions beyond the snippets above.
- MTailor B2B, Fit:Match, Tailor4Less, Nettelo, Presize and Fit Freedom: not researched.
- South Asian equivalents: none found beyond Mirrorsize (India R&D).

## 2. Case studies: armies, police, hospitals, schools (numbers)

### Takeaway
The best hard numbers come from military booth-scanner programmes and are independent (government-published), though old. Phone-app case studies give percentage reductions without headcounts or methods.

### Cited Findings
- **Singapore Army** (government publication, 11 Jul 2016, old):
  - Workflow at the Central Manpower Base: medical check, infrared body scan, then foot scan (arch type), then auto-sizing of uniform, cap, helmet, PT kit, boots and shoes, then issue by Army Logistics Base.
  - Two stations, body and feet. About 2 to 3 minutes per person including waiting, and over 150 recruits/day per set.
  - Exchanges were 15 to 20% of each intake before. After, 6% of the 1,171 scanned in May 2016 needed a uniform size change. The target was about 2%.

  — [Defence Pioneer](https://www.defencepioneer.sg/pioneer-articles/THE-ULTIMATE-FITTER); [MINDEF](https://www.mindef.gov.sg/web/portal/pioneer/article/regular-article-detail/technology/2018-dm/11Jul2016_00061)
- **US Coast Guard**, Army Natick 2001: an automated size model achieved 71% accuracy for male initial-issue items, "not good enough to recommend implementation" (independent, old) — [DTIC ADA393633](https://apps.dtic.mil/sti/pdfs/ADA393633.pdf)
- **US Marine Corps** San Diego: a field trial of a 3D laser scanner predicting clothing sizes (old) — [DTIC ADA394622](https://apps.dtic.mil/sti/pdfs/ADA394622.pdf)
- **US DLA**: the 2023 Clothing & Textiles briefing lists "body scanning (portable, affordable, available)" and size reconciliation under Joint Sizing & Fit — [DLA JCTMI 2023](https://www.dla.mil/Portals/104/Documents/TroopSupport/CloTex/2023%20JAPBI/JCTMI.pdf)
- **Police**: Flying Cross/Safariland XpertFit on 3DLOOK, under 2 minutes (vendor); see the pricing file.
- **Hospitals**: Landau MyFit (Sizer). No numbers.
- **Schools**: Tombow (Bodygram) and Esenca Body Light. No numbers.
- **Security guards**: ASI (3DLOOK), figures above.

### Inferences
- Benchmarks a factory app can quote: exchanges at about 15 to 20% without measurement, and about 5 to 6% with scanning (Singapore independent; Bodi.Me vendor). Station throughput is about 150/day with a 2 to 3 minute cycle.
- The 2001 Coast Guard result shows that mapping measurements to sizes, not just measuring, is the hard part. Size-chart mapping and fit tolerances need real effort.

### Gaps
- No 2024 to 2026 army or police deployment with published per-person time and exchange data was found. No airline case study for any vendor was found.

## 3. Self-measurement vs operator station: pros and cons

### Takeaway
Vendors push employee self-scan by link as the default: no events, done on the employee's own time, scales across sites. They keep a rep or "fit event" mode for groups where self-serve fails. Militaries use operator-run fixed stations inside the intake pipeline, for throughput and control.

### Cited Findings
- Self-scan pros, as vendors state them:
  - removes full-day sizing events that disrupt work (Landau)
  - no on-site tailors needed (ASI)
  - employee measures "at a time that suits them" (3DLOOK)
  - new hires can be onboarded before day one (Esenca)

  — [Sizer Landau](https://sizer.me/?p=2370); [3DLOOK ASI](https://3dlook.ai/content-hub/case-study-asi-3dlook/); [3DLOOK](https://3dlook.ai/?p=1921); [Esenca](https://esencasizing.com/uniform-sizing-software/)
- Self-scan con, from an admin's view: completion has to be chased. ASI's admin panel flags "pending personnel", and Esenca tracks completion rate by location — [3DLOOK ASI](https://3dlook.ai/content-hub/case-study-asi-3dlook/); [Esenca](https://esencasizing.com/uniform-sizing-software/)
- Operator and assisted modes:
  - 3DLOOK lets reps scan at on-site fit events, and offers "with a friend" capture alongside solo capture with voice guidance.
  - Mirrorsize advertises staff-side "mobile wearer measurement" and event management.

  — [App Store Uniform Pro](https://apps.apple.com/sk/app/uniform-pro/id1563033836?l=sk); [3DLOOK hub](https://3dlook.ai/content-hub/how-mobile-body-measuring-software-solves-the-biggest-challenges-of-uniform-manufacturing/); [Mirrorsize MS Uniform](https://www.mirrorsize.com/ms-uniform)
- Traditional sizing guidance says employees should not measure themselves and should wear fitted clothing (this concerns tape measurement) — [Lands' End Business](https://business.landsend.com/articles/employee-uniform-sizing-guide)

### Inferences
- For Pakistani factory customers (low smartphone literacy among some workers, modesty concerns, shared phones), an **operator station mode** is the better primary flow: a factory rep with one phone goes through a roster at the client site, as with Singapore's stations and 3DLOOK's rep mode. Self-scan by link is the secondary flow for office staff. This is inferred, not sourced.

### Gaps
- No independent study compares self-scan versus operator accuracy or completion rates.

## 4. Dashboard and report contents for the uniform maker

### Takeaway
The published dashboard fields are: per-person recommended size per item, scan status and a pending list, completion by location, size distribution and aggregated size-quantity forecast, order approval, and multi-client accounts. Output goes by print, custom reports or API. None of the vendors publicly mention specials or made-to-measure flags or a cut plan.

### Cited Findings
- 3DLOOK: employee name, size and status list; pending flags; printable measurements; data segmented for pattern and grading — [3DLOOK](https://3dlook.ai/?p=40457); [ASI](https://3dlook.ai/content-hub/case-study-asi-3dlook/); [Just Style](https://www.just-style.com/news/3dlook-data-helps-improve-fit-of-apparel-uniforms)
- Esenca: completion by location, order status, inventory, size distribution, bulk approvals, budget, supplier API — [Esenca](https://esencasizing.com/uniform-sizing-software/)
- Sizer: sizes per individual per client, used to tabulate the order; multi-account; custom reports — [Sizer Landau](https://sizer.me/?p=2370)
- Bodi.Me: aggregated size quantities before production — [Soldier Systems](https://soldiersystems.net/2026/03/30/how-to-equip-100000-troops-with-the-right-uniform-size-first-time/)
- Mirrorsize: Excel/PDF reports on its mid tier (see the pricing file).

### Inferences
- A factory report should contain:
  - a size curve per item per location
  - a missing or unscanned list
  - out-of-chart people flagged for made-to-measure (specials)
  - a quantity-per-size export for cutting

  The specials and cutting export would be differentiators.

### Gaps
- No vendor states whether exports use CSV/Excel schemas or ERP connectors (SAP, Odoo).

## 5. Consent and privacy of employee photos

### Takeaway
Vendor uniform pages say little about privacy. Explicit claims found: Sizer does not store images after measurement; Bodygram limits photo use to estimation and has GDPR Art. 28 processor agreements; Esenca keeps measurement history and deletes it on request, and has an image-free mode for children; ZOZOFIT (consumer) processes on-device and uploads only measurements. Clothed capture (Bodygram, Unisync) is used to reduce sensitivity.

### Cited Findings
- Sizer/Landau: "does not save or store the user's images following the measurement process" (2020 press release) — [Sizer Landau](https://sizer.me/?p=2370) (snippet)
- Bodygram privacy policy: front and side images are used solely for body shape estimation and service provision; processors are bound by Art. 28 GDPR agreements — [Bodygram policy](https://www.bodygram.com/en/policies/bodygram-platform-privacy-policy)
- Esenca: profiles persist for reorders, history is deleted on request, and Body Light needs no images for school students. GDPR and retention are not stated — [Esenca](https://esencasizing.com/uniform-sizing-software/)
- ZOZOFIT: photos are processed on the device and deleted automatically, and only encrypted measurements are uploaded (consumer, shown for contrast) — [ZOZOFIT](https://zozofit.com/blogs/news/behind-the-scan-what-really-happens-to-your-photos)
- Clothed photos: Bodygram BONMAX ("in clothing") and Unisync ("fully dressed") — [Bodygram](https://www.bodygram.com/en/case-study/bonmax); [Textile World](https://www.textileworld.com/textile-world/knitting-apparel/2021/11/unisync-incorporates-3dlooks-fit-and-sizing-technology-to-introduce-unique-uniform-fitting-experience)
- Safariland only says it vetted "privacy of customer information" — [XpertFit](https://safariland.com/pages/xpertfit)
- Body measurements and photos may count as special-category data under GDPR Art. 9 (from a small app's policy, low authority) — search result, Tapeline policy (no stable URL retained)

### Inferences
- For Pakistani factories, especially with women workers, the strongest selling points would be: on-device processing, deleting photos right after measuring, fully clothed capture, a consent screen, and an optional female operator. These go beyond what most competitors state publicly.

### Gaps
- I found no vendor DPA, retention period or data-residency statement for 3DLOOK, Mirrorsize or Esenca. No vendor confirms silhouette-only storage.
