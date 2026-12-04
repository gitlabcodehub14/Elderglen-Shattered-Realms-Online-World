# Copyright, Trademark & IP Protection Guide

**Copyright © 2026 Elderglen Interactive — All Rights Reserved.**  
**Trademark Notice:** `Elderglen™`, `Elderglen: Shattered Realms —— Online World™`, the Meridian Shard crest emblem, Spirit-Kin companions, Meridian Binding Prisms, and all custom biome, boss, NPC, item, and skill names listed below are original proprietary marks and creative works of **Elderglen Interactive**.

---

## 1. 100% Custom Original Content Inventory

Every realm, creature, combat system, visual asset, audio synthesis routine, and shader was custom-created for **Elderglen: Shattered Realms —— Online World**:

- **Editions:** `Citadel Edition (PG-13)`, `Frontier Edition (18+)`, Apple iOS Universal Package, Chrome Web Client.
- **Biomes & Regions:** `Sunhaven Bastion`, `Whispering Canopy`, `Siltstone Basin`, `Frostspire Ridge`, `Voidrift Nexus`.
- **Signature Systems:** `Spirit-Kin Companions`, `Meridian Binding Prisms`, Dynamic Weather, Synced Character Emotes, Color-Coded 3D Hit Splats, and Overhead Health Bars.
- **Original Characters & Bosses:** `Warden Rowan`, `Brom Ironcrest`, `Lyra Mossveil`, `Soren Gale`, `Elara`, `Kaelen Vance`, `Elder Ironbark`, `Siltstone Wyrm`, `Frostcrown Sentinel`, `Vaelkor the Rift Sovereign`.
- **Original Code & Cryptography:** `WorldEngine`, `OnlineWorldPlugin`, `LocalStoryWeaver`, `CryptoSave` (AES-256-GCM `.elderglen`), and `PrivacyShield` (Salt & Pepper HMAC-SHA256).

**Zero Third-Party Game IP Infringement:** None of the characters, creature names, abilities, dialogue, meshes, or visual artwork are copied or derived from any external game or trademarked franchise.

---

## 2. Active Protection & Build Hygiene

1. **Production Bundling & Minification:** Vite compilation (`npm run build`) minifies and tree-shakes client source modules (`dist/assets/*.js`).
2. **PII Scrubbing & Salt/Pepper Protection:** Source builds and downloadable packages exclude personal owner emails/names and hash metadata via isolated Salt + Pepper primitives.
3. **Server-Enforced 18+ Gate:** `/api/verify-age-18plus` issues salted & peppered verification tokens before allowing access to the 18+ Frontier APK.
4. **Code Signing:** Release `.aab`/`.apk` and `.ipa` builds must be signed with private studio keys never committed to version control.
