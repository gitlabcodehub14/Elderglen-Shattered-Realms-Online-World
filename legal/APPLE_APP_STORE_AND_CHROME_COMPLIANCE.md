# Apple App Store (iOS) & Google Chrome Browser Compliance

**Application:** Elderglen: Shattered Realms —— Online World (`v1.2.0`, `versionCode: 3`)  
**Apple Bundle ID:** `com.elderglen.shatteredrealms` (`elderglen-shattered-realms-online-world.ipa`)  
**Chrome Web Client:** WebGL Portal + Standalone Launcher (`elderglen-chrome-web-app.html`)  
**Publisher:** Elderglen Interactive  

---

## 1. Apple App Store (`.ipa`) Alignment

- **Content Scope:** Aligns strictly with the PG-13 Citadel Edition rating rules.
- **App Completeness & Offline Fallback:** Works immediately offline using `LocalStoryWeaver` and encrypted `localStorage` saves, even when multiplayer realms are disconnected.
- **Privacy Nutrition Label:** Zero IDFA tracking, zero location/contact access, and zero persistent account data stored on servers.
- **Mandatory Apple EULA Clauses:** Included in `TERMS_OF_SERVICE.md` Section 3.

---

## 2. Google Chrome & Web Security

- **Browser Refresh Safeguard:** `BrowserSwipeCautionModal` warns players of Chrome top-edge pull-to-refresh gestures and provides one-click Fullscreen API locking alongside `overscroll-behavior: contain`.
- **Cryptographic Protection:** Client saves encrypt locally via `SubtleCrypto` AES-256-GCM; server verification tokens use per-record random salts + isolated environment pepper (`PRIVACY_PEPPER`).
- **Zero Invasive Permissions:** Requests no Camera, Microphone, Geolocation, Clipboard, or USB permissions.
