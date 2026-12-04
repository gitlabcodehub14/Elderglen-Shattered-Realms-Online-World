# Apple App Store (iOS) & Google Chrome Browser Compliance Guide

**Application:** Elderglen: Shattered Realms —— Online World (`v1.1.0`, `versionCode: 2`)  
**Apple Bundle ID:** `com.elderglen.shatteredrealms` (`elderglen-shattered-realms-online-world.ipa`)  
**Google Chrome / Web App:** WebGL Portal + Play Now Mode + `elderglen-chrome-web-app.html`  
**Developer:** Doggybeard1-Enterprises (Ryan Wright / Doggybeard1) · `work.ryan.wright@gmail.com`

---

## PART I — Apple App Store & iOS (`.ipa`) Compliance

### 1. Bundle & Manifest Configuration (`Info.plist`)
- **Bundle Identifier:** `com.elderglen.shatteredrealms`
- **Version Strings:** `CFBundleShortVersionString = "1.1.0"`, `CFBundleVersion = "2"`
- **Orientation Support:** `UIInterfaceOrientationLandscapeLeft`, `UIInterfaceOrientationLandscapeRight`
- **ATS (`NSAppTransportSecurity`):** In App Store production releases, restrict arbitrary HTTP loads (`NSAllowsArbitraryLoads = false`) and serve all backend API (`/api/*`) and WebSocket (`/ws`) traffic strictly over **HTTPS / WSS** with TLS 1.2+.

### 2. Apple App Store Review Guidelines Alignment
- **Guideline 1.1 (Objectionable Content):** Ensure the iOS App Store distribution aligns strictly with the **PG-13 Citadel Edition** content rules. Explicit 18+ Frontier material is excluded from Apple App Store builds.
- **Guideline 1.2 (User-Generated Content — Live Realm Chat):**
  - Requires published Terms & EULA prohibiting objectionable chat content (`TERMS_OF_SERVICE.md` Section 5).
  - Players can isolate sessions in private realm rooms (`RealmBrowser`) and report abuse to `work.ryan.wright@gmail.com`.
  - Recommend adding an in-HUD peer mute/hide toggle if expanding chat moderation prior to App Store review.
- **Guideline 2.1 (App Completeness):** Include a working single-player / offline fallback (`LocalStoryWeaver`) so Apple App Review testers can play immediately even without peers online or with restricted network access.
- **Guideline 4.2 (Minimum Functionality & Web Wrapper):** Wrapped iOS apps must deliver rich native-feeling touch UX (virtual joystick, touch strike/dodge/skill buttons, haptic/WebAudio feedback, fullscreen layout) rather than a bare static webpage.
- **Guideline 5.1.1 (Data Collection, Privacy & Account Deletion):**
  - No mandatory login wall.
  - Zero IDFA usage (`NSUserTrackingUsageDescription` not needed because App Tracking Transparency tracking is **0%**).
  - Full data deletion and local save erasure workflow documented in `DATA_RETENTION_AND_DELETION_POLICY.md`.
- **Mandatory Apple EULA Clauses (Schedule 2 / Guideline 3.1):**
  - Included verbatim in `TERMS_OF_SERVICE.md` Section 3 (Apple not a party, Licensor solely responsible for maintenance/warranty/IP claims, Apple and subsidiaries designated as third-party beneficiaries).

### 3. Apple Privacy Nutrition Labels (App Store Connect)
Declare under **App Privacy**:
- **Data Not Linked to You (Ephemeral Gameplay Only):**
  - *User Content (Other User Content):* Fictional adventurer name & in-game realm chat broadcast ephemerally over WebSocket during active multiplayer sessions; not stored persistently or linked to an Apple ID or real identity.
- **Data Not Collected / Zero Tracking:** Contact Info, Health & Fitness, Financial Info, Location, Sensitive Info, Contacts, Browsing History, Search History, Device Identifiers, Diagnostics, and Advertising Data are all **Not Collected**.

---

## PART II — Google Chrome Web Browser & PWA Compliance

### 1. Browser Gesture & Session Safety (`BrowserSwipeCautionModal`)
- **Top-Viewport Pull-to-Refresh Caution:** Chrome on mobile, touch laptops, and trackpads triggers a page refresh when a user swipes downward from the top edge of the viewport, restarting the active session.
- **Active Safeguards Implemented:**
  1. `overscroll-contain` CSS utility on the interactive game container (`src/App.tsx`).
  2. Immediate **Caution Modal** (`BrowserSwipeCautionModal`) displayed on entering `#play` / Play Now mode, explicitly warning the user about downward top-screen swipes and offering one-click **Fullscreen API** launch (`requestFullscreen()`) to lock out browser chrome gestures.
  3. Automatic encrypted local autosave every 30 seconds to minimize progress loss.

### 2. Google Chrome Web Store / PWA & Security Compliance
- **Transport & Mixed Content:** Serve all assets, `/api/*`, and `/ws` over HTTPS / WSS in production to satisfy Chrome Secure Context requirements (required for Web Crypto API `crypto.subtle` and Service Worker / PWA installation).
- **Web Crypto API Compliance:** Client-side save encryption (`src/engine/cryptoSave.ts`) executes locally using W3C `SubtleCrypto` (AES-256-GCM + PBKDF2); passphrases never leave the browser.
- **Zero Invasive Browser Permissions:** Does **not** request Chrome Camera, Microphone, Geolocation, Clipboard, Notifications, or USB/Bluetooth access.
- **No Unwanted Cookies / Third-Party Trackers:** Uses zero third-party ad cookies or cross-site tracking cookies (`SameSite` / Storage transparency). All persistent client state resides in `localStorage` under `elderglen_save_v1`, clearable at any time by the user.
- **Chrome Standalone Launcher (`elderglen-chrome-web-app.html`):** Provides clear user instructions for Chrome Desktop PWA installation and includes the browser swipe caution notice directly on the launcher screen.
