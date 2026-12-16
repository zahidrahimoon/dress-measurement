# Camera capture for a one-operator photo measurement station (Android, RN + VisionCamera, MoveNet + segmentation)

Research date: 2026-12-16. Note on coverage: vendor help pages are thin on numbers. Most of the published numbers are arm angle, frame fill, image resolution and model latency. Numbers for camera height, distance, tilt tolerance and throughput mostly do not exist in public sources. Where I give those, they are marked as inference.

## 1. Guided capture: pre-capture checks and how competitors guide it

### Takeaway
The vendors agree on the pose. Front: A-pose with arms 25–35° from the torso and feet about shoulder-width apart. Side: turn 90°, feet together, arms down along the body line. The whole body must be in frame, filling about 70% of it. The 2025 standard is live skeleton overlays (green/red), voice prompts, and auto-capture once the pose checks pass. None of the vendors publish their tilt or distance thresholds.

### Cited Findings
- Bodygram front photo: whole body in frame. A-pose with arms "at an angle of 25° to 35° from the torso", feet shoulder-width apart. Side ("right") photo: face right as the camera sees it, straight gaze, feet together, arms parallel to the body. Images are JPEG, 3 MB max, 1080×1920 or 720×1280 (portrait). EXIF is recommended. — [Bodygram pose guidelines](https://docs.bodygram.com/platform/pose-guidelines)
- Bodygram's older Estimation API docs said arms straight down at the sides, which conflicts with the current A-pose guidance. They recommended MediaPipe pose checks, and pose validation is built in if you use Bodygram's Scanner UI. — [developers.bodygram.com pose](https://developers.bodygram.com/estimations/pose/)
- 3DLOOK guide: stand upright facing the camera in an A-pose, arms away from the hips, feet apart. "Your body should cover 70% of frame", hands and feet inside the frame. Side photo: turn left in the same position, arms aligned with the trouser line. Arms held too close to the body can be read as torso, which causes measurement errors. — [3DLOOK "How to take photos" PDF](https://mtm.3dlook.me/assets/pdf/How%20to%20take%20photos.pdf) (the PDF is mostly images; this text comes from the search snippet and I could not parse the full PDF)
- 3DLOOK Mobile Tailor for uniforms: user enters gender, height and weight, picks "By myself" or "Friend" mode, and follows voice instructions for the front and side photos. The page claims about 30 s for the whole process, results in under 45 s, and 80+ measurements. — [3DLOOK for uniforms](https://3dlook.ai/mobile-tailor/for-uniforms)
- 3DLOOK FitXpress (press release, 3 Sep 2025): real-time pose detection with green/red skeleton overlays, "step-by-step audio instructions", and "the system triggers scanning only when accuracy thresholds are met". It claims to eliminate retakes but gives no thresholds and no retake figures. — [FITT Insider press release](https://insider.fitt.co/press-release/3dlook-launches-ai-powered-real-time-pose-validation-for-fitxpress/)
- MTailor (older flow): phone on the floor at an angle, about 10 ft (~3 m) away, user spins 360°. A 2020 press release says the newer flow is LiDAR-based, needs two people, and runs on-device. The review says the scan video is permanently deleted after review. — [Modern Fellows review](https://www.modernfellows.com/mtailor-review/); [MTailor PR Newswire 2020](https://prnewswire.com/news-releases/mtailor-launches-the-most-accurate-phone-bodyscan-system-ever-301187137.html)
- Choozr-type apps calibrate by having you place the phone on a flat surface and tilt it to 90°. In other words, they use the accelerometer to force the phone vertical. — [Choozr/TailorGuide Play listing](https://play.google.com/store/apps/details?id=guide.tailor)
- Noom body scan paces a 360° spin with an on-screen 10 s countdown. — [Noom FAQ](https://www.noom.com/support/faqs/premium-features/my-program/2024/11/body-scan-feature/)
- Nettelo uses a single-pose self-scan. It offers a quick mode in any clothing and a more accurate mode in fitted clothing. — [Nettelo App Store](https://apps.apple.com/us/app/nettelo/id919119051)
- Uniform-sector apps with a two-photo flow plus a tutorial or guided video: Mirrorsize (login issued by the uniform business, then height/weight/age, guided video, two photos), XpertFit (tutorial plus a hands-free mode), db Size, 3DLOOK Uniform Pro (separate apps for sales reps and wearers). — [Mirrorsize](https://apps.apple.com/app/id1436267533); [XpertFit](https://apps.apple.com/lt/app/xpertfit/id1552876564); [db Size](https://apps.apple.com/us/app/db-size/id1536903404); [Uniform Pro](https://apps.apple.com/bh/app/uniform-pro/id1563033836)

### Inferences
- Checks to run before auto-capture, in order:
  1. Phone pitch and roll within about ±2–3° of vertical (accelerometer/gravity sensor). On a tripod this is checked once per session, not per person.
  2. All 17 MoveNet keypoints present with confidence above 0.3–0.5. Nose/eyes must be below the top margin and ankles above the bottom margin. Margin is about 5% of frame height top and bottom, which keeps the head top and the soles inside the frame.
  3. Body height in pixels (head top from the mask to the ankle/sole) is 65–85% of frame height. This follows the 3DLOOK "70%" guidance.
  4. Front view: angle between upper arm and torso (shoulder→wrist vector vs shoulder→hip vector) is 25–35°, per Bodygram. In practice accept about 20–45°. Ankle distance is about shoulder width (0.8–1.3× shoulder width). Left and right shoulder-to-hip lengths are symmetric within about 10%, which shows the person is square to the camera.
  5. Side view: apparent shoulder width collapses to under about 30% of the front shoulder width, and hip width does too. The face points to the agreed side.
  6. Pose stays stable for about 0.5–1 s, i.e. keypoints move less than a few pixels over 10–15 frames. Then auto-capture with a short beep. These numbers are my starting points derived from the vendor pose specs. None is a published threshold.
- Use a silhouette or ghost outline overlay and a green/red skeleton. Add short recorded voice prompts in Urdu and English ("raise arms slightly", "step back", "turn right"). Voice matters at a station because the subject cannot see the screen when the phone is 2–3 m away.

### Gaps
- No vendor publishes tilt tolerances, keypoint confidence thresholds or stability windows.
- I found nothing usable for Esenca or Sizer, and the 3DLOOK PDF content could not be parsed.

## 2. Real-time pose checks on the phone

### Takeaway
MoveNet Lightning runs at roughly 25–60 ms per frame on a 2020 Pixel 5 (GPU vs CPU). A mid-range 2024–26 phone should manage 10–20 checks per second at 192×192 input, which is plenty for capture gating. Throttle the frame processor to about 10–15 fps, take the full-resolution still separately, and run segmentation only on the captured still.

### Cited Findings
- Pixel 5 (TF 2.5, 2021), end-to-end under sustained load: Lightning FP16 60 ms CPU / 25 ms GPU; Thunder FP16 155 ms CPU / 45 ms GPU; Thunder INT8 100 ms CPU / 52 ms GPU. The blog table gives Lightning INT8 as 52 ms CPU / 28 ms GPU, slightly different from the other table. — [TensorFlow blog: MoveNet on edge devices](https://blog.tensorflow.org/2021/08/pose-estimation-and-classification-on-edge-devices-with-MoveNet-and-TensorFlow-Lite.html); [TF Lite pose estimation overview](https://www.tensorflow.org/lite/examples/pose_estimation/overview)
- Accelerator performance varies a lot between Android manufacturers. — [TF Lite pose estimation overview](https://www.tensorflow.org/lite/examples/pose_estimation/overview)
- Qualcomm AI Hub lists MoveNet at about 0.4–1.5 ms on recent flagship Snapdragon NPUs. That figure does not apply to mid-range phones. — [Qualcomm MoveNet on Hugging Face](https://huggingface.co/qualcomm/MoveNet)
- A MediaPipe pose plugin for VisionCamera deliberately limits detection to about 15 fps for stability and battery. It needs the RN New Architecture and react-native-worklets-core. — [react-native-mediapipe-posedetection](https://socket.dev/npm/package/react-native-mediapipe-posedetection)
- VisionCamera docs: frames are full-resolution GPU buffers in a small pool, and if you hold frames, the camera drops them (dispose them when done). 'rgb' costs about 2.6× the bandwidth of 'yuv', but 'rgb' is the efficient choice for LiteRT/TFLite because the pipeline does the conversion. — [VisionCamera frame processors guide](https://visioncamera.margelo.com/docs/guides/frame-processors)
- Third-party pose plugins exist for VisionCamera v3/v4 (ML Kit based) and react-native-executorch, which has a camera integration and a pose/keypoints module. — [vision-camera-v4-pose-detection](https://socket.dev/npm/package/@scottjgilroy/react-native-vision-camera-v4-pose-detection); [react-native-executorch pose](https://docs.swmansion.com/react-native-executorch/docs/extensions/pose-and-keypoints)

### Inferences
- Implementation: use a frame processor at a low-res video format (e.g. 640×480 or 720p preview) and resize to 192×192 (Lightning) with a resize plugin. Run Lightning on the GPU delegate, falling back to XNNPACK CPU, and throttle to about 10 fps (runAtTargetFps or the equivalent in the installed VisionCamera version). Send only the 17×3 keypoints back to JS for the UI. On a pass, call takePhoto at full resolution, then run Thunder plus segmentation once on the still. This keeps the live loop light.
- Even 60 ms CPU Lightning gives about 15 fps, so the live gate is feasible on CPU alone on mid-range devices. Benchmark on the client's actual phones before relying on this.

### Gaps
- I found no published MoveNet benchmark on a current mid-range Android phone (e.g. Snapdragon 6/7-series, Helio G99).

## 3. Fixed tripod station vs handheld: geometry, background, lighting, clothing

### Takeaway
I found no vendor or standard that gives an exact camera height or distance for 2-photo apps. The literature confirms the error sources: camera height, tilt, distance/scale ambiguity, lens distortion, loose clothing. Those argue for a fixed tripod station with the phone vertical, the lens at about mid-body height, the subject 2–3 m away, the main (1×) lens not ultra-wide, floor marks, and a plain contrasting wall.

### Cited Findings
- Forensic height-from-image work: the error depends on the person's stance and the camera position. Camera location, tilt and lens distortion are also error factors. — [OJP/NCJRS body height measurement from images](https://ojp.gov/ncjrs/virtual-library/abstracts/body-height-measurement-images)
- Focal length changes the viewing angle and distortion, and acquisition method (focal length) can significantly change measurement results. Fixed-focal-length lenses showed virtually no distortion. — [PMC4760932](https://pmc.ncbi.nlm.nih.gov/articles/PMC4760932); [PMC9138934](https://pmc.ncbi.nlm.nih.gov/articles/PMC9138934) (the fixed-focal finding is via a Scribd copy, so verify before citing)
- Monocular photo measurement has scale ambiguity. Errors come from viewpoint, poor positioning, cropping and loose clothing that distorts the silhouette. — [arXiv 2601.01639](https://arxiv.org/pdf/2601.01639)
- Photo anthropometry normally uses front and side photos 90° apart. Front plus side alone can give circumference errors because the body is not an ellipse. — [PMC11480043](https://pmc.ncbi.nlm.nih.gov/articles/PMC11480043/)
- A smartphone waist-hip study found three views (front, side, back) beat front or front plus side, and silhouette-only input increased error compared with segmented images. — [Nature npj Digital Medicine s41746-023-00909-5](https://dx.doi.org/10.1038/s41746-023-00909-5)
- Single-camera multi-view height estimation: front plus side was the best combination. — [PMC5896949](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5896949/)
- Nettelo says fitted clothing improves accuracy. — [Nettelo App Store](https://apps.apple.com/us/app/nettelo/id919119051)

### Inferences (geometry worked out, not sourced)
- Orientation: portrait, matching Bodygram's 1080×1920 spec.
- Lens: use the 1× main camera. Ultra-wide (0.5×) lenses have strong barrel distortion at the frame edges where feet and head sit. Lock zoom to 1× in VisionCamera and do not let the camera switch lenses automatically.
- Distance: a typical main camera in portrait has about 65–75° vertical FOV, so frame height at distance d ≈ 1.4·d. For a 1.8 m person to fill about 70–75% of the frame, d ≈ 1.7–1.9 m. To fit tall workers (1.95 m) with margins, use about 2.0–2.3 m. Beyond 3 m the body falls below about 50% of the frame and keypoint/mask precision drops. Recommend a floor mark at about 2.2 m and confirm by checking frame fill on the first person.
- Height: lens at about the subject's hip/waist height (≈ 0.9–1.0 m). This keeps the camera axis near the body's vertical centre, so foreshortening of head and feet is symmetric and phone pitch can stay at 0°. A chest-height camera has to tilt down to fit the feet, which distorts leg length. Keep the tripod height fixed all day and record it.
- Floor marks: tape two footprints for the front pose (shoulder-width, about 30 cm apart, toes on a line) and a second mark rotated 90° for the side pose. Both on the same spot, so distance stays constant.
- Background and lighting: a plain matte wall or a roll-up backdrop that contrasts with typical clothing (e.g. mid-grey or green; avoid white when people wear white shalwar kameez). Use even frontal light from two sources or diffuse daylight, with no strong backlight or windows behind the subject. Segmentation masks fail most on low contrast and shadows.
- Clothing (South Asian context): loose kameez, flared shalwar, dupatta and abaya hide the waist and hip silhouette, the same loose-clothing error the arXiv paper describes. Station rules: remove jackets, sweaters, dupatta and shawls. Tuck in or belt the kameez if possible, or measure over a fitted inner layer. Empty pockets. Hijab can stay (head circumference is not measured from the photo) but must not hide the neck/shoulder line. Provide a screened area and a same-gender operator for women. Flag "loose clothing" in the record so circumference results get a wider tolerance.
- Handheld is only acceptable with a live tilt gate and a distance (frame-fill) gate. The tripod removes the two largest variables (height and tilt) and frees the operator's hands.

### Gaps
- No public vendor spec for camera height or distance in 2-photo apps.
- I did not get ISO 20685 / ISO 8559 text. Both concern 3D scanners and measurement definitions, not phone photo capture.
- No study specifically on loose shalwar kameez error.

## 4. Throughput and retakes

### Takeaway
Vendors claim about 30–45 s per person for self-capture. Nobody publishes station throughput or retake rates. With a fixed station and auto-capture, a realistic estimate is about 45–90 s per person (about 40–60 people/hour per operator), dominated by ID lookup, pose coaching and clothing adjustments. This is an inference.

### Cited Findings
- 3DLOOK: about 30 s for the whole process, results in under 45 s. — [3DLOOK for uniforms](https://3dlook.ai/mobile-tailor/for-uniforms)
- 3DLOOK FitXpress: 45 s scan, two photos. Claims to eliminate retakes through auto-capture, with no figures. — [FITT Insider](https://insider.fitt.co/press-release/3dlook-launches-ai-powered-real-time-pose-validation-for-fitxpress/)
- Retake causes named in the literature and vendor docs: cropping, poor positioning/viewpoint, loose clothing, arms touching the torso. — [arXiv 2601.01639](https://arxiv.org/pdf/2601.01639); [3DLOOK PDF](https://mtm.3dlook.me/assets/pdf/How%20to%20take%20photos.pdf)

### Inferences
- Rough time budget: ID 5–10 s, height entry 5 s, front pose and auto-capture 10–20 s, turn and side capture 10–15 s, on-device processing and review 5–15 s, plus walk-in/out 10 s.
- Automated post-capture checks that should force a retake:
  - any keypoint below confidence about 0.3, especially ankles, wrists or nose
  - mask touching the top or bottom frame edge (cropped head/feet)
  - variance of Laplacian below a tuned threshold (blur)
  - mask area or keypoint count suggesting more than one person
  - arms-to-torso gap of zero in the mask (arms merged with the body)
  - side view still showing more than 30% of the front shoulder width
  - height in pixels outside 55–90% of the frame
  - mean luminance too low or high, or strong backlight (subject darker than the background)
- Also: cross-check the side and front height in pixels against each other. If they differ by more than about 3%, the person moved forward or back.

### Gaps
- No published per-person station timings or retake rates from any vendor.

## 5. Linking each capture to a person

### Takeaway
The uniform vendors use issued logins or rosters, with an admin registering employees and results going to a portal. For one operator, the fastest flow is to preload the client's roster (CSV), scan the badge QR/barcode with the same camera, and fall back to typed employee number with search.

### Cited Findings
- Size Stream Mobile Fit: the organisation registers employees, employees log in and scan, and results go to a data portal. — [Size Stream Mobile Fit App Store](https://apps.apple.com/us/app/-/id1585425901)
- Mirrorsize: login issued by the uniform business. — [Mirrorsize](https://apps.apple.com/app/id1436267533)
- VisionCamera includes a built-in code scanner (QR/EAN/Code128 etc.), so one camera pipeline can scan badges. — [VisionCamera docs](https://visioncamera.margelo.com/docs/guides/frame-processors) (I did not fetch the code-scanner page specifically; verify against the version installed)

### Inferences
- Flow: import a roster CSV (emp_no, name, department, gender) before the visit. Operator scans the badge QR/barcode, or taps the number pad and types the emp no with live filtering. The person's name shows for a verbal confirm, then capture starts. When there is no badge, a queue order ("next in roster") is fastest. Store emp_no, the measurements and a capture-quality flag, and export CSV/Excel per department.

### Gaps
- No vendor documentation on badge scanning for uniform sizing.

## 6. Privacy and consent for employee body photos

### Takeaway
Best practice and the market position is on-device processing, with photos never uploaded and deleted right after measuring, keeping only the numbers. Pakistan still has no enacted general data-protection law (the PDPB 2023 is a draft). Under GDPR, ordinary photos are not automatically biometric data, but consent from employees is weak because of the power imbalance. So rely on the employer's legitimate interest and contract, minimise the data, and offer a manual tape-measure alternative.

### Cited Findings
- Size Stream: "All scans are processed directly on the user's device", "no photos are ever uploaded to the Cloud", and results go to the portal. — [Size Stream Mobile Fit](https://apps.apple.com/us/app/-/id1585425901)
- MTailor: calculations on-device so user details stay private (2020 PR). The scan video is permanently deleted after review. — [PR Newswire](https://prnewswire.com/news-releases/mtailor-launches-the-most-accurate-phone-bodyscan-system-ever-301187137.html); [Modern Fellows](https://www.modernfellows.com/mtailor-review/)
- 3DLOOK: photos used "solely" to generate models and measurements, with no retention details. — [3DLOOK for uniforms](https://3dlook.ai/mobile-tailor/for-uniforms)
- Pakistan: the PDPB is still in draft, with no complete enforceable framework (Chambers 2026). The latest published draft is May 2023. Separate mandatory data protection measures were issued in Aug 2025. Cabinet approved the 2023 draft in July 2023, but it has not been passed by Parliament. Privacy International criticised it for lacking consultation and having broad exceptions. — [Chambers Data Protection & Privacy 2026: Pakistan](https://chambers.com/practice-guides/guides/data-protection-privacy-2026/pakistan/law-and-practice); [Legal500 ABS & Co](https://www.legal500.com/firms/33827-abs-co/c-pakistan/news-and-developments/navigating-the-new-frontier-of-data-privacy-in-pakistan); [Privacy International](https://privacyinternational.org/news-analysis/5090/privacy-international-raises-concerns-regarding-pakistans-personal-data); [MoITT draft](https://moitt.gov.pk/SiteImage/Legislations/PERSONAL-DATA-PROTECTION-BILL-July-18-Draft.pdf)
- GDPR Recital 51: photographs are not systematically special-category data. They count as biometric only when processed by specific technical means that allow unique identification. — [APDCAT opinion CNS 2022/002](https://apdcat.gencat.cat/web/.content/Resolucio/Resolucions_Cercador/Dictamens/2022/Documents/en_cns_2022_002.pdf)
- Employee consent is hard to show as freely given because of the power imbalance (EDPB Guidelines 05/2020, as cited by White & Case). The Italian SA fined a school for staff fingerprint attendance despite consent, holding that consent is not a valid basis in the employment context. — [White & Case: biometric data in the workplace](https://whitecase.com/sites/default/files/2024-10/processing-biometric-data-workplace-tim-hickman.pdf); [EDPB news: Italian SA fine](https://www.edpb.europa.eu/news/biometrics-for-attendance-recording-the-italian-sa-fines-a-high-school-0_en)

### Inferences
- The pipeline does not identify people from their body; identity comes from the badge. Under GDPR logic, the photos are therefore probably personal data but not biometric special-category data. They are still sensitive (body images), so minimise them.
- Practices:
  1. Process on the phone with no upload.
  2. Hold the images in app cache only, and delete them as soon as the operator accepts the measurements. Optionally keep a low-res silhouette or mask (no face) for disputes.
  3. Show a one-screen notice in Urdu and English before capture.
  4. Offer a tape-measure opt-out with no penalty.
  5. Use a same-gender operator and a screened area for women.
  6. Store only emp_no plus measurements, and delete them after the uniform order is delivered or per the contract.
  7. Put a data-processing clause in the factory–client contract.
- Example notice: "Two photos will be taken to calculate your uniform measurements on this phone. The photos are not uploaded or shared and are deleted immediately after measuring. Only your measurements are saved, with your employee number, for your uniform order. You may ask to be measured with a tape instead."

### Gaps
- I did not verify the text of Pakistan's Aug 2025 "mandatory data protection measures". Their scope (likely the public sector) is unknown.
- I did not fetch the EDPB Guidelines 05/2020 text directly.
- No public data-handling details from uniform-specific vendors beyond the app-store claims above.
