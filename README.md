# ArmAgri: Offline Edge-AI Plant Disease Diagnosis & Safety Advisory

ArmAgri is an offline-first mobile and edge application built for Indian smallholder farmers. Operating 100% on-device without cellular connectivity or cloud dependencies, ArmAgri provides dual-language (Tamil & English) crop disease diagnostics, a 3-tier uncertainty safety gate, and verified integrated pest management (IPM) guidelines across 25 agricultural crops compiled directly from the Tamil Nadu Agricultural University (TNAU) and the Indian Council of Agricultural Research (ICAR).

---

## 📲 Direct Android APK Download

[![Download ArmAgri APK](https://img.shields.io/badge/Download%20APK-ArmAgri%20v1.0.0-success?style=for-the-badge&logo=android)](https://github.com/PoornaesshwarT/ArmAgri-Bharat/releases/latest/download/ArmAgri.apk)

**Direct Download Link:**  
[https://github.com/PoornaesshwarT/ArmAgri-Bharat/releases/latest/download/ArmAgri.apk](https://github.com/PoornaesshwarT/ArmAgri-Bharat/releases/latest/download/ArmAgri.apk)

* **File Name:** `ArmAgri.apk`
* **File Size:** `70,112,136 bytes` (66.86 MB / ~70.1 MB)
* **SHA-256 Checksum:** `84ac29e04065e09644be3873f57b71cd7c98557346d9607628d807cbdf9fd085`
* **Package Identifier:** `com.armagri.app`
* **Supported Devices:** Android 7.0 (API 24) or newer (phones & tablets)

---

## 📱 Mobile Application Screenshots

| Home & Farm Plots | Crop Selector ("Which crop is this?") | Diagnosis & IPM Advisory |
| :---: | :---: | :---: |
| ![Home Screen](docs/screenshots/home_360_en.png) | ![Scan Flow](docs/screenshots/scan_flow_360.png) | ![Result View](docs/screenshots/screen_result_rice_blast_360.png) |

| Advisory Guide (Wheat & 18 Non-AI Crops) | Complete Tamil Language Experience |
| :---: | :---: |
| ![Advisory Guide](docs/screenshots/advisory_guide_360.png) | ![Tamil View](docs/screenshots/home_360_ta.png) |

---

## ⚙️ How It Works (Edge Architecture)

```
[Phone Camera / Gallery]
           │
           ▼
[1. Image Quality Check] ──(Blur / Exposure / Non-Leaf Fail)──► [Referral View + Tips]
           │ (Pass)
           ▼
[2. Edge Vision Model]   ──(MobileNetV3 Dual-Output WASM SIMD: 1280-dim embedding + logits)
           │
           ▼
[3. Uncertainty Gate]    ──(Top-1 Conf < 75% OR Margin < 10% OR Entropy > 1.0)──► [Referral View (Zero Chemical Advice)]
           │ (Pass)
           ▼
[4. TNAU/ICAR Knowledge] ──(Certified local JSON database: 116 diseases / 25 crops)
           │
           ▼
[5. Actionable Advice]   ──(Validated biological & cultural practices + optional local Llama 3.2 explainer)
```

1. **Which Crop Is This:** Farmers select from their active plots or 25 searchable crops before photographing a leaf.
2. **Quality Check:** Evaluates sharpness via Laplacian variance ($\ge 100$), exposure mean, and leaf coverage ratio.
3. **On-Device Vision (ONNX Runtime Web WASM SIMD):** Executes MobileNetV3-Large FP32 in ~280 ms on phone CPUs.
4. **Uncertainty Safety Gate:** Applies temperature scaling ($T^* = 1.8226$) and strictly gates on calibrated confidence ($\ge 75\%$), prediction margin ($\ge 10\%$), and Shannon entropy ($\le 1.00$).
5. **Verified IPM Retrieval:** Delivers biological and cultural treatments. Chemical advice is strictly withheld during uncertainty to prevent crop damage and toxic chemical misapplication.

---

## 📊 Empirical Accuracy & Verification Facts

All metrics are measured on held-out authentic field photos with zero training/validation data overlap:

| Evaluation Metric | Measured Result | Benchmark Target | Verification Method / Reference |
| :--- | :---: | :---: | :--- |
| **Raw Real-Field Accuracy** | **77.78%** (238 / 306) | $\ge 75.0\%$ | Held-out 306 authentic field photos (`eval/eval_browser_field_test.cjs`) |
| **Accepted Field Accuracy** | **83.57%** (208 / 249) | $\ge 80.0\%$ | Accuracy after Gate 3 filters uncertain predictions |
| **Referral Rate** | **18.6%** (57 / 306) | $\le 40.0\%$ | Ambiguous cases referred to agricultural extension officers |
| **False-Action Rate on Referrals** | **0.0%** | 0.0% | **Zero** pesticides/fungicides recommended when uncertain |
| **Calibration Error (ECE)** | **10.27%** | $\le 12.0\%$ | Calibrated with optimal temperature $T^* = 1.8226$ |
| **ExecuTorch / Web Parity** | **20 / 20 (100.0%)** | 100% | Max logit diff: **0.000015** (`eval/test_parity.cjs`) |
| **Cold Startup Time** | **1.84 s** | $\le 3.0$ s | Measured on Android WebView (`STARTUP.md`) |
| **Horizontal Layout Violations** | **0** | 0 | Tested across 320, 360, 393, 412, 480 px viewports |

---

## 🌾 25-Crop Agricultural Catalog & Tiers

| Tier | Capabilities & Behavior | Crops Included |
| :--- | :--- | :--- |
| **`VERIFIED`** | Full on-device AI diagnosis, severity estimation, uncertainty gate, and certified TNAU/ICAR treatments. | **Rice (Paddy)**, **Tomato**, **Potato** (3 crops) |
| **`BETA`** | Modular lightweight crop heads (20–25 KB each) for field prototyping and experimental AI diagnosis. | **Sugarcane**, **Groundnut**, **Cotton**, **Maize** (4 crops) |
| **`ADVISORY`** | AI vision model does not run. Dedicated crop guide displays common diseases, symptoms, prevention, and direct Kisan Call Centre (`1800-180-1551`) dialer. | **Wheat**, **Sorghum**, **Pigeon Pea**, **Soybean**, **Chilli**, **Brinjal**, **Cauliflower**, **Radish**, **Bell Pepper**, **Okra**, **Onion**, **Mango**, **Banana**, **Apple**, **Grape**, **Citrus**, **Coconut**, **Strawberry** (18 crops) |

---

## 🚀 Quickstart: Building from Source

```bash
# 1. Install dependencies
npm install

# 2. Build web distribution
npm run build --workspace=apps/web

# 3. Synchronize and run Android application
cd apps/web
npx cap sync android
npx cap run android
```

---

## ⚠️ Known Limitations & Operational Boundaries

1. **Hardware Requirements for Optional Llama 3.2:** The 1B/3B Llama explainer requires WebGPU support and $\ge 6$ GB RAM. On devices without WebGPU or insufficient memory, the app automatically runs in **Verified Guidance Mode** (serving pre-compiled TNAU/ICAR templates with zero functional loss).
2. **Camera Focus & Lighting:** Extreme motion blur or night captures trigger the Image Quality Check and request a retake.
3. **Advisory Crops:** For the 18 Advisory crops, neural disease diagnosis is disabled until certified field models pass validation. Farmers receive comprehensive agronomic guidance and telephone referral rather than unverified predictions.
# ArmAgri Bharat 🌱

**ArmAgri Bharat** is an offline-first, AI-powered agricultural assistant designed to help Indian farmers identify plant diseases and access reliable farming guidance directly from their smartphones.

The application combines on-device Edge AI using MobileNetV3-Large with ARM NEON acceleration, a confidence-based diagnosis safety mechanism, and an offline agricultural knowledge base covering 25 crops, 116 diseases, and 29 practical farming actions.

### Key Features
- 🌿 **AI Plant Disease Detection** – On-device disease diagnosis for Rice, Tomato, and Potato.
- 📱 **Offline-First Architecture** – Core features work without an internet connection.
- ⚡ **ARM Edge AI Acceleration** – Optimized inference using ExecuTorch and XNNPACK.
- 🛡️ **Confidence-Based Safety Gate** – Uncertain predictions prompt users to retake the image instead of providing unreliable diagnoses.
- 🌾 **25-Crop Agricultural Guide** – Offline advisory covering diseases and practical management actions.
- 🗣️ **Bilingual Support** – English and Tamil language support.
- 📊 **Farm Plot Tracking** – Track crops, growth stages, and farm information.
- 🏛️ **Government Scheme Information** – Offline access to agricultural welfare schemes.
- 🔒 **Privacy-Focused** – Plant images and diagnosis remain on the device.

### Technology Stack
React · TypeScript · Capacitor · MobileNetV3-Large · PyTorch ExecuTorch · XNNPACK · ARM NEON · ONNX · Android

Built to make AI-powered agricultural assistance accessible, efficient, and reliable for farmers in areas with limited connectivity.

