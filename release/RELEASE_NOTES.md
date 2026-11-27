# ArmAgri Mobile v1.0.0 Release Notes

**Build Date:** November 26, 2026  
**Artifact:** `ArmAgri.apk`  
**Package:** `com.armagri.app`  
**Target:** Production Release (Signed, Standalone Offline Edge-AI)

---

## Binary Integrity & Verification
- **File Name:** `ArmAgri.apk`
- **File Size:** `70,112,136` bytes (66.86 MB)
- **SHA-256 Checksum:** `84ac29e04065e09644be3873f57b71cd7c98557346d9607628d807cbdf9fd085`
- **Min Android SDK:** 24 (Android 7.0 Nougat or newer)
- **Target Android SDK:** 36
- **Architecture ABIs:** `arm64-v8a`, `armeabi-v7a`, `x86`, `x86_64`
- **Signature Schemes:** APK Signature Scheme v2 (True), Scheme v3 (True)
- **Keystore:** Signed with private RSA-2048 key (`D:\armagri\RELEASE\armagri-release-key.jks`)

---

## What is Inside this APK
1. **Zero-Cloud Offline Plant Disease Diagnosis:**
   - Powered by ONNX Runtime Web WASM SIMD executing locally in Android WebView.
   - 77.78% raw real-field accuracy, 83.57% accepted accuracy across 306 authentic held-out field photos.
2. **Dual-Language Tamil & English UI:**
   - Instant language toggling with bundled Tamil translations and Noto Sans Tamil typography.
3. **25-Crop Agronomic Coverage:**
   - 3 Verified crops (Rice, Tomato, Potato) with live on-device neural diagnosis.
   - 4 Beta crops (Sugarcane, Groundnut, Cotton, Maize) with lightweight modular classification heads.
   - 18 Advisory crops with certified TNAU / ICAR integrated pest management guides and direct Kisan Call Centre (1800-180-1551) referral.
4. **P0 Fixes Included in this Release:**
   - Enforced 3-step scan workflow ("Which crop is this?" -> Camera -> Review & Diagnose).
   - Fully decoupled scan crop from advisory guide browsing.
   - Real Android camera launch via `@capacitor/camera` with gallery upload fallback.
   - Clean `<ErrorView>` error recovery without disguising model failures as unconfirmed plant diagnoses.
