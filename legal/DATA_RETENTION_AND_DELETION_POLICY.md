# Data Retention & Deletion Policy

**Effective Date:** December 3, 2026  
**Application:** Elderglen: Shattered Realms —— Online World (`v1.1.0`, `versionCode: 2`)  
**Platforms Covered:** Google Chrome Browser, Android (PG-13 & 18+ APKs), Apple iOS (`.ipa`)  
**Developer / Data Controller:** Doggybeard1-Enterprises (Ryan Wright / Doggybeard1)  
**Deletion Request Contact:** `work.ryan.wright@gmail.com`

---

## 1. Purpose & Compliance Scope

This policy fulfills the mandatory account and data deletion requirements of **Google Play Store (User Data / Account Deletion Policy)**, **Apple App Store Review Guideline 5.1.1(v)**, **GDPR Article 17 ("Right to Erasure")**, and **CCPA/CPRA**.

---

## 2. Architecture: Zero Persistent Server Accounts

**Elderglen: Shattered Realms —— Online World** is designed so players **do not** create persistent cloud accounts, email logins, or server-stored user profiles:
- We do **not** store passwords, email addresses, real names, billing details, or character inventories in any server database.
- All persistent game progress is stored **locally on your device** (or inside encrypted `.elderglen` backup files that you download and control).

---

## 3. Data Retention Schedule

| Data Category | Storage Location | Retention Period | Deletion Mechanism |
| :--- | :--- | :--- | :--- |
| **Adventurer Save State** (`elderglen_save_v1`) | User Device (`localStorage` / App Sandbox) | Retained locally until overwritten or deleted by the user | In-game new character reset, browser site-data clear, or app uninstall |
| **Exported Save Files** (`.elderglen` / `.json`) | User-chosen local folder | Under user's exclusive local control | Delete the `.elderglen` file from your device storage |
| **Online WebSocket Peer State** (Peer ID, XYZ position, avatar visuals) | Server Volatile Memory (RAM) Only | **Active session only** — purged immediately on disconnect or after **90 seconds** of inactivity | Automatic on tab close, app exit, or room switch |
| **In-Game Realm Chat Messages** | Broadcast in Server RAM Only | **0 seconds persistent retention** — never written to disk or database | Automatic; ephemeral broadcast only |
| **18+ Age Verification DOB Input** (`/api/verify-age-18plus`) | Processed transiently in Server RAM | **0 seconds persistent retention** — evaluated in memory and discarded immediately | Automatic; never logged to disk or DB |
| **Optional AI NPC Prompts** (`/api/ai/dialogue`) | HTTPS API request to Gemini API (if online AI active) | Transient API request; no user PII attached | Never stored in our application databases |

---

## 4. How Users Can Delete All Data Immediately

### Option A: Google Chrome / Web Browser
1. Open Chrome Settings → **Privacy and security** → **Site settings** → **View permissions and data stored across sites** (or open DevTools → Application → Local Storage).
2. Clear storage / `localStorage` (`elderglen_save_v1`) for this site.
3. Close the browser tab to immediately terminate your WebSocket session and purge transient server peer state.

### Option B: Android (`.apk`)
1. Open **Android Settings → Apps → Elderglen: Shattered Realms —— Online World → Storage & cache → Clear storage**, OR
2. Uninstall the application from your device.
3. Delete any manually exported `.elderglen` files from your `Downloads` folder.

### Option C: Apple iOS (`.ipa`)
1. Press and hold the app icon on your Home Screen and tap **Remove App → Delete App** to erase all sandboxed local storage.
2. Delete any manually saved `.elderglen` files from the Apple **Files** app.

### Option D: Formal Deletion / Support Request by Email
If you have previously communicated with support via email or wish to request verification/deletion of any correspondence or server diagnostic logs:
- **Email:** `work.ryan.wright@gmail.com`
- **Subject Line:** `Data Deletion Request - Elderglen: Shattered Realms`
- **Turnaround:** Verified requests are processed and confirmed within **7 business days** (and never later than 30 days under GDPR/CCPA).
