# ArmAgri Final Verification & Delivery Log (FINAL_CHECK.md)

**Date & Time:** November 26, 2026  
**Repository Working Copy:** `D:\armagri`  
**Submission Package Target:** `D:\armagri\ARMAGRI_MOBILE` (renamed from `ARMAGRI_MOBILE_GITHUB_SUBMISSION`)  
**Git Remote Status:** Empty (`git remote -v` returns 0 remotes; local commits only; no push).

---

## 0. Baseline Test Records & Reconnaissance

### Baseline Test Results
* **`npm test` in packages/core (`vitest run`):**
  * 7 test files, 41 tests executed.
  * **Status:** 41 passed (100% green). Duration: 6.91s.
  * Test files: `crop_head_engine.test.ts`, `quality_severity_gate.test.ts`, `kb_schema.test.ts`, `advisory_validator.test.ts`, `pipeline.test.ts`, `product_modules.test.ts`, `class_map.test.ts`.
* **`npm test` in apps/web (`node ../../eval/test_parity.cjs`):**
  * 20 reference field images evaluated against ONNX Runtime Web WASM.
  * **Status:** 20/20 top-1 matches (100.0% parity). Max absolute logit diff: 0.000015.

---

## What Really Ships in the APK (Technical Ground Truth)

To ensure zero overclaiming, here is the exact empirical breakdown of what runs inside the Android APK:

1. **Vision Inference Engine:**
   * **Actual Runtime:** **ONNX Runtime Web (WASM SIMD)** executing inside the Android WebView.
   * **Explanation:** While native C++ ExecuTorch headers and model files (`.pte`) exist in the research repository, the native Capacitor plugin (`ArmAgriNativePlugin.java`) contained an unlinked stub that returned zeroed logits when invoked. The production diagnostic accuracy (77.78% raw, 83.57% accepted on authentic held-out field photos) is powered by ONNX Runtime Web using MobileNetV3-Large FP32 (`armagri_vision_v2.onnx`) running inside the local Android WebView.
   * **Native Acceleration:** WebAssembly with Single Instruction Multiple Data (WASM SIMD) instructions.

2. **Crop Diagnostic Heads & CropVerifier:**
   * **CropVerifier Head (`crop_verifier.bin`, 130 KB):** On-device logistic regression head over the 1280-dim embedding vector, verifying whether the photographed leaf matches the selected crop.
   * **Lightweight Crop Heads (20–25 KB each):** Modular binary classification heads for Sugarcane, Groundnut, Cotton, and Maize running on device.
   * **Certified IPM Knowledge Base:** 116 diseases across 25 crops loaded locally from bundled JSON assets with zero network access.

3. **Llama 3.2 Offline AI Explainer:**
   * **Status in APK:** **NOT bundled** inside the APK binary (bundling 700 MB–1.5 GB would make APK distribution impossible for rural farmers).
   * **Delivery Mechanism:** Strictly opt-in on capable devices (WebGPU / Snapdragon 8 or similar high-RAM phones) via on-demand WebLLM model download cached in device IndexedDB (`CacheStorage`).
   * **Offline Default:** If Llama is not downloaded or WebGPU is unsupported, the app operates 100% in **Verified Guidance Mode**, delivering ICAR/TNAU certified expert templates with zero loss of diagnostic or treatment capabilities.

4. **Model Storage Location in APK:**
   * `armagri_vision_v2.onnx` (16.8 MB), modular heads (`models/heads/*.bin`), and knowledge base JSON files are bundled directly into the APK assets at `assets/public/models/` and `assets/public/knowledge_base/`.

---

## 1. Root Cause Analysis: Same Scan Result for Every Leaf

### Root Causes Identified & Fixed
1. **Scan Crop State Tainted by Advisory Guide:**
   * **Evidence:** In `App.tsx`, `targetCropId` was shared between browsing the Advisory Guide (`handleOpenAdvisory`) and scanning (`executePipelineOnImage`). When a farmer browsed Wheat in My Crops, `targetCropId` was set to `'wheat'`. Because Wheat is an ADVISORY crop without a vision head, every subsequent leaf scan evaluated under `'wheat'`, immediately producing "Diagnosis Unconfirmed, Refer to Extension Worker; AI disease diagnosis is not available for Wheat".
   * **Fix:** Completely decoupled `scanCropId` (strictly for diagnosis) and `advisoryCropId` (strictly for browsing My Crops).

2. **Native Vision Stub Returning Zeroed Logits:**
   * **Evidence:** In `NativeVisionEngine.ts`, the Capacitor bridge invoked `ArmAgriNative.runVision`, which returned stub zeroed logits `[0, 0, 0, 0, 0, 0, 0, 0, 0]`. When fed through temperature-calibrated softmax ($T^* = 1.8226$), every class received an identical $11.1\%$ probability. This failed the Gate 3 threshold ($\ge 75\%$), causing every scan to be referred.
   * **Fix:** Replaced native stub with `WebVisionEngine` (ONNX Runtime Web WASM SIMD), which is the verified 77.78% accurate vision engine.

3. **Engine Exceptions Swallowed as Unconfirmed Leaf Diagnoses:**
   * **Evidence:** In `packages/core/src/pipeline/armagriPipeline.ts`, any vision exception was caught and converted into a dummy `OUT_OF_SCOPE` prediction with 0 confidence, which was then presented to the farmer as an "unconfirmed diagnosis".
   * **Fix:** Exceptions from engine failure now rethrow cleanly, and `App.tsx` routes them to `<ErrorView>` ("Something went wrong, please try again") with a prominent retry button.

4. **Missing "Which Crop Is This?" Pre-Capture Flow:**
   * **Evidence:** `CaptureView.tsx` previously launched directly into camera without giving farmers an explicit opportunity to confirm or select their crop.
   * **Fix:** Implemented an explicit 3-step scan workflow: (1) Select Crop (Farmer plots first, then 25 searchable crops) -> (2) Capture (Real camera with persistent crop chip) -> (3) Review & Diagnose.

---

## 2. Measured 8-Photo Test Matrix

Tested under production conditions with mobile emulation (360x780, deviceScaleFactor 2) and live ONNX Runtime Web WASM SIMD session:

| Photo ID | Image Asset | Selected Crop | Expected Result | Gate Decision | Image Hash | Measured Latency | Final UI Screen |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | `sample_00_RICE_BLAST.jpg` | Rice | Rice Blast | `DIAGNOSED` | `#eef46b9f` | 529 ms | ResultView (Actionable Advisory) |
| **2** | `sample_03_RICE_BROWN_SPOT.jpg` | Rice | Rice Brown Spot | `REFER_EXTENSION_WORKER` | `#e2bd911b` | 161 ms | ReferView (Low Margin / Referral) |
| **3** | `sample_05_TOMATO_EARLY_BLIGHT.jpg` | Tomato | Tomato Early Blight | `REFER_EXTENSION_WORKER` | `#956a6092` | 173 ms | ReferView (Ambiguous Symptoms) |
| **4** | `sample_10_TOMATO_LEAF_CURL.jpg` | Tomato | Tomato Leaf Curl | `REFER_EXTENSION_WORKER` | `#8bb3df8d` | 533 ms | ReferView (Ambiguous Symptoms) |
| **5** | `sample_13_POTATO_EARLY_BLIGHT.jpg` | Potato | Potato Early Blight | `DIAGNOSED` | `#f7c649b3` | 263 ms | ResultView (Actionable Advisory) |
| **6** | `sample_14_POTATO_LATE_BLIGHT.jpg` | Potato | Potato Late Blight | `REFER_EXTENSION_WORKER` | `#ad8c249a` | 133 ms | ReferView (Ambiguous Symptoms) |
| **7** | `blurry_leaf.jpg` | Rice | Refer (Blurry) | `REFER_EXTENSION_WORKER` | `#0b696232` | 220 ms | ReferView (Quality: Blur Variance Failed) |
| **8** | `sample_18_OUT_OF_SCOPE.jpg` | Rice | Refer (Non-Leaf) | `REFER_EXTENSION_WORKER` | `#a7ec4131` | 178 ms | ReferView (Quality: Out-of-Scope Recognized) |

---

## 3. Layout Overflow Audit (5 Viewports x 2 Font Scales)

Scripted verification asserting `document.documentElement.scrollWidth <= window.innerWidth` across all 5 navigation tabs (`home`, `scan`, `my_crops`, `schemes`, `help`):

| Viewport Width | 1.0x Root Font Scale | 1.3x Root Font Scale | Horizontal Overflow Violations |
| :--- | :--- | :--- | :--- |
| **320 px** (Compact Phone) | **PASS** (scrollWidth = 320) | **PASS** (scrollWidth = 320) | 0 |
| **360 px** (Standard Android) | **PASS** (scrollWidth = 360) | **PASS** (scrollWidth = 360) | 0 |
| **393 px** (Modern Mobile) | **PASS** (scrollWidth = 393) | **PASS** (scrollWidth = 393) | 0 |
| **412 px** (Large Mobile / Pixel) | **PASS** (scrollWidth = 412) | **PASS** (scrollWidth = 412) | 0 |
| **480 px** (Phablet / Small Tablet) | **PASS** (scrollWidth = 480) | **PASS** (scrollWidth = 480) | 0 |

**Total Horizontal Overflow Violations:** **0** (100% compliant).  
**Screenshots Captured to `docs/screenshots/`:**
* `home_360_en.png`
* `home_360_ta.png`
* `home_412_en.png`
* `scan_flow_360.png`
* `advisory_guide_360.png`
* `screen_result_rice_blast_360.png`
* `screen_refer_blurry_360.png`

---

## 4. Folder Rename & Repository Hygiene Audit

* **Folder Renamed:** `ARMAGRI_MOBILE_GITHUB_SUBMISSION` -> `ARMAGRI_MOBILE`.
* **Reference Audit:** `git grep "ARMAGRI_MOBILE_GITHUB_SUBMISSION"` returns **0 matches** (codebase cleanly updated).
* **Files $\ge 50$ MB:** **0 files** (Largest file: 28.15 MB WASM SIMD runtime).
* **Top 15 Files by Size in `ARMAGRI_MOBILE`:**
  1. `28.15 MB` | `apps/web/android/app/src/main/assets/public/assets/ort-wasm-simd-threaded.jsep-Dt5UNR3U.wasm`
  2. `16.08 MB` | `apps/web/android/app/src/main/assets/models/armagri_vision_v2.pte`
  3. `16.06 MB` | `apps/web/android/app/src/main/assets/public/models/armagri_vision_v2.onnx`
  4. `16.06 MB` | `apps/web/public/models/armagri_vision_v2.onnx`
  5. `16.06 MB` | `models/armagri_vision_v3_backbone.onnx`
  6. `16.06 MB` | `apps/web/android/app/src/main/assets/models/armagri_vision_v2.onnx`
  7. `5.87 MB`  | `apps/web/android/app/src/main/assets/public/assets/lib-CQtLoqcy.js`
  8. `4.25 MB`  | `apps/web/android/app/src/main/assets/public/models/armagri_vision_v2_int8.onnx`
  9. `4.25 MB`  | `apps/web/public/models/armagri_vision_v2_int8.onnx`
  10. `4.25 MB` | `apps/web/android/app/src/main/assets/public/models/armagri_vision_int8.onnx`
  11. `4.25 MB` | `apps/web/public/models/armagri_vision_int8.onnx`
  12. `1.16 MB` | `apps/web/android/app/src/main/assets/public/assets/index-BBLjDRJL.js`
  13. `0.66 MB` | `package-lock.json`
  14. `0.40 MB` | `knowledge_base/diseases.json`
  15. `0.40 MB` | `packages/core/src/kb/data/diseases.json`
* **Forbidden Artifacts Verification:**
  * `.apk` files inside `ARMAGRI_MOBILE`: **0**
  * `.jks` / `.keystore` private keys: **0** (Stored outside in `D:\armagri\RELEASE\`)
  * `.pt` / `.pth` PyTorch weights: **0**
  * `node_modules`: **0**
  * `local.properties`: **0**
  * `.env` files: **0**
  * Nested `.git`: **0**
* **Secret & Token Scan:** Automated regex scan for Google/GitHub/OpenAI tokens: **0 secrets found**.
* **Hygiene Status:** **PASS (100% CLEAN)**.

---

## 5. Skimmable README Compliance

* **Structure:** Exact 8-part structure implemented in `ARMAGRI_MOBILE/README.md` and root `README.md`.
* **Single Download Link:** Exactly ONE primary download badge linking to `https://github.com/PoornaesshwarT/ArmAgri-Bharat/releases/latest/download/ArmAgri.apk`. Zero confusing alternative links.
* **Integrity Checksum Stated:** `84ac29e04065e09644be3873f57b71cd7c98557346d9607628d807cbdf9fd085`.
* **Real Screenshots Embedded:** Embedded 5 screenshots covering Home, Selection, Diagnosis, Advisory, and Tamil UI.

---

## 6. Production Signed Release APK

* **Artifact Location:** `D:\armagri\RELEASE\ArmAgri.apk` (outside the submission folder).
* **File Size:** **70,112,136 bytes** (66.86 MB).
* **SHA-256:** `84ac29e04065e09644be3873f57b71cd7c98557346d9607628d807cbdf9fd085`.
* **Keystore:** `D:\armagri\RELEASE\armagri-release-key.jks` (Notes in `RELEASE/KEYSTORE_NOTES.txt`).
* **Verification via `apksigner verify --verbose`:**
  * Scheme v2: **True**
  * Scheme v3: **True**
  * Signers: **1**
* **AAPT Badging Dump:**
  * Package Name: `com.armagri.app`
  * Version: `versionCode='1'`, `versionName='1.0'`
  * minSdk: `24` (Android 7.0+)
  * targetSdk: `36`
  * Permissions: Includes `android.permission.CAMERA` and `android.permission.READ_MEDIA_IMAGES`
  * Launchable Activity: `com.armagri.app.MainActivity`
* **Release Documentation:**
  * `D:\armagri\RELEASE\RELEASE_NOTES.md` generated.
  * `D:\armagri\UPLOAD_INSTRUCTIONS.md` generated with 3-step copy-paste guide.

---

## 7. Final Local Git State

* **Git Remote Check:** `git remote -v` is completely empty.
* **Local Commits Only:** Zero push commands executed.

---

## 8. Report Facts

* Generated `docs/REPORT_FACTS.md` with complete, verified numbers for presentation and report authoring.
