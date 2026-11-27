# GitHub Release & APK Download Setup Guide for ArmAgri

This guide explains how to publish the **ArmAgri Android Mobile App APK** to your public GitHub repository (`https://github.com/PoornaesshwarT/ArmAgri-Bharat`) so judges, evaluators, and farmers can download and install the app with one click.

---

## Direct APK Download Link

Once the release is created, this direct link will immediately download the APK on any Android phone:

👉 **[Download ArmAgri for Android](https://github.com/PoornaesshwarT/ArmAgri-Bharat/releases/latest/download/ArmAgri.apk)**

```
https://github.com/PoornaesshwarT/ArmAgri-Bharat/releases/latest/download/ArmAgri.apk
```

---

## Step-by-Step: How to Upload the APK to GitHub Releases

1. **Push your repository code to GitHub:**
   ```bash
   git init
   git add .
   git commit -m "feat: complete offline edge-AI mobile app for Android"
   git branch -M main
   git remote add origin https://github.com/PoornaesshwarT/ArmAgri-Bharat.git
   git push -u origin main
   ```

2. **Open GitHub Releases in your browser:**
   - Go to: `https://github.com/PoornaesshwarT/ArmAgri-Bharat/releases`
   - Click the **"Draft a new release"** (or **"Create a new release"**) button.

3. **Fill in the Release Details:**
   - **Choose a tag:** Type `v1.0.0` and click **"Create new tag: v1.0.0 on publish"**.
   - **Target:** `main`
   - **Release title:** `ArmAgri v1.0.0 — Offline Edge-AI Plant Disease Diagnostic App`
   - **Release description:** Copy and paste the template below:

   ```markdown
   ## 🌾 ArmAgri: Zero-Cloud Edge-AI Mobile Application

   ### 📱 Instant Android APK Installation
   - Click `ArmAgri.apk` below to download the app directly to your Android device.
   - 100% Offline: Operates without internet connectivity in rural farmland.
   - Tested on Android 10+ (API level 29 through 35).

   ### 🌟 Key Features
   - **Real Android Camera Integration:** Live leaf photo capture with guided leaf framing, preview confirmation, and retake support.
   - **Gallery Upload:** Diagnostic support for existing leaf photos from your phone gallery.
   - **9-Stage Safety Pipeline:** Quality check → Vision feature extractor → Severity estimation → Gate → Certified TNAU/ICAR Knowledge Base → Vernacular formatting → Local storage.
   - **25 Crops Covered:**
     - Verified AI Vision: Rice (Paddy), Tomato, Potato.
     - Beta Diagnostic Heads: Sugarcane, Groundnut, Cotton, Maize.
     - Certified Advisory Guide: 18 additional crops (Chilli, Banana, Mango, Turmeric, Blackgram, etc.).
   - **Bilingual Interface:** Full Tamil (தமிழ்) & English vernacular UI with offline Text-to-Speech (TTS).
   - **Helpline:** Direct dialer to Kisan Call Centre (1800-180-1551).
   ```

4. **Attach the Binary APK File (CRITICAL):**
   - In the **"Attach binaries by dropping them here or selecting them"** box, upload:
     ```
     release/ArmAgri.apk
     ```
   - **IMPORTANT:** Ensure the uploaded asset filename is exactly `ArmAgri.apk` so that the one-click download link (`.../releases/latest/download/ArmAgri.apk`) works immediately.

5. **Publish the Release:**
   - Check **"Set as the latest release"**.
   - Click the green **"Publish release"** button.

---

## Android Phone Installation Guide (For Judges & Evaluators)

When installing `ArmAgri.apk` on an Android phone:

1. **Download the APK:**
   - Open Chrome on your Android phone and visit:
     `https://github.com/PoornaesshwarT/ArmAgri-Bharat/releases/latest/download/ArmAgri.apk`
   - The file `ArmAgri.apk` will start downloading.

2. **Handle Android Security Notice ("Install Unknown Apps"):**
   - Tap on the downloaded file or tap **Open**.
   - If Chrome warns: *"For your security, your phone is not allowed to install unknown apps from this source"*:
     1. Tap **Settings**.
     2. Toggle **Allow from this source** to **ON**.
     3. Tap the back arrow.
   - If Google Play Protect warns: *"Unrecognised app / Play Protect doesn't recognise this app's developer"*:
     - Tap **More details** (or small arrow).
     - Tap **Install anyway**.

3. **Launch ArmAgri:**
   - Tap **Install**, then tap **Open**.
   - When prompted for **Camera Permission**, tap **"While using the app"** or **"Allow"**.
   - You can now photograph any crop leaf (or choose one from your gallery) to test instant offline diagnosis!
