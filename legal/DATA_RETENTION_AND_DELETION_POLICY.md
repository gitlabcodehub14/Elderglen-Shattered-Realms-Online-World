# Data Retention & Deletion Policy

**Effective Date:** December 3, 2026  
**Application:** Elderglen: Shattered Realms —— Online World (`v1.2.0`, `versionCode: 3`)  
**Platforms Covered:** Google Chrome Browser, Android (PG-13 & 18+ APKs), Apple iOS (`.ipa`)  
**Data Controller:** Elderglen Interactive  

---

## 1. Zero Persistent Server Accounts

**Elderglen: Shattered Realms —— Online World** requires no server accounts, email logins, passwords, or real-name profiles:
- All adventurer saves live strictly on your local device (`elderglen_save_v1`) or in AES-256-GCM encrypted `.elderglen` backups you export yourself.
- Multiplayer room state, chat broadcasts, and stateless 18+ verification requests execute ephemerally in volatile server RAM and are never saved to a persistent database.
- Cryptographic attestation tokens use random per-record salts and an isolated server pepper (`PRIVACY_PEPPER`) so zero personal metadata is exposed.

---

## 2. Retention Schedule

| Data Category | Storage Location | Retention Period | Deletion Mechanism |
| :--- | :--- | :--- | :--- |
| **Adventurer Save State** (`elderglen_save_v1`) | Local Device Storage | Until wiped by user | Reset character in-game, clear site data, or uninstall app |
| **Exported Save Files** (`.elderglen`) | User-chosen folder | User-controlled | Delete exported `.elderglen` file |
| **Online WebSocket Peer State** | Volatile Server RAM | Active session only (purged on exit / 90s idle) | Automatic upon tab/app close |
| **In-Game Realm Chat** | Volatile Server RAM | 0 seconds persistent storage | Never stored to disk |
| **18+ Age Verification DOB** | Volatile Server RAM | 0 seconds persistent storage | Discarded immediately after issuing salted/peppered token |

---

## 3. Immediate Erasure Controls

- **Chrome / Browser:** Settings → Privacy and security → Site settings → Clear `localStorage` data for this site, then close the tab.
- **Android (`.apk`):** Android Settings → Apps → Elderglen → Storage → Clear storage, or uninstall.
- **Apple iOS (`.ipa`):** Press and hold the app icon → Remove App → Delete App.
