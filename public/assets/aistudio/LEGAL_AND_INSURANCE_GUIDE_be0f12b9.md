# Developer Legal, Trademark & Business Protection Guide

> **Important Disclaimer:** This guide is informational operational guidance for independent game developers—not legal advice or insurance underwriting. No code or document can guarantee 100% immunity from lawsuits or regulatory claims. Consult a licensed attorney and commercial insurance broker before commercial launch.

---

## 1. Entity Formation & Personal Liability Separation
- **Form a Business Entity (e.g., LLC):** Publishing on Google Play through a registered LLC (rather than solely under your personal name) helps separate personal assets from business liabilities when maintained properly.
- **Dedicated Accounts:** Keep a separate business bank account, Google Play Developer Organization account, and D-U-N-S number (required by Google Play for organization accounts).

## 2. Recommended Commercial Insurance Policies
When moving from hobby/personal testing to public or monetized distribution, speak with a business/tech insurance broker about:
1. **Errors & Omissions (E&O) / Tech Professional Liability Insurance:** Covers claims alleging software defects, data loss, or copyright/media liability depending on policy endorsements.
2. **Commercial General Liability (CGL):** Baseline business liability coverage (often bundled with E&O in a Business Owner's Policy / BOP).
3. **Cyber Liability Insurance:** Essential **before** flipping `ServerConfig.ENABLE_ONLINE_MULTIPLAYER = true`—covers data breach response, regulatory fines where insurable, and incident remediation if you ever host player accounts or community shards.

## 3. Intellectual Property & Trademark Clearance
- **Name & Branding Check:** Before publishing, search the **USPTO TESS database** (and EUIPO/UKIPO if publishing internationally) for `"Elderglen"` and any future expansion titles in Class 9 / Class 41 (video games).
- **Keep IP 100% Clean:** Never reintroduce third-party item names, city names, god names, logo shapes, or audio/art assets from existing commercial MMORPGs.

## 4. Before Enabling Online Multiplayer (Future Sequel / Add-On)
If you later enable `ServerConfig.ENABLE_ONLINE_MULTIPLAYER = true`, add these protections before shipping:
- **Chat Moderation & Abuse Reporting:** Implement word filtering, mute/block controls, and a reporting flow (required by Google Play User-Generated Content policies).
- **DMCA Designated Agent:** Register a DMCA agent if players can upload custom content/profiles.
- **GDPR/CCPA Data Deletion Endpoint:** Provide an in-app and web-based account deletion request mechanism (mandatory on Google Play for apps with accounts).
- **Privacy Policy Hosting:** Host `PRIVACY_POLICY.md` at a public HTTPS URL and link it in Google Play Console.
