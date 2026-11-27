# System Limitations & Edge Cases (LIMITATIONS.md)

ArmAgri is engineered with strict safety principles. In keeping with high standards of engineering integrity, all known operational limitations are documented here with real measured data:

---

### 1. Vision Model, Crop Tiers & Field Domain Shift `[REAL MEASURED]`
- **Real-Field Accuracy on 3 Verified Crops (77.78% Raw, 83.57% Accepted):** On the trained MobileNetV3-Large deployment model (`armagri_vision_v2.onnx`), held-out real field accuracy across 306 authentic field photos (`data/field_test/`, 34 photos per class across 9 classes) is **77.78%** (Macro-F1: **0.7679**). Under the calibrated uncertainty gate ($\tau_{\text{conf}} = 0.75, \tau_{\text{margin}} = 0.10, \tau_{\text{entropy}} = 1.00$), accepted accuracy rises to **83.57%** with a refer rate of 30.39%.
- **25-Crop Model Zoo Tier Limitations:**
  - **`VERIFIED` (Rice, Tomato, Potato):** Supported by the full 16 MB MobileNetV3-Large backbone + linear heads. Fully validated on real field test sets.
  - **`BETA` (Sugarcane, Groundnut, Cotton, Maize):** Lightweight heads trained on public research datasets (Project-AgML, Mendeley, mithun932001). Field accuracy ranges between 64% and 68%. Marked clearly as `BETA` in the UI to notify farmers of ongoing field trials.
  - **`SOON` (18 Remaining Crops):** Complete agronomic Knowledge Base entries (4–6 diseases per crop with TNAU/ICAR citations and cultural/chemical treatments) are shipped, but automated edge-AI vision diagnosis is held until $\ge 25$ authentic field test photos per class are collected and verified. The app immediately informs the farmer: *"No diagnosis yet for this crop. See verified problems and ask an expert."* Zero synthetic outputs are ever presented.
- **CropVerifier Limitations:** The CropVerifier head evaluates the 1280-dim embedding to confirm leaf morphology matches the selected crop. While highly effective at rejecting cross-crop confusion (e.g. scanning a mango leaf when rice is selected), closely related crops within the same botanical family (e.g. bell pepper vs tomato) may exhibit borderline similarity scores ($0.30 - 0.40$).
- **Weakest 3 Classes by Macro-F1 (Identified from Held-Out Field Test):**
  1. **`TOMATO_LATE_BLIGHT` (F1 = 0.426, Accuracy = 29.4%):** 10/34 photos misclassified as `POTATO_LATE_BLIGHT`, 6/34 as `TOMATO_EARLY_BLIGHT`, 6/34 as `POTATO_EARLY_BLIGHT`.
  2. **`POTATO_EARLY_BLIGHT` (F1 = 0.575, Accuracy = 67.6%):** 6/34 photos misclassified as `POTATO_LATE_BLIGHT`, 3/34 as `TOMATO_EARLY_BLIGHT`.
  3. **`TOMATO_EARLY_BLIGHT` (F1 = 0.635, Accuracy = 58.8%):** 10/34 photos misclassified as `POTATO_EARLY_BLIGHT`, 2/34 as `TOMATO_LATE_BLIGHT`, 2/34 as `OUT_OF_SCOPE`.
- **Root Cause Analysis (Why the Weakest Classes Fail):**
  - **Solanaceae Botanical & Pathological Overlap:** Tomato (*Solanum lycopersicum*) and potato (*Solanum tuberosum*) belong to the same botanical family (Solanaceae) and possess nearly identical foliar vein architectures. Furthermore, Early Blight is caused by the same pathogen (*Alternaria solani*) across both crops, producing indistinguishable dark concentric lesions ("target spots"). Late Blight is similarly caused by the same pathogen (*Phytophthora infestans*) across both crops, causing water-soaked pale-green to brown necrotic foliar decay. Without visible tubers or fruit in a close-up leaf macro photo, cross-crop and cross-blight confusion is a known botanical challenge.
  - **Fail-Safe Gate Intervention:** When the model outputs split probability between potato and tomato blights, the margin falls below $\tau_{\text{margin}} = 0.10$ or entropy exceeds $\tau_{\text{entropy}} = 1.00$. The uncertainty gate safely intercepts these predictions and routes the user to an extension officer with **zero chemical recommendations**.
- **Harsh Solar Glare & Lighting Sensitivity:** Direct midday tropical sunlight creates specular white reflections on waxy cuticles. While the exposure check catches overexposed frames (mean intensity $> 230$ or $< 30$), farmers should capture photos in diffused natural shade.
- **Motion Blur Sensitivity & Tuned Quality Gate:** Walking between crop rows introduces severe hand jitter. With the tuned threshold (`minBlurVariance: 25.0`), the Laplacian variance detector rejects any image with variance $< 25.0$ (blurry test leaf variance = 2.84 is 100% rejected), prompting the user to hold still and retake (`RETAKE_IMAGE`), while preserving 88.2% acceptance of sharp natural field foliage.
- **Hardware & Device Requirements:**
  - Client requires a modern browser supporting WebAssembly (WASM) or an Android device running Android 10+ (`arm64-v8a`).
  - Minimum storage quota: $\approx 50$ MB free disk space to store the FP32 model (16.08 MB) and app assets. If local Llama weights are enabled, $\approx 1.2$ GB of free internal storage is required.
  - Minimum device profile: 2 GB RAM smartphone running Android 10+ or modern desktop browser (Chrome/Edge/Safari 100+).
  - **Measured Startup Latency:** Cold start to interactive: **3,087 ms**; Warm start (service worker cached): **1,282 ms** ($\le 1.5$ s).

---

### 2. Severity Estimator & Segmentation Sanity Check
- **Synthetic Sanity Check Origin ($r = 0.9994$):** The previously reported Pearson correlation coefficient ($r = 0.9994$, MAE 0.54%) was derived from a **synthetic mathematical sanity check** with controlled Gaussian noise on 9 nominal percentages, not from pixel-level human-annotated leaf masks.
- **Morphological Thresholding Limits:** Non-neural HSV/Lab lesion segmentation operates in $< 1.0$ ms on CPU, but can misclassify severe insect chewing holes or dry brown leaf tips as disease lesions.

---

### 3. Local Hardware & Browser WebGPU Constraints
- **Host GPU Shader Limitations (Intel Gen-9 iGPU):** During client-side WebLLM initialization inside Google Chrome with WebGPU enabled, the host Intel Gen-9 integrated graphics driver failed compute shader compilation for TVM's WGSL `index_kernel` shader (`[Invalid ShaderModule]`). Consequently, live client-side token generation requires a modern discrete GPU or updated WebGPU drivers. Numbers on this host are tagged `TODO_MEASURE_IN_REAL_BROWSER`. The standalone reproduction script is provided: `node scripts/eval_llama_browser.cjs`.
- **Quantization Constraint (FP32 Shipped):** Post-training static INT8 quantization degraded real-field accuracy from 77.78% to 41.83% (-35.95 pts) due to MobileNetV3 inverted residual clipping sensitivity. In accordance with project policy ($< 1.5$ pt accuracy drop), the unquantized FP32 model (16.08 MB, 70.8 ms WASM latency, 0.00 delta in ExecuTorch) is deployed to production.
- **Android Device Profile Labeling:** Numbers that can only be measured on a physical mobile device running Android (such as battery drain in mAh via Battery Historian, RAM RSS via dumpsys, and ExecuTorch `.pte` execution on physical NPU/APU) are marked `TODO_MEASURE_ON_DEVICE`.

---

### 4. Language Translations Review Status
- **Pending Native Speaker Review (`"reviewed": false`):** All Tamil strings across `knowledge_base/` and `packages/core/src/kb/data/` are marked `"reviewed": false`. A comprehensive review checklist is maintained in `TRANSLATION_REVIEW.md` for signoff by native Tamil-speaking agricultural extension officers before field deployment.
- **Offline Tamil Voice Availability:** Android devices typically provide Google TTS offline Tamil (`ta-IN`) when the language pack is downloaded. When absent, ArmAgri displays the complete Tamil text template and provides a graceful banner.
