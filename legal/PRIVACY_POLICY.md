# Privacy Policy for Elderglen: Shattered Realms —— Online World

**Effective Date:** December 3, 2026  
**Application:** Elderglen: Shattered Realms —— Online World (`v1.2.0`, `versionCode: 3`)  
**Publisher:** Elderglen Interactive  
**Support Channel:** Official Portal Compliance Center (Privacy-Shielded)  

---

## 1. Privacy-by-Design Commitment

We adhere to strict **Privacy-by-Design** across Web/Chrome, Android (`.apk`), and Apple iOS (`.ipa`):
- **Zero User Account Databases:** No login walls, passwords, email collection, or real-name profiles required to play.
- **Zero Trackers or Ad Networks:** No third-party ad SDKs, IDFA/GAID tracking, analytics cookies, or tracking pixels.
- **No PII in Distributed Packages:** All downloadable builds and source packages scrub personal metadata and protect verification tokens using **Salt & Pepper cryptographic hashing**.

---

## 2. Data Processed & Cryptographic Protection

1. **Local Device Saves (`elderglen_save_v1`):** Character profile, Spirit-Kin companions, skills, inventory, and daily reward dates stay strictly in local device storage.
2. **Encrypted Portable Saves (`.elderglen`):** Optional export/import encrypted locally on your device using Web Crypto **AES-256-GCM** with **PBKDF2** (100,000 iterations + random 128-bit salt). Passphrases never leave your device.
3. **Transient Online Realms (`/ws`):** Fictional adventurer name, active realm coordinates, emotes, and chat messages live in volatile server RAM only and are purged automatically upon disconnect or 90 seconds of inactivity.
4. **Stateless 18+ Verification (`/api/verify-age-18plus`):** Age verification for the 18+ Frontier Edition executes ephemerally in memory and issues a salted + peppered attestation token without storing dates of birth.
5. **Salt & Pepper Privacy Shield (`privacyShield.ts`):** Verification digests combine cryptographically random 128-bit salts with an isolated server/runtime pepper (`HMAC-SHA256`), preventing reverse-lookup of raw identifiers.

---

## 3. Platform Permissions

- **Google Chrome / Web:** Standard WebGL, WebAudio, WebSockets, `localStorage`, and optional Fullscreen API.
- **Android (`.apk`):** Only `INTERNET`, `ACCESS_NETWORK_STATE`, `VIBRATE`, and `WAKE_LOCK`. Zero Location, Camera, Microphone, Contacts, or Storage permissions.
- **Apple iOS (`.ipa`):** Network access for optional realms; zero IDFA, Location, Photos, or Contacts access.

---

## 4. Regional Rights & Immediate Erasure

You can export or wipe all saved data anytime via the in-game Codex, browser site-data settings, or by uninstalling the app. See `DATA_RETENTION_AND_DELETION_POLICY.md` for immediate deletion instructions.
