# Google Play Developer Console Compliance & Publishing Checklist

**Application:** Elderglen: Shattered Realms —— Online World (`v1.2.0`, `versionCode: 3`)  
**Google Play Package ID:** `com.elderglen.shatteredrealms.onlineworld` *(PG-13 Citadel Edition)*  
**Outside Distribution Package ID:** `com.elderglen.shatteredrealms.onlineworld.frontier` *(18+ Frontier Edition — website download only, NOT submitted to Google Play)*

---

## 1. Edition Separation (Critical Before Upload)

- [ ] **Submit ONLY the PG-13 Citadel APK/AAB (`com.elderglen.shatteredrealms.onlineworld`) to Google Play.** Never upload the 18+ Frontier Edition to Google Play Console; keep the 18+ build exclusively behind your website's age-verification flow (`POST /api/verify-age-18plus`).
- [ ] Verify **100% Mechanical Parity** across both editions (Guilds & Clans, Shared Vault logs, Spirit-Kin companions, emotes, hit splats, offline/online toggles) while keeping PG-13 dialogue, shaders, and store visuals compliant with Teen / PG-13 ratings.
- [ ] Confirm zero personal developer PII (real names, personal emails, home addresses) appears inside Android manifests, `strings.xml`, assets, or legal pages.

---

## 2. Google Play Account & Entity Verification

- [ ] **Create/Verify Play Developer Account** under your Operating Entity (see `OPERATING_ENTITY_SETUP_CHECKLIST.md`).
- [ ] Confirm **D-U-N-S Number** and organization verification documents (Articles of Organization + EIN letter + website domain verification) are approved in **Developer account -> Account details**.
- [ ] Set up your **Public Developer Profile** (Studio Name, official website URL, role-based support email such as `support@yourstudio-domain`).
- [ ] Verify **Payments Profile & Tax Info** (W-9 / entity tax profile) if you plan to accept optional monetization or paid app distribution later.

---

## 3. Build, Target SDK & App Signing Requirements

- [ ] **Target API Level:** Ensure `targetSdkVersion` meets current Google Play mandates (Android 14 / API 34 minimum; target API 35 for new submissions after Google's annual August deadline).
- [ ] **Build Format:** Generate a signed **Android App Bundle (`.aab`)** for Google Play upload using a dedicated upload keystore (keep your upload `.jks` backed up safely offline — never commit keystores or passwords to Git).
- [ ] **Play App Signing:** Opt in to **Google Play App Signing** on first release so Google manages the distribution key cleanly.
- [ ] **Version Increment Rule:** Confirm `versionCode` strictly increases on every upload (`versionCode: 3` -> `4`, etc.) and `versionName` matches (`1.2.0`).
- [ ] **Permissions Check:** Verify `AndroidManifest.xml` declares ONLY minimal permissions (`INTERNET`, `ACCESS_NETWORK_STATE`, `VIBRATE`, `WAKE_LOCK`). Confirm **zero** restricted permissions (`READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE`, `ACCESS_FINE_LOCATION`, `CAMERA`, `RECORD_AUDIO`, `READ_CONTACTS`, `REQUEST_INSTALL_PACKAGES`).

---

## 4. App Content Declarations (Play Console Left Sidebar -> Policy -> App Content)

Complete every required declaration before pushing to Production:

- [ ] **Privacy Policy:** Paste your live public HTTPS URL hosting `PRIVACY_POLICY.md`.
- [ ] **App Access:** Select *"All functionality is available without special access"* (since players jump directly into the game without gated logins).
- [ ] **Ads:** Select *"No, my app does not contain ads"*.
- [ ] **Content Rating (IARC Questionnaire):**
  - Category: **Game -> Role Playing / Action**
  - Answer accurately: Fantasy combat (no realistic blood/gore in PG-13 Citadel build), user-generated multiplayer chat (`World` / `Guild` text chat), no simulated gambling, no real-money loot boxes.
  - Expected Rating: **ESRB Teen / PEGI 12** (`PG-13` equivalent).
- [ ] **Target Audience and Content:** Select **13–15, 16–17, and 18+** (avoid `<13` Children target unless full COPPA/Designed for Families compliance is implemented).
- [ ] **Data Safety Form:**
  - Data collected/shared: Specify whether any ephemeral multiplayer nickname, realm room chat, or optional live AI prompt is transmitted strictly in transit over TLS (`https://` / `wss://`), **never sold**, **zero advertising IDs**, **zero analytics SDKs**, and **no persistent server-side player accounts** (local AES-256-GCM save files stay on the user's device).
  - Security Practices: Check **Data is encrypted in transit (TLS)** and note **Users don't create accounts / local save deletion control**.
- [ ] **Government / Financial / Health Apps:** Mark **No / Does not apply**.
- [ ] **AI-Generated Content Policy (Play Interactive Features):** Ensure prompt moderation & character filters remain enabled for online NPC AI dialogue and multiplayer realm/guild chat (or allow players to report/mute).

---

## 5. Store Listing Assets & 100% Original IP Verification

- [ ] **App Title (30 chars max on Play listing or concise subtitle):** Keep listing copy focused on *Elderglen: Shattered Realms*.
- [ ] **Short Description (80 chars)** & **Full Description (4000 chars):** Highlight 100% custom Spirit-Kin companions, 5 seamless biomes, Guilds & Shared Vaults, Offline Story Weaver, and Online Realms.
- [ ] **Original Visual Assets (Zero Third-Party Trademarks):**
  - App Icon: `512 × 512` PNG (32-bit, non-transparent).
  - Feature Graphic: `1024 × 500` PNG/JPEG.
  - Phone & Tablet Screenshots (`16:9` landscape gameplay captures showing combat hit splats, Spirit-Kin companion, Sunhaven Bastion, and Guild panel).
- [ ] **IP Audit:** Confirm zero names, creatures, logos, or phrases from external franchises exist anywhere in text, assets, screenshots, or metadata (`COPYRIGHT_AND_TRADEMARKS.md`).

---

## 6. Testing Track & Production Release

- [ ] **Internal Testing Track:** Upload `.aab`, install on at least 1–2 physical Android devices (Android 10–15) from Play Store test link, and verify WebGL rendering, touch controls, Guild vault, Offline/Online toggle, and audio.
- [ ] **Closed Testing (If Personal Account):** If you have NOT upgraded to an Organization Developer Account yet, invite ≥ 12–20 opted-in testers to run a **14-day continuous Closed Test** before Google unlocks Production access. *(Upgrading to an Organization account removes this hurdle.)*
- [ ] **Pre-Launch Report Review:** Inspect Google Play's automated Firebase Test Lab Pre-Launch Report for any crashes, ANRs, or contrast accessibility warnings.
- [ ] **Submit to Production:** Choose countries/regions, run final Policy review check, and release via staged rollout (`10% -> 25% -> 50% -> 100%`).
