# Google Play & Android Compliance Checklist

**Application:** Elderglen: Shattered Realms —— Online World (`v1.2.0`, `versionCode: 3`)  
**Publisher:** Elderglen Interactive  

---

## 1. Dual-APK Separation & Parity

1. **PG-13 Citadel Edition (`com.elderglen.shatteredrealms.onlineworld`):** Standard heroic shaders and filtered dialogue suitable for Google Play target rating ceilings.
2. **18+ Frontier Edition (`com.elderglen.shatteredrealms.onlineworld.frontier`):** Direct outside distribution gated behind the stateless 18+ Age Verification & Legal Waiver flow (`POST /api/verify-age-18plus`).
3. **100% Mechanical Parity:** Both APKs run identical core mechanics, Spirit-Kin companion systems, emotes, hit splats, encrypted saves, and multiplayer realm sync.

---

## 2. Android Manifest & Data Safety

- **Permissions:** Only `INTERNET`, `ACCESS_NETWORK_STATE`, `VIBRATE`, and `WAKE_LOCK`. Zero Location, Camera, Microphone, Contacts, Call Logs, or Storage permissions.
- **No Persistent User Accounts:** Local sandbox saves + ephemeral RAM-only `/ws` sessions.
- **Zero Trackers or Ad Networks:** Zero analytics cookies, zero GAID usage, and zero plaintext PII bundled into APK manifests or assets.
- **Security:** TLS encryption (`https://` / `wss://`), local AES-256-GCM save encryption, and Salt & Pepper HMAC-SHA256 verification digests.
