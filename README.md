# Macau Macros · 澳門卡路里

A calorie and macro tracker built for Macau: food from cha chaan tengs, Macanese restaurants and dim sum places, plus packaged products from supermarkets like Royal (來來) and San Miu (新苗) and convenience stores like Circle K and 7-Eleven.

It's an installable web app (PWA). It works offline and keeps all your data on your device.

<p>
  <img src="docs/screenshots/theme-dark.jpg" width="220" alt="Dark theme">
  <img src="docs/screenshots/theme-paper.jpg" width="220" alt="Paper theme">
  <img src="docs/screenshots/theme-android.jpg" width="220" alt="Android theme">
</p>

## Features

- **Barcode scanning** with the phone camera (ZXing), or from a photo, or by typing the number. Barcodes are looked up in your own foods first, then in [Open Food Facts](https://world.openfoodfacts.org), which has good coverage of products sold in Hong Kong and Macau.
- **Nutrition-label OCR.** If a product isn't in any database, take a photo of the label 營養資料 and the app reads the numbers for you. It uses Tesseract.js with English and Traditional Chinese, and understands HK/Macau "1+7" labels, mainland labels and Portuguese labels (kJ/kcal, per 100 g vs per serving, salt to sodium). After that, scanning the same barcode finds the product straight away.
- **Macau food database.** About 140 dishes and products with typical-portion estimates: 葡撻, 豬扒包, 免治, 非洲雞, 木糠布甸, 杏仁餅, 牛肉乾, 菠蘿油, 奶茶, 鴛鴦, 雲吞麵, 叉燒飯, dim sum, street food, chains and supermarket staples. You can search in English, 中文, Português or Jyutping-style romanisation (e.g. `zyu paa baau`).
- **Browse by store or restaurant.** Supermarkets (Royal, San Miu, Seng Cheong, 24K, New Yaohan…), convenience stores, pharmacies, souvenir bakeries (Koi Kei, Choi Heong Yuen, Lord Stow's), restaurants and chains. You can tag your own products with the stores that sell them.
- **Diary** with breakfast, lunch, dinner and snacks. It shows Goal − Food + Exercise = Remaining, macro progress, water, exercise (including hiking the Coloane trails), copy-yesterday and a sodium warning.
- **Goals** are calculated with Mifflin–St Jeor (TDEE plus a weekly-rate deficit or surplus). You can set a custom macro split or a manual calorie goal.
- **Progress screen** with 7- and 30-day calorie charts, average macros, a weight log, your logging streak and your most-logged foods.
- **Food packs.** Export the products you've added as a JSON pack so friends can import them. There's also a full backup and restore.
- **Three languages:** English, 繁體中文 and Português.

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
```

Phone cameras only work over HTTPS. To test on a phone on the same Wi-Fi:

```bash
HTTPS=1 npm run host   # then open https://<your-pc-ip>:5173 on the phone and accept the certificate
```

Production build: `npm run build` (output goes to `dist/`). The included GitHub Actions workflow deploys to GitHub Pages once Pages is enabled with "GitHub Actions" as the source.

## Android app (APK)

Download the APK from the [Releases](../../releases) page and open it on your phone. You'll need to allow installs from your browser or file manager. The app asks for camera access the first time you scan.

To build it yourself, you need JDK 21 and the Android SDK:

```bash
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug
# -> android/app/build/outputs/apk/debug/app-debug.apk
```

### Auto-update

On launch, the Android app checks this repo's latest GitHub release. If the release has a newer version, the app offers to download and install it. Settings → Version also has "Check for updates".

To publish an update from the PC that holds the signing key:

```bash
npm run release -- patch "What changed"   # or minor / major / 1.2.3
```

This bumps the version in `package.json` (Android reads its version from there) and builds a **signed** APK. Then it commits, tags, pushes and creates a GitHub release with the APK attached.

> **Keep `android/release.keystore` and `android/keystore.properties` backed up.** They are git-ignored. Every update must be signed with the same key, or Android will refuse to install it over the existing app.

There's also an optional cloud build (`.github/workflows/android-release.yml`). To use it, add the key as repo secrets: `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`.

The Android app is the same web app running inside a Capacitor shell. Food lookups and label OCR need an internet connection; your diary works offline.

## Data notes

- The values in the Macau database are **estimates for typical portions**. Restaurant portions vary. Chain items are approximate, so check the chain's own nutrition info for exact numbers.
- Open Food Facts data is © Open Food Facts contributors, under the ODbL licence. You can add products you scan back to Open Food Facts from the app.
- Everything you log stays in your browser's local storage.

## Stack

React 19, TypeScript, Vite, Tailwind CSS v4, Zustand, @zxing/browser, Tesseract.js, Recharts, vite-plugin-pwa.
