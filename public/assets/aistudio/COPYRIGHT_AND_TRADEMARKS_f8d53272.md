# Copyright, Trademark & IP Protection Guide for Elderglen™

**Copyright © 2026 `[INSERT DEVELOPER / COMPANY LEGAL NAME]` — All Rights Reserved.**  
**Trademark Notice:** `Elderglen™`, the Elderglen crescent-blade crest emblem, and original region/skill/character names (`Willowbrook Hamlet`, `Whispering Pines`, `Ironcrag Quarry`, `Misty Riverbend`, `Bramblewood Ruins`) are claimed as trademarks/service marks of `[INSERT DEVELOPER / COMPANY LEGAL NAME]`.

---

## 1. Technical Protections Enabled in This Build

1. **R8 Code Obfuscation & Resource Shrinking (`app/build.gradle.kts`, `app/proguard-rules.pro`)**:
   - `isMinifyEnabled = true` and `isShrinkResources = true` are enabled for `release` `.aab`/`.apk` builds, obfuscating Kotlin class/method names and stripping unused symbols while keeping Room, Moshi, and Retrofit functional.
2. **Embedded Provenance & In-App IP Notices**:
   - The app embeds `Copyright © 2026 Elderglen™ • All Rights Reserved` in the Title Gate UI, `LICENSE`, and the in-app **Privacy, Terms & IP Rights** dialog.
3. **Google Play App Signing**:
   - Uploading a signed `.aab` lets Google Play manage your app signing key and detect unauthorized re-signed clones on Google Play.

---

## 2. How to Legally Establish & Enforce Your Rights

> **Important Note:** Technical obfuscation deters casual copying, and copyright notices put infringers on notice, **but legal exclusivity comes from formal IP registration and enforcement**:

1. **U.S. Copyright Registration (or Your Country's Copyright Office)**:
   - While copyright exists automatically when original code and art are fixed in a file, **registering the codebase and artwork** at [copyright.gov](https://www.copyright.gov/) (typically under *Literary Work / Computer Program* + *Visual Arts* for custom artwork) is required in the U.S. before filing a federal infringement suit and unlocks statutory damages + attorney's fees if registered timely.
2. **Trademark Clearance & Filing (`Elderglen™`)**:
   - Search existing marks on the **USPTO Trademark Search** (`tmsearch.uspto.gov`) under **International Class 9** (downloadable video game software) and **Class 41** (entertainment / online game services).
   - Once cleared, file a trademark application (`TEAS Plus` / `Trademark Center`) to upgrade `™` to `®` upon registration.
3. **DMCA Takedown Readiness**:
   - If someone copies your APK, UI screenshots, or artwork onto another store or website, you can submit a **DMCA Copyright Infringement Notice** or **Google Play App Impersonation / IP Takedown Report** citing your copyright registration, original creation timestamps, and store listing.
4. **Keep Your Source Repo Private**:
   - Only publish builds via signed `.aab` on Google Play—do **not** push proprietary source code or `graphics_assets/` to a public GitHub repository if you intend to keep them closed-source.
