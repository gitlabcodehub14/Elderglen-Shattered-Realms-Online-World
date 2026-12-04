# Publisher Legal, Risk & Privacy Shield Guide

> **Disclaimer:** Operational risk-management reference only; not formal legal counsel. Consult qualified legal and insurance counsel prior to commercial store launch.

---

## 1. Studio Isolation & Privacy Protection

- **Operating Entity:** Distribute store builds under a dedicated studio organization (e.g., **Elderglen Interactive LLC**) rather than personal legal names or personal email accounts.
- **Automated PII Scrubbing:** Public repositories, client JS bundles, APKs, IPAs, Chrome HTML launchers, and `Legal.zip` never embed raw developer names or personal email addresses.
- **Salt & Pepper Verification:** Verification tokens and session digests combine random 128-bit salts with an environment-isolated `PRIVACY_PEPPER` secret stored strictly on the server (never shipped in downloadable files).

---

## 2. Core Technical Safeguards

1. **Dual-Rating Separation:** PG-13 Citadel APK and 18+ Frontier APK maintain 100% mechanical parity while gating mature visual/narrative content behind stateless 18+ verification.
2. **100% Custom Original IP:** Every creature, biome, boss, item, icon, shader, and synthesized audio clip is original to **Elderglen: Shattered Realms —— Online World**.
3. **Zero Persistent Server PII:** Local encrypted saves and volatile RAM-only multiplayer state minimize data-breach surface area.
4. **Release Signing Hygiene:** Keep `.jks` signing keys, Apple provisioning profiles, `GEMINI_API_KEY`, and `PRIVACY_PEPPER` strictly inside secure environment secrets.
