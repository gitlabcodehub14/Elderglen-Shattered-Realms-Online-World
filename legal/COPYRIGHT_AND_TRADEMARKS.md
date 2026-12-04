# Copyright, Trademark & IP Protection Guide for Elderglen: Shattered Realms —— Online World

**Copyright © 2026 Doggybeard1-Enterprises (Ryan Wright / Doggybeard1) — All Rights Reserved.**  
**Trademark Notice:** `Elderglen™`, `Elderglen: Shattered Realms —— Online World™`, the Meridian Shard crest emblem, and all custom biome, character, boss, guild, item, and skill names listed below are claimed as original trademarks, service marks, and copyrighted works of **Doggybeard1-Enterprises**.

---

## 1. Original Intellectual Property Inventory (100% Custom Created)

All narrative, nomenclature, 3D geometry generators, procedural textures, audio synthesis, and visual assets in this repository were custom-authored specifically for **Elderglen: Shattered Realms —— Online World**:

- **Primary Marks:** `Elderglen: Shattered Realms —— Online World`, `Citadel Edition (PG-13)`, `Frontier Edition (18+)`.
- **Custom Biomes & Regions:** `Sunhaven Bastion`, `Whispering Canopy`, `Siltstone Basin`, `Frostspire Ridge`, `Voidrift Nexus`.
- **Custom Landmarks & Factions:** `Concord Guildhall`, `Sunfire Forge`, `Verdant Apothecary`, `Meridian Outfitter`, `Meridian Arch`, `Verdant Circle`, `Sunfire Guild`, `Meridian Caravan`.
- **Original Characters & Bosses:** `Warden Rowan`, `Brom Ironcrest`, `Lyra Mossveil`, `Soren Gale`, `Elara`, `Kaelen Vance`, `Elder Ironbark`, `Siltstone Wyrm`, `Frostcrown Sentinel`, `Vaelkor the Rift Sovereign`.
- **Original Visual Artwork:** `elderglen_hero_realm_*.jpg`, `elderglen_biomes_showcase_*.jpg`, `elderglen_multiplayer_raid_*.jpg`, and `public/icon.svg`.
- **Original Code Architecture:** `WorldEngine`, `OnlineWorldPlugin`, `LocalStoryWeaver`, `CryptoSave` (`.elderglen` AES-256 format), and custom WebAudio synthesizer (`audioSynth.ts`).

**Zero Third-Party Game IP Infringement:** None of the characters, names, lore strings, audio clips, 3D meshes, or image assets are copied, ripped, or derived from external video games or trademarked franchises.

---

## 2. Technical & Legal Protections Active in This Release

1. **Production Bundling & Code Obfuscation:**
   - Vite production compilation (`npm run build`) minifies, tree-shakes, and bundles all client TypeScript modules (`dist/assets/*.js`).
   - Android release `.aab`/`.apk` builds enable R8 obfuscation (`isMinifyEnabled = true`, `isShrinkResources = true`).
2. **Embedded Provenance Notices:**
   - Copyright notices, version metadata (`v1.1.0`, `versionCode: 2`), and developer attribution are embedded in `src/version.ts`, `LICENSE`, `package.json`, `AndroidManifest.xml`, `Info.plist`, and the web portal footer.
3. **18+ Edition Access Gate & Legal Waiver:**
   - Server-enforced protection (`/api/verify-age-18plus` and `/api/download/18plus-apk?verified=true`) blocks direct unverified downloading of the 18+ APK without prior DOB verification and legal waiver acceptance.
4. **App Signing & Store Provenance:**
   - Use **Google Play App Signing** for Android `.aab` releases and **Apple Developer Code Signing** (`_CodeSignature/CodeResources`) for iOS `.ipa` / App Store releases.

---

## 3. Formal IP Registration & Enforcement Roadmap

1. **U.S. Copyright Registration:**
   - Register the source code (Computer Program) and custom key art (Visual Arts) via [copyright.gov](https://www.copyright.gov/) within 3 months of publication to preserve eligibility for statutory damages and attorneys' fees in federal litigation.
2. **Trademark Clearance & Filing (`USPTO`):**
   - Search `"Elderglen"` and `"Shattered Realms"` on `tmsearch.uspto.gov` under **International Class 9** (downloadable game software) and **Class 41** (online multiplayer entertainment services) prior to large-scale commercial marketing, and file via USPTO Trademark Center to elevate `™` to `®`.
3. **DMCA Takedown & Store Impersonation Defense:**
   - Monitor unauthorized clones on Google Play, Apple App Store, and third-party APK mirrors. File formal DMCA takedown notices (`17 U.S.C. § 512`) and platform IP infringement reports referencing original repository commits, `LICENSE`, and copyright registration numbers.
4. **Source Code Confidentiality:**
   - Keep private repositories restricted and never publish signing keystores (`.jks`), Apple `.p12`/provisioning profiles, or `GEMINI_API_KEY` secrets to public version control.
