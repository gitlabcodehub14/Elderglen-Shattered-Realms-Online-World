# Developer Legal, Insurance & Multi-Platform Risk Protection Guide

> **Important Disclaimer:** This guide provides operational risk-management and compliance guidance for independent developers—it is not formal legal counsel or insurance underwriting. No legal document or software gate guarantees total immunity from lawsuits or regulatory enforcement. Consult a licensed technology/gaming attorney and a commercial insurance broker prior to large-scale commercial release.

---

## 1. Entity Formation & Personal Asset Shielding

- **Form a Limited Liability Entity (LLC):** Publishing on Google Play, Apple App Store, and web portals through a registered business entity (e.g., **Doggybeard1-Enterprises LLC**) helps separate personal assets from business liabilities, lawsuits, regulatory fines, and platform claims when corporate formalities are properly maintained.
- **Dedicated Business Accounts & D-U-N-S Number:** Obtain a **D-U-N-S Number** (mandatory for **Apple Developer Organization** and **Google Play Organization** accounts) and maintain a dedicated business bank account and email (`work.ryan.wright@gmail.com`).

---

## 2. Recommended Commercial Insurance Policies

Because **Elderglen: Shattered Realms —— Online World** now includes **real-time WebSocket multiplayer, live chat, AI dialogue proxying, and dual PG-13 / 18+ builds**, speak with a commercial tech insurance broker regarding:

1. **Errors & Omissions (E&O) / Tech Professional & Media Liability Insurance:**
   - Covers claims alleging software defects, service outages, copyright/trademark/media liability disputes, and IP defense costs.
2. **Cyber Liability Insurance (Critical for Online Multiplayer):**
   - Covers incident response, regulatory inquiries, breach notification costs, and DDoS/security incidents on multiplayer WebSocket servers (`/ws`) or Gemini API proxies (`/api/ai/dialogue`).
3. **Commercial General Liability (CGL) / Business Owner's Policy (BOP):**
   - Baseline commercial coverage for general claims and defense obligations.

---

## 3. Compliance Safeguards Built Into This Project

1. **Dual-Rating Separation (PG-13 vs. 18+):**
   - **PG-13 Citadel Edition (`com.elderglen.shatteredrealms.onlineworld`):** Complies with Google Play and Apple App Store PG-13 content expectations.
   - **18+ Frontier Edition (`com.elderglen.shatteredrealms.onlineworld.frontier`):** Protected behind a mandatory **18+ Age Verification & Legal Waiver Modal** (`POST /api/verify-age-18plus` + `/api/download/18plus-apk?verified=true`) blocking unverified downloads and requiring affirmative DOB verification and legal waiver acceptance.
2. **Browser Swipe Caution Safeguard (`BrowserSwipeCautionModal`):**
   - Protects against user confusion/disputes over Chrome top-edge pull-to-refresh resets by warning players upfront and offering Fullscreen API lock.
3. **100% Custom Original IP:**
   - Every biome, character, boss, item, icon, artwork file, and audio synthesis routine was custom-created for **Elderglen: Shattered Realms —— Online World**, avoiding trademark or copyright infringement against third-party franchises.
4. **Zero Persistent PII Database:**
   - Local client saves (with AES-256-GCM encryption) and volatile RAM-only WebSocket rooms dramatically reduce GDPR/CCPA breach exposure and regulatory fine risk.

---

## 4. Operational Launch Checklist Before Public Monetization

- **DMCA Designated Agent:** Register a Designated Agent with the U.S. Copyright Office ($6 filing fee via `copyright.gov/dmca-directory`) if user-generated content or persistent community profiles are expanded, to preserve DMCA Safe Harbor (`17 U.S.C. § 512`).
- **Chat Moderation & Abuse Controls:** Actively monitor `work.ryan.wright@gmail.com` for abuse reports and expand automated profanity filtering / in-HUD player muting if public realm rooms scale up.
- **Public Legal Links:** Ensure `PRIVACY_POLICY.md`, `TERMS_OF_SERVICE.md`, and `DATA_RETENTION_AND_DELETION_POLICY.md` are hosted at stable public HTTPS URLs linked inside your Google Play Console, Apple App Store Connect, and Website Footer.
- **Secrets Management:** Never commit `GEMINI_API_KEY`, Android `.jks` signing keys, or Apple `.p12` certificates to Git or `.zip` packages.
