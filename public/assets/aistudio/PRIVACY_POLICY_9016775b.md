# Privacy Policy for Elderglen

**Effective Date:** November 30, 2026  
**Application Name:** Elderglen (`com.aistudio.elderglen.qrzmwx`)  
**Developer Contact:** `[INSERT DEVELOPER / COMPANY LEGAL NAME]` (`work.ryan.wright@gmail.com`)

> **Draft Notice:** This document is a template prepared to accurately reflect the technical behavior of the Elderglen Android application. Before publishing commercially, have a qualified attorney review and customize bracketed placeholders for your jurisdiction.

---

## 1. Overview & Offline-First Commitment

**Elderglen** is an offline single-player role-playing game. In this release (`ServerConfig.ENABLE_ONLINE_MULTIPLAYER = false`), **we do not collect, transmit, sell, rent, or share any personal data, device identifiers, location data, or gameplay telemetry** with external servers or third parties.

## 2. Information Stored Locally on Your Device

All game state is stored strictly on your device inside an application-private SQLite database (`elderglen_realm.db` managed by Android Room):
- Character names you type in-game (fictional adventurer names)
- Skill levels, experience points, hitpoints, energy, and currency balances
- Virtual inventory, bank vault, worn equipment, quest stages, and world tile coordinates
- Legacy save migration flags

You may delete this data at any time by deleting a character slot in-game, clearing the app's storage in Android Settings, or uninstalling the application.

## 3. User-Initiated Save File Export & Import (SAF)

Elderglen lets you export and import character saves as portable `.json` files using the zero-permission **Android Storage Access Framework (SAF)**:
- We do **not** request `READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE`, or `MANAGE_EXTERNAL_STORAGE` permissions.
- The app can only read or write the exact file location you explicitly pick in the Android system file chooser.
- Exported `.json` files contain your fictional character's game progress and a SHA-256 integrity checksum. You are solely responsible for where you store or share exported save files.

## 4. Permissions, Advertising & Third-Party SDKs

- **No Advertising SDKs:** Elderglen displays zero third-party ads and includes no ad networks or mediation SDKs.
- **No Analytics or Tracking:** No behavioral tracking, crash-reporting trackers, or fingerprinting SDKs are active.
- **Network Access Disabled:** Online multiplayer and community shard synchronization features remain dormant and disabled in this build (`ENABLE_ONLINE_MULTIPLAYER = false`), and the `INTERNET` permission is not requested in `AndroidManifest.xml`.

## 5. Future Online / Multiplayer Add-On

If a future update enables optional online community shards, we will update this Privacy Policy, update the Google Play Data Safety form, and present clear notice before any character data leaves your device.

## 6. Adults Age 18+ Only & Children's Privacy

Elderglen is strictly restricted to **Adults Age 18+ ONLY** (or the age of majority in your jurisdiction, if higher) and is **not** intended for children, teens, or minors under 18. The application enforces a mandatory **18+ Age Verification Gate** before entry. We do not knowingly collect, process, or store personal information from anyone, including minors under 18.

## 7. Regional Privacy Rights (GDPR / UK GDPR / CCPA / CPRA)

Because Elderglen collects and processes zero personal data on external servers:
- You retain direct physical control over all local game records on your device.
- You can export (data portability) or delete (erasure) your local character records directly inside the app at any time.

## 8. Contact Us

For privacy questions or policy inquiries, contact:  
**Developer:** `[INSERT DEVELOPER / COMPANY LEGAL NAME]`  
**Email:** `work.ryan.wright@gmail.com`  
**Mailing Address:** `[INSERT BUSINESS OR MAILING ADDRESS]`
