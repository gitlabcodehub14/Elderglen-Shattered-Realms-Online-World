# Google Play & Android Compliance Checklist

**Application:** Elderglen: Shattered Realms —— Online World  
**Version:** `1.1.0` (`versionCode: 2`)  
**Dual-APK Distribution Architecture:**  
1. **PG-13 Citadel Edition (Google Play Eligible):** `com.elderglen.shatteredrealms.onlineworld` (`elderglen-shattered-realms-online-world-pg13.apk`)  
2. **18+ Frontier Edition (Outside / Direct Mature Distribution):** `com.elderglen.shatteredrealms.onlineworld.frontier` (`elderglen-shattered-realms-online-world-18plus.apk`)  

**Developer Contact:** Doggybeard1-Enterprises (Ryan Wright / Doggybeard1) · `work.ryan.wright@gmail.com`

---

## 1. Dual-APK Separation & Content Policy Compliance

- **PG-13 Citadel Edition (`com.elderglen.shatteredrealms.onlineworld`):** Configured with `rating: "PG-13"` and `filterExplicit: true`. Contains heroic fantasy visuals and filtered dialogue suitable for Google Play Developer Program & Creator Program content ceilings.
- **18+ Frontier Edition (`com.elderglen.shatteredrealms.onlineworld.frontier`):** Configured with `rating: "18+"` and `filterExplicit: false`. Distributed strictly behind the failsafe **Age Verification & Legal Waiver Modal** (`POST /api/verify-age-18plus` + `/api/download/18plus-apk?verified=true`) so no minor or unverified visitor can download it directly.
- **100% Mechanical Parity:** Both APKs share identical core gameplay, quests, WebGL rendering, encrypted saves, and WebSocket multiplayer synchronization.

---

## 2. Android Technical & Manifest Hygiene

- **SDK Levels:** `minSdkVersion="24"` (Android 7.0), `targetSdkVersion="34"` (upgrade to `targetSdk 35`/`36` via Android Gradle wrapper `.aab` prior to Google Play Console upload).
- **Minimal Permissions Declared:**
  - `android.permission.INTERNET` *(for optional WebSocket multiplayer realms & Gemini narrative API)*
  - `android.permission.ACCESS_NETWORK_STATE` *(to gracefully fall back to Offline Story Weaver when offline)*
  - `android.permission.VIBRATE` & `android.permission.WAKE_LOCK`
  - **Zero Dangerous Permissions:** No Camera, Microphone, Contacts, Call Logs, SMS, Fine/Coarse Location, `READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE`, `MANAGE_EXTERNAL_STORAGE`, or `REQUEST_INSTALL_PACKAGES`.
- **Encrypted Save Portability:** Uses user-initiated `.elderglen` / `.json` export/import via AES-256-GCM without requiring storage permissions.
- **No Ad SDKs / No Tracking SDKs:** Zero ad mediation, zero hidden background telemetry, zero dynamic code loading (`DCL`).

---

## 3. Google Play Console Declarations (For PG-13 Citadel Edition `.aab`)

### A. Privacy Policy & Account Deletion (Mandatory)
- Host `PRIVACY_POLICY.md` and `DATA_RETENTION_AND_DELETION_POLICY.md` at a public HTTPS URL and link them in **Play Console → Policy and programs → App content → Privacy policy**.
- **Account Deletion Declaration:** Because Elderglen uses local device saves and ephemeral RAM-only WebSocket peer IDs (no persistent server accounts/passwords), declare that no persistent user account is created and provide both the in-app save clear path and web/email erasure URL (`work.ryan.wright@gmail.com`).

### B. Data Safety Form Disclosures (Updated for Online World)
Accurately declare the following in **Google Play Data Safety**:
- **Does your app collect or share user data?** → **Yes (ephemeral in-app gameplay & optional AI dialogue only; zero data shared with third-party advertisers)**.
- **Data Types Processed:**
  1. *User IDs / In-App Profile (Ephemeral):* Randomly generated peer ID and user-chosen fictional adventurer name, transmitted over encrypted TLS (`wss://`) during active multiplayer sessions and **not stored on servers**.
  2. *In-App Messages (Realm Chat):* Optional chat messages broadcast in real time to peers in the active room; **processed ephemerally in RAM, not saved to disk**.
  3. *App Interactions / Prompts (Optional Gemini AI):* Fictional NPC dialogue prompts transmitted over HTTPS (`https://`) when online AI narrative is triggered; users can stay 100% offline using the Local Story Weaver.
- **Data Security Flags:**
  - Data is encrypted in transit? → **Yes** (HTTPS / WSS).
  - Can users request data deletion? → **Yes** (local erase + instant disconnect purge + email deletion support).

### C. User-Generated Content (UGC) Policy Compliance
Google Play requires apps with live multiplayer chat to provide:
1. Clear Acceptable Use terms banning harassment, hate speech, and illegal content (`TERMS_OF_SERVICE.md` Section 5).
2. Private realm code switching (`RealmBrowser`) allowing players to isolate their sessions with trusted peers.
3. Abuse reporting & moderation contact (`work.ryan.wright@gmail.com`).

### D. Content Rating (IARC) & Target Audience
- **Target Audience:** Select **13–15, 16–17, and 18+** for the PG-13 Citadel Edition (leave under-13 unchecked; **Designed for Families = No**). For the separate 18+ Frontier Edition, target **18 and over ONLY**.
- **IARC Answers:** Category: Role-Playing Game; Fantasy Combat / Mild-to-Moderate Themes (PG-13 Edition); Users Interact Online (WebSocket Realm Chat) = **Yes**.

---

## 4. Pre-Production Testing & Release Verification

1. Run `npm test` (9/9 `OnlineWorldPlugin` tests passing), `npm run lint` (`tsc --noEmit`), and `npm run build` (`vite build`).
2. Verify `.aab` release signing via **Google Play App Signing** (`isMinifyEnabled = true` and `isShrinkResources = true`).
3. Inspect the **Pre-launch report** across Android phones and tablets before promoting from Internal/Closed Testing to Production.
