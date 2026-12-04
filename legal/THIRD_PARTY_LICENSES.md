# Third-Party Open-Source Licenses & Asset Attributions

**Elderglen: Shattered Realms —— Online World** (`v1.1.0`, `versionCode: 2`) incorporates the open-source libraries and fonts listed below. All third-party components remain subject to their respective licenses, which are honored in full across Web, Android, and iOS builds.

---

## 1. Core Frontend & 3D Rendering Libraries (MIT / ISC Licenses)

| Package | Version | License | Copyright Holder |
| :--- | :--- | :--- | :--- |
| `react` & `react-dom` | `^19.0.1` | MIT License | Meta Platforms, Inc. and contributors |
| `three` | `^0.187.0` | MIT License | Three.js Authors |
| `motion` | `^12.23.24` | MIT License | Framer / Motion contributors |
| `lucide-react` | `^0.546.0` | ISC License | Lucide Contributors |
| `tailwindcss` & `@tailwindcss/vite` | `^4.3.3` | MIT License | Tailwind Labs, Inc. |
| `vite` & `@vitejs/plugin-react` | `^8.3.0` / `^6.1.1` | MIT License | Evan You & Vite Contributors |

---

## 2. Backend, WebSocket & Narrative AI SDKs (MIT / BSD / Apache 2.0)

| Package | Version | License | Copyright Holder |
| :--- | :--- | :--- | :--- |
| `express` | `^4.21.2` | MIT License | TJ Holowaychuk & Express Contributors |
| `ws` | `^8.23.1` | MIT License | Einar Otto Stangvik & ws Contributors |
| `@google/genai` | `^3.7.0` | Apache License 2.0 | Google LLC |
| `dotenv` | `^17.2.3` | BSD-2-Clause License | Scott Motte |
| `typescript` | `^7.0.2` | Apache License 2.0 | Microsoft Corporation |
| `tsx` & `esbuild` | `^4.21.0` / `^0.25.0` | MIT License | Privatenumber / Evan Wallace |
| `jest` & `ts-jest` | `^30.5.2` / `^29.4.15` | MIT License | Meta / Jest / Kulshekhar |

---

## 3. Web & Bundled Typography (SIL Open Font License 1.1)

Loaded/bundled under the **SIL Open Font License, Version 1.1** (`https://scripts.sil.org/OFL`):
- **Cinzel** — Copyright © Natanael Gama
- **Plus Jakarta Sans** — Copyright © Tokotype Studio
- **JetBrains Mono** — Copyright © JetBrains s.r.o.

---

## 4. Browser & Native Platform APIs Used

- **Web Crypto API (`SubtleCrypto`):** Standard W3C browser cryptography (AES-256-GCM / PBKDF2) used locally for `.elderglen` encrypted save export/import.
- **Web Audio API:** Standard browser audio synthesis (`audioSynth.ts`) generating 100% procedural sound effects with zero copyrighted external `.mp3`/`.wav` samples.
- **Android / iOS Wrapper Manifests:** Standard XML manifests (`AndroidManifest.xml`, `Info.plist`) formatted for Android SDK 24–34+ and iOS 15+ packaging.

---

## 5. Custom Original Artwork & Media

All key art (`src/assets/images/elderglen_hero_realm_*.jpg`, `elderglen_biomes_showcase_*.jpg`, `elderglen_multiplayer_raid_*.jpg`) and vector crest icons (`public/icon.svg`) are custom original assets generated exclusively for **Elderglen: Shattered Realms —— Online World** by **Doggybeard1-Enterprises**.
