# Privacy Policy for Elderglen: Shattered Realms —— Online World

**Effective Date:** December 3, 2026  
**Application Name:** Elderglen: Shattered Realms —— Online World  
**Version:** 1.1.0 (`versionCode: 2`)  
**Package Identifiers:**  
- **Android (PG-13 Citadel Edition):** `com.elderglen.shatteredrealms.onlineworld`  
- **Android (18+ Frontier Edition):** `com.elderglen.shatteredrealms.onlineworld.frontier`  
- **Apple iOS (Universal IPA):** `com.elderglen.shatteredrealms`  
- **Google Chrome / Web Portal & PWA:** WebGL Browser Client (`elderglen-chrome-web-app.html`)  

**Controller / Developer:** Doggybeard1-Enterprises (Ryan Wright / Doggybeard1)  
**Privacy Contact Email:** `work.ryan.wright@gmail.com` · `gitlab.code.hub.14@gmail.com`  

---

## 1. Overview & Privacy-by-Design Commitment

**Elderglen: Shattered Realms —— Online World** ("the Game", "we", "our", or "us") is a cross-platform 3D & 2.5D open-world role-playing game accessible via Google Chrome (desktop & mobile web/PWA), Android packages (`.apk`), and Apple iOS packages (`.ipa`).

We adhere to strict **Privacy-by-Design** principles across Apple App Store, Google Play Store, and Google Chrome Browser compliance frameworks:
- **No Persistent User Account Database:** We do not require account registration, passwords, email logins, phone numbers, or real-name profiles to play.
- **No Advertising or Behavioral Tracking:** We use zero third-party ad networks, zero Apple IDFA / Google Advertising ID tracking, zero analytics cookies, and zero cross-site tracking pixels.
- **We Never Sell User Data:** We do not sell, rent, lease, or trade user data to any third party under any circumstance (including under CCPA/CPRA).

---

## 2. Categories of Data Processed & Purpose

### A. Data Stored Locally on Your Device (Persistent Client Storage)
Your adventurer profile, game progress, and settings are stored strictly on your local device (Browser `localStorage`, PWA storage, or mobile app private sandbox):
- Fictional character name, title, archetype, visual avatar colors/styles, and weapon choices
- Skill levels, experience points (XP), hitpoints (HP), stamina, gold, virtual inventory, equipped items, quest stages, discovered biomes, and audio/battery preferences
- Saved state key: `elderglen_save_v1`

### B. Encrypted Portable Save Files (`.elderglen` / `.json`)
You may manually export and import character saves via Web Crypto API (**AES-256-GCM** with **PBKDF2** SHA-256 key derivation) or Android/iOS system file pickers:
- Encryption passphrases are processed **100% locally on your device** and are **never transmitted** to our servers.
- You are solely responsible for safeguarding exported `.elderglen` save files and any passphrases you choose.

### C. Transient Real-Time Online Multiplayer Data (`/ws`)
When you connect to an online realm room (e.g., `expanse-alpha`) via WebSockets (`/ws`), the server temporarily holds the following session state **in volatile server RAM only**:
- Randomly generated session peer ID
- Fictional avatar name, level, platform type (`Desktop`, `Android`, `iOS`), active zone, 3D coordinates (`x, y, z, ry`), animation state, and avatar visual configuration
- In-game realm chat messages you voluntarily send to other players in your current realm room (broadcast in real time; **not stored in any database or permanent chat log**)

**Retention of Session State:** Transient multiplayer data is **deleted immediately** when you close the app/tab, disconnect, or after 90 seconds of inactivity. Empty non-default rooms are purged automatically.

### D. Optional AI Narrative Dialogue (`/api/ai/dialogue`)
When interacting with in-game NPCs while online (and when server-side Gemini AI is configured), the client sends:
- Fictional NPC context, region name, fictional character name/level/weapon, and your optional dialogue prompt
- **Offline Fallback:** If offline or if Gemini AI is disabled, all NPC dialogue is generated locally on your device by the **Local Story Weaver** or an optional user-configured local Ollama endpoint with zero external network calls.
- No personal identifiers, device IDs, or IP addresses are intentionally appended to AI prompts.

### E. Stateless 18+ Age Verification (`/api/verify-age-18plus`)
Before downloading the **18+ Frontier Edition APK**, users must verify their date of birth and affirm legal waiver terms:
- Date of birth validation is performed **statelessly in memory** to verify age >= 18.
- **Zero Retention of Birth Dates:** Your birth date and verification input are **not stored** in any database, user profile, or persistent file on the server.

---

## 3. Browser, Apple iOS, and Android Permissions

- **Google Chrome & Web Browsers:** Uses standard WebGL, WebAudio, WebSockets, `localStorage`, and optional Fullscreen API (to prevent accidental top-edge pull-to-refresh gestures). Uses zero tracking cookies.
- **Android (`.apk`):** Requests only `INTERNET`, `ACCESS_NETWORK_STATE`, `VIBRATE`, and `WAKE_LOCK`. Requests **zero** dangerous permissions (no Location, Camera, Microphone, Contacts, Call Logs, SMS, or broad External Storage permissions).
- **Apple iOS (`.ipa`):** Requests network connectivity for optional multiplayer realms and does **not** access Location, Photos, Contacts, HealthKit, or App Tracking Transparency (IDFA).

---

## 4. Children's Privacy & Dual-Edition Age Ratings

- **18+ Frontier Edition (`.apk`):** Strictly intended for **Adults 18+ ONLY** (or legal age of majority in your jurisdiction). Protected by a mandatory age verification and legal waiver gate prior to download.
- **PG-13 Citadel Edition, iOS Universal, & Web Client:** Rated **PG-13 / Teen (13+)**. Not directed at children under 13 (or under the applicable age of digital consent under COPPA/GDPR-K). We do not knowingly collect personal information from children under 13 (or minors under 18 for the 18+ edition). If you believe a minor has submitted personal information via email or live chat, contact `work.ryan.wright@gmail.com` for immediate action.

---

## 5. Data Security Measures

- **Transport Security:** All production web, API, and WebSocket communications enforce HTTPS / WSS (TLS encryption).
- **Client Save Cryptography:** Optional AES-256-GCM encryption with 100,000+ PBKDF2 iterations and random 128-bit salts/96-bit IVs.
- **Input Sanitization:** Server WebSocket handlers sanitize peer IDs, room IDs, coordinates, boss damage bounds, and chat strings (`<= 180` characters) to prevent injection or abuse.

---

## 6. Regional Privacy Rights (GDPR / UK GDPR / CCPA / CPRA)

Depending on your jurisdiction, you have the right to:
- **Access & Portability:** Export your complete game save at any time using the in-game Codex (`Export Save`).
- **Deletion / Erasure ("Right to be Forgotten"):** Clear local saves in-game, clear browser site data, or uninstall mobile packages. See `DATA_RETENTION_AND_DELETION_POLICY.md` for step-by-step instructions.
- **Non-Discrimination & Opt-Out of Sale:** We never sell or share personal data for cross-context behavioral advertising.

---

## 7. Contact & Privacy Requests

For all privacy inquiries, GDPR/CCPA requests, or abuse/chat moderation reports:
- **Developer / Entity:** Doggybeard1-Enterprises (Ryan Wright / Doggybeard1)
- **Email:** `work.ryan.wright@gmail.com` (Primary) · `gitlab.code.hub.14@gmail.com` (Support)
- **Response Commitment:** All verified privacy requests are acknowledged and addressed within 7–30 days in accordance with applicable law.
