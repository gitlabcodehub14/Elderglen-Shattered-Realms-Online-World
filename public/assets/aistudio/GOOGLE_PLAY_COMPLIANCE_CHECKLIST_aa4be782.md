# Google Play Developer Console Compliance & Setup Checklist

This checklist is tailored specifically to **Elderglen** (`com.aistudio.elderglen.qrzmwx`) so you can complete Google Play Console app setup smoothly and maintain 100% policy compliance.

---

## 1. Pre-Submission Technical Audit (Already Configured in Code)

Verify these project baselines before generating your release App Bundle (`.aab`):

- **Unique Application ID**: `com.aistudio.elderglen.qrzmwx` in `app/build.gradle.kts` (`namespace` remains `com.example`).
- **SDK Targets**: `minSdk = 24`, `targetSdk = 36`, `compileSdk = 36` (meets current Google Play target API requirements).
- **Minimal Permissions (`AndroidManifest.xml`)**:
  - Zero dangerous or broad permissions declared (`READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE`, `MANAGE_EXTERNAL_STORAGE`, `REQUEST_INSTALL_PACKAGES`, `QUERY_ALL_PACKAGES`, `SYSTEM_ALERT_WINDOW`, SMS/Call Log, Accessibility, and Location are all absent).
  - Character `.json` Export & Import uses Android's zero-permission **Storage Access Framework (SAF)** (`ActivityResultContracts.CreateDocument` & `ActivityResultContracts.OpenDocument`).
  - `INTERNET` permission is intentionally omitted while `ServerConfig.ENABLE_ONLINE_MULTIPLAYER = false`.
- **No Ad SDKs / No Monetization Violations**: No advertising or mediation SDKs are included.
- **No Dynamic Code Loading (DCL)**: All game logic and assets are compiled statically inside the app bundle.
- **Original IP & Assets**: All world names, skills, items, quests, enemies, typography (`Cinzel`, `Spectral`, `JetBrains Mono`), launcher icons (`mipmap-*` + adaptive XML), and artwork (`res/drawable/img_*.jpg`) are 100% original.

---

## 2. Exporting Your Release Bundle (`.aab`)

1. Open the **Settings / Export** menu in AI Studio (or build locally via Gradle).
2. Ensure `versionCode` and `versionName` in `app/build.gradle.kts` are incremented for every new upload to Google Play Console (`versionCode = 1`, `versionName = "1.0"` for your initial release).
3. Generate the signed **Android App Bundle (`.aab`)**—Google Play requires `.aab` (not `.apk`) for new app submissions.

---

## 3. Step-by-Step Google Play Console App Setup Walk-Through

### Step A: Create the App
1. Sign in to **Google Play Console** and click **Create app**.
2. Fill in the initial details:
   - **App name**: `Elderglen` *(must remain ≤ 30 characters, no emojis, no ALL CAPS, no promotional words like "Free" or "Best")*.
   - **Default language**: `English (United States)` (or your target locale).
   - **App or game**: Select **Game**.
   - **Free or paid**: Select **Free** (or **Paid** if you choose to sell it upfront).
3. Accept the **Developer Program Policies** and **US export laws** declarations, then click **Create app**.

### Step B: Complete "App content" Declarations (Dashboard → App content)
Work through each card in the **Policy and programs → App content** section:

1. **Privacy policy**:
   - Even though Elderglen stores all data locally on-device via Room SQLite and has no backend servers active, Google Play requires a valid public Privacy Policy URL on store listings (or for your Creator Program profile).
   - State clearly in your policy that character saves are stored locally on the user's device and exported JSON files are user-initiated via the system file picker.
2. **App access**:
   - Select **"All functionality is available without special access"** (no login wall, no account required, fully offline).
3. **Ads**:
   - Select **"No, my app does not contain ads"**.
4. **Content rating (IARC Questionnaire)**:
   - Category: **Role-Playing / Adventure Game**.
   - Answer all questions truthfully regarding dark fantasy / occult / necromancy / suggestive-tone dialogue themes so Google Play's **IARC Content Rating** system assigns the accurate regional store rating (ESRB, PEGI, USK, etc.).
   - *Google Play Creator Program Note*: Even though your target audience is **18+ ONLY** and the app enforces an in-app **18+ Age Verification Gate**, Google Play Creator Program rules prohibit explicit adult/pornographic/nudity/graphic-gore content inside the app itself (enforcing a PG-13 content ceiling on visuals/text). For explicit adult-only content beyond PG-13, distribute outside the Creator Program in accordance with standard Google Play Developer Program mature-content policies.
   - User interaction / Online features: Answer **No** while `ServerConfig.ENABLE_ONLINE_MULTIPLAYER = false` (no live chat, no multiplayer, no location sharing).
   - Save and apply the resulting rating.
5. **Target audience and content (CRITICAL FOR 18+ ONLY)**:
   - Select **ONLY `18 and over`** (leave every under-18 bracket unchecked).
   - Select **No** if asked whether your store listing or app appeals to children (**Designed for Families** = No).
   - Elderglen already includes a mandatory **Adults Age 18+ ONLY** gate screen on first launch (`AdultGateScreen`), an `18+` badge on the title screen, and matching Privacy/Terms clauses.
6. **News apps / COVID-19 / Government apps / Financial features**:
   - Select **No** / **Not applicable** for all of these.
7. **Data safety**:
   - Answer **Does your app collect or share any of the required user data types?** → **No** (all Room SQLite persistence and SAF JSON export/import stay strictly on the user's device while multiplayer is disabled).
   - *Reminder*: When you flip `ServerConfig.ENABLE_ONLINE_MULTIPLAYER = true` in a future update, revisit **Data safety** and **App access** to declare server-synced player profiles, chat, and `INTERNET` usage.

### Step C: Store Listing Setup (Grow → Store presence → Main store listing)
1. **App name**: `Elderglen`
2. **Short description** (≤ 80 chars, truthful, no buzzwords):
   - Example: `Offline dark anime fantasy RPG with local saves and portable JSON heroes.`
3. **Full description**:
   - Accurately describe offline single-player exploration, **20 skills** (including Archery, Spellweaving, Arrowcraft, Sigilcraft, Fabrication, Spirituality, Bountycraft, Necromancy, Soulbinding monster companions, and Waterways skiff navigation), gathering, forging, quests, local Room storage, and JSON save export/import. Do not reference third-party trademarks or claim unreleased multiplayer features as currently active.
   - *Edition Scope*: This root project is the **Inside Google Play Creator Program Edition** (18+ target audience + PG-13 content ceiling, outputting `app/Elderglen.apk`). The standalone `/Elderglen_Mature_Update/` directory contains the separate **Outside Distribution (Mature 18+ Dark Horror)** project and its `Elderglen_Mature_Update/app/Elderglen_Mature18.apk` build.
4. **Graphics Assets** (available to inspect in `/graphics_assets/`):
   - **App icon (512×512 PNG)**: Use/upscale `graphics_assets/artwork/img_app_crest.jpg` as PNG.
   - **Feature graphic (1024×500 PNG/JPG)**: Crop/scale `graphics_assets/artwork/img_elderglen_banner.jpg`.
   - **Phone & Tablet Screenshots**: Capture gameplay screenshots directly from the Streaming Emulator or Android device (minimum 2–4 clean screenshots showing the world viewport, skills/inventory HUD, world atlas, and character export/import modal).

### Step D: Testing & Production Release
1. Go to **Testing → Internal testing** (recommended first!) or **Closed testing**.
2. Click **Create new release**, upload your `.aab` file, add release notes (e.g., `"Initial offline release of Elderglen with local Room storage and JSON save export/import."`), and click **Next → Save → Roll out**.
3. Verify the **Pre-launch report** (checks crash logs, layout across screen sizes, and security/manifest hygiene) before promoting to **Production**.

---

## 4. Future Update Checklist (When Re-Enabling Multiplayer Add-On)

If you later enable `ServerConfig.ENABLE_ONLINE_MULTIPLAYER = true`:
1. Restore `<uses-permission android:name="android.permission.INTERNET" />` in `app/src/main/AndroidManifest.xml`.
2. Configure `ServerConfig.FUTURE_SHARD_ENDPOINT_URL` to use HTTPS with valid TLS certificates.
3. Update Google Play Console **Data safety**, **Content rating** (users interact/share info), and **Privacy policy** before rolling out the multiplayer update.
