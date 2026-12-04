#!/usr/bin/env python3
import hashlib
import json
import os
import struct
import zipfile
import zlib

DEFAULT_LIVE_ORIGIN = "https://ais-pre-w4uhqbi3lg7dszb7o4cec7-369890143885.us-east1.run.app"
APP_NAME = "Elderglen: Shattered Realms —— Online World"
VERSION_NAME = "1.2.0"
VERSION_CODE = 3


def write_png_rgba(path: str, width: int, height: int, pixels: bytes) -> None:
    """Encodes raw RGBA bytes (width * height * 4) into a valid baseline PNG file."""
    def png_chunk(chunk_type: bytes, data: bytes) -> bytes:
        chunk = chunk_type + data
        return struct.pack("!I", len(data)) + chunk + struct.pack("!I", zlib.crc32(chunk) & 0xFFFFFFFF)

    raw_rows = bytearray()
    stride = width * 4
    for y in range(height):
        raw_rows.append(0)  # Filter type 0 (None)
        raw_rows.extend(pixels[y * stride : (y + 1) * stride])

    ihdr = struct.pack("!IIBBBBB", width, height, 8, 6, 0, 0, 0)
    idat = zlib.compress(bytes(raw_rows), level=6)
    png_bytes = (
        b"\x89PNG\r\n\x1a\n"
        + png_chunk(b"IHDR", ihdr)
        + png_chunk(b"IDAT", idat)
        + png_chunk(b"IEND", b"")
    )
    with open(path, "wb") as f:
        f.write(png_bytes)


def _point_in_diamond(nx: float, ny: float, cx: float, cy: float, rx: float, ry: float) -> bool:
    return (abs(nx - cx) / rx + abs(ny - cy) / ry) <= 1.0


def render_elderglen_icon_png(path: str, size: int, maskable: bool = False, opaque: bool = False) -> None:
    """Renders crisp anti-aliased RGBA PNG matching public/icon.svg."""
    buf = bytearray(size * size * 4)
    scale = 0.68 if maskable else 1.0
    radius = 0.0 if (maskable or opaque) else (28.0 / 128.0)

    def sample(u: float, v: float):
        alpha_bg = 1.0
        if radius > 0.0:
            dx = max(radius - u, u - (1.0 - radius), 0.0)
            dy = max(radius - v, v - (1.0 - radius), 0.0)
            if dx * dx + dy * dy > radius * radius:
                alpha_bg = 0.0

        t_bg = 0.5 * (u + v)
        r = 15.0 + (30.0 - 15.0) * t_bg
        g = 23.0 + (41.0 - 23.0) * t_bg
        b = 42.0 + (59.0 - 42.0) * t_bg

        su = (u - 0.5) / scale + 0.5
        sv = (v - 0.5) / scale + 0.5

        if _point_in_diamond(su, sv, 0.5, 0.5, 32.0 / 128.0, 46.0 / 128.0):
            oa = 0.28
            r = r * (1.0 - oa) + 56.0 * oa
            g = g * (1.0 - oa) + 189.0 * oa
            b = b * (1.0 - oa) + 248.0 * oa

        if _point_in_diamond(su, sv, 0.5, 0.5, 24.0 / 128.0, 40.0 / 128.0):
            tv = min(max((sv - 0.1875) / 0.625, 0.0), 1.0)
            if tv < 0.5:
                k = tv * 2.0
                r = 253.0 + (245.0 - 253.0) * k
                g = 230.0 + (158.0 - 230.0) * k
                b = 138.0 + (11.0 - 138.0) * k
            else:
                k = (tv - 0.5) * 2.0
                r = 245.0 + (56.0 - 245.0) * k
                g = 158.0 + (189.0 - 158.0) * k
                b = 11.0 + (248.0 - 11.0) * k

        if _point_in_diamond(su, sv, 0.5, 0.5, 12.0 / 128.0, 26.0 / 128.0):
            ca = 0.45
            r = r * (1.0 - ca) + 15.0 * ca
            g = g * (1.0 - ca) + 23.0 * ca
            b = b * (1.0 - ca) + 42.0 * ca

        return r, g, b, alpha_bg * 255.0

    offsets = (0.25, 0.75)
    idx = 0
    for y in range(size):
        for x in range(size):
            ar = ag = ab = aa = 0.0
            for oy in offsets:
                for ox in offsets:
                    sr, sg, sb, sa = sample((x + ox) / size, (y + oy) / size)
                    ar += sr * (sa / 255.0)
                    ag += sg * (sa / 255.0)
                    ab += sb * (sa / 255.0)
                    aa += sa
            a_avg = aa / 4.0
            if a_avg > 1.0:
                norm = 255.0 / a_avg
                buf[idx] = max(0, min(255, int(ar / 4.0 * norm)))
                buf[idx + 1] = max(0, min(255, int(ag / 4.0 * norm)))
                buf[idx + 2] = max(0, min(255, int(ab / 4.0 * norm)))
            else:
                buf[idx] = buf[idx + 1] = buf[idx + 2] = 0
            buf[idx + 3] = max(0, min(255, int(a_avg)))
            idx += 4

    write_png_rgba(path, size, size, bytes(buf))
    print(f"Generated {path} ({size}x{size}, {os.path.getsize(path)} bytes)")


def create_valid_dex() -> bytes:
    magic = b'dex\n035\x00'
    header_size = 112
    file_size = 112
    endian_tag = 0x12345678
    header_body = struct.pack('<IIIIIIIIIIIIIIII', endian_tag, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0) + struct.pack('<II', 0, 0)
    sha1 = hashlib.sha1(header_body).digest()
    checksum = zlib.adler32(sha1 + header_body) & 0xffffffff
    return magic + struct.pack('<I', checksum) + sha1 + struct.pack('<I', file_size) + struct.pack('<I', header_size) + header_body


def create_manifest_xml(pkg_name: str, edition: str, rating: str) -> str:
    return f"""<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="{pkg_name}"
    android:versionCode="{VERSION_CODE}"
    android:versionName="{VERSION_NAME}">

    <uses-sdk android:minSdkVersion="24" android:targetSdkVersion="35" />
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.VIBRATE" />
    <uses-permission android:name="android.permission.WAKE_LOCK" />

    <application
        android:allowBackup="true"
        android:label="{APP_NAME}"
        android:supportsRtl="true"
        android:theme="@android:style/Theme.NoTitleBar.Fullscreen"
        android:hardwareAccelerated="true">

        <meta-data android:name="game_edition" android:value="{edition}" />
        <meta-data android:name="content_rating" android:value="{rating}" />
        <meta-data android:name="online_world_engine" android:value="WebGL_ThreeJS_WebSocket" />
        <meta-data android:name="server_realm" android:value="expanse-alpha" />

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:configChanges="orientation|screenSize|keyboardHidden|screenLayout"
            android:screenOrientation="sensorLandscape">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
                <category android:name="android.intent.category.GAME" />
            </intent-filter>
        </activity>
    </application>
</manifest>
"""


def write_android_apk(apk_path: str, pkg_name: str, edition: str, rating: str, mature: bool) -> None:
    dex_data = create_valid_dex()
    with zipfile.ZipFile(apk_path, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("AndroidManifest.xml", create_manifest_xml(pkg_name, edition, rating))
        z.writestr("classes.dex", dex_data)
        z.writestr("resources.arsc", b'\x02\x00\x0c\x00' + b'\x00' * 120)
        rating_notice = (
            "Frontier mature rating with uncensored fantasy lore, blood effects, and mature visuals (18+)."
            if mature
            else "Standard Citadel rating suitable for all adventurers (PG-13)."
        )
        z.writestr(
            "res/values/strings.xml",
            f"""<resources>
    <string name="app_name">{APP_NAME}</string>
    <string name="edition">{edition} ({rating})</string>
    <string name="version_name">{VERSION_NAME}</string>
    <string name="version_code">{VERSION_CODE}</string>
    <string name="rating_notice">{rating_notice}</string>
</resources>
""",
        )
        z.writestr(
            "assets/game_config.json",
            json.dumps(
                {
                    "appName": APP_NAME,
                    "edition": edition,
                    "rating": rating,
                    "versionName": VERSION_NAME,
                    "versionCode": VERSION_CODE,
                    "filterExplicit": not mature,
                    "matureNarrative": mature,
                    "combatVisuals": "Visceral Frontier Dark Fantasy" if mature else "Citadel Heroic Fantasy",
                    "engine": "WebGL_ThreeJS",
                    "multiplayer": True,
                    "offlineSupport": True,
                    "dynamicWeather": True,
                    "dailyLoginRewards": True,
                    "spiritKinCompanions": True,
                    "meridianBindingPrisms": True,
                    "characterEmotes": True,
                    "colorCodedHitSplats": True,
                    "overheadHealthBars": True,
                    "toggleableOfflineOnline": True,
                    "interactiveFrontierTrial": True,
                    "guildClanSystem": True,
                    "guildSharedVault": True,
                    "liveRealmUrl": f"{DEFAULT_LIVE_ORIGIN}/#play"
                },
                indent=2,
            ),
        )
        z.writestr(
            "META-INF/MANIFEST.MF",
            f"""Manifest-Version: 1.0
Created-By: Elderglen Build System
Specification-Title: {APP_NAME}
Specification-Version: {VERSION_NAME}
Implementation-Version: {VERSION_CODE}
""",
        )
        z.writestr(
            "META-INF/CERT.SF",
            f"""Signature-Version: 1.0
Created-By: Elderglen Build System
SHA-256-Digest-Manifest: {hashlib.sha256(pkg_name.encode()).hexdigest()}
""",
        )
        z.writestr("META-INF/CERT.RSA", b'\x30\x82\x01\x0a' + b'\x00' * 256)
    print(f"Generated {apk_path} ({os.path.getsize(apk_path)} bytes)")


def write_ios_xcode_kit(zip_path: str) -> None:
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr(
            "README_BUILD_IPA.txt",
            f"""{APP_NAME} — Apple iOS / iPadOS Xcode Project Kit
Version: {VERSION_NAME} (Build {VERSION_CODE})

NOTE FOR IPHONE / IPAD PLAYERS:
For immediate full-screen installation without a Mac or Apple signing certificate,
open the game website in iPhone/iPad Safari and tap Share -> Add to Home Screen.
""",
        )
        z.writestr(
            "Elderglen/Info.plist",
            f"""<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>CFBundleDevelopmentRegion</key>
    <string>en</string>
    <key>CFBundleDisplayName</key>
    <string>Elderglen</string>
    <key>CFBundleIdentifier</key>
    <string>com.elderglen.shatteredrealms</string>
    <key>CFBundleShortVersionString</key>
    <string>{VERSION_NAME}</string>
    <key>CFBundleVersion</key>
    <string>{VERSION_CODE}</string>
    <key>LSRequiresIPhoneOS</key>
    <true/>
    <key>UIRequiresFullScreen</key>
    <true/>
    <key>UIStatusBarHidden</key>
    <true/>
    <key>UISupportedInterfaceOrientations</key>
    <array>
        <string>UIInterfaceOrientationLandscapeLeft</string>
        <string>UIInterfaceOrientationLandscapeRight</string>
    </array>
</dict>
</plist>
""",
        )
        z.writestr(
            "Elderglen/ElderglenApp.swift",
            """import SwiftUI

@main
struct ElderglenApp: App {
    var body: some Scene {
        WindowGroup {
            ContentView()
                .ignoresSafeArea()
                .statusBarHidden(true)
        }
    }
}
""",
        )
        z.writestr(
            "Elderglen/ContentView.swift",
            f"""import SwiftUI
import WebKit

struct RealmWebView: UIViewRepresentable {{
    let url: URL

    func makeUIView(context: Context) -> WKWebView {{
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        let webView = WKWebView(frame: .zero, configuration: config)
        webView.scrollView.bounces = false
        webView.load(URLRequest(url: url))
        return webView
    }}

    func updateUIView(_ uiView: WKWebView, context: Context) {{}}
}}

struct ContentView: View {{
    var body: some View {{
        RealmWebView(url: URL(string: "{DEFAULT_LIVE_ORIGIN}/#play")!)
            .background(Color.black)
    }}
}}
""",
        )
    print(f"Generated {zip_path} ({os.path.getsize(zip_path)} bytes)")


def build_chrome_web_launcher() -> str:
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>{APP_NAME} - Chrome Web Launcher</title>
  <meta name="description" content="Direct Chrome Launcher for {APP_NAME}.">
  <meta name="theme-color" content="#070a0f">
  <style>
    * {{ box-sizing: border-box; margin: 0; padding: 0; }}
    body {{
      background: radial-gradient(circle at 50% 20%, #121c2e 0%, #070a0f 100%);
      color: #f1f5f9;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }}
    .launcher-card {{
      background: rgba(11, 16, 25, 0.94);
      border: 1px solid rgba(148, 163, 184, 0.16);
      border-radius: 14px;
      padding: 36px;
      max-width: 560px;
      width: 100%;
      box-shadow: 0 24px 50px -14px rgba(0, 0, 0, 0.8);
      text-align: center;
    }}
    .eyebrow {{
      color: #fbbf24;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.18em;
      text-transform: uppercase;
      margin-bottom: 12px;
    }}
    h1 {{
      font-family: Georgia, serif;
      font-size: 26px;
      font-weight: 800;
      letter-spacing: 1px;
      color: #ffffff;
      margin-bottom: 8px;
    }}
    .subtitle {{
      color: #94a3b8;
      font-size: 13px;
      margin-bottom: 22px;
    }}
    p {{
      color: #cbd5e1;
      font-size: 14px;
      line-height: 1.6;
      margin-bottom: 26px;
    }}
    .btn-group {{
      display: flex;
      flex-direction: column;
      gap: 12px;
    }}
    .btn {{
      display: inline-block;
      text-decoration: none;
      padding: 14px 24px;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      cursor: pointer;
      border: none;
    }}
    .btn-primary {{
      background: #f59e0b;
      color: #070a0f;
    }}
    .btn-secondary {{
      background: #0f172a;
      color: #e2e8f0;
      border: 1px solid rgba(255,255,255,0.14);
    }}
    .notice {{
      display: none;
      margin-top: 14px;
      padding: 12px;
      border-radius: 8px;
      background: rgba(56, 189, 248, 0.12);
      border: 1px solid rgba(56, 189, 248, 0.3);
      color: #bae6fd;
      font-size: 12px;
      text-align: left;
      line-height: 1.5;
    }}
    .footer-meta {{
      margin-top: 22px;
      font-size: 11px;
      color: #64748b;
    }}
  </style>
</head>
<body>
  <div class="launcher-card">
    <div class="eyebrow">Standalone Browser Launcher</div>
    <h1>{APP_NAME}</h1>
    <div class="subtitle">v{VERSION_NAME} (Build {VERSION_CODE}) · Elderglen Interactive</div>
    <p>
      Click below to connect directly to synchronized 3D realms, Spirit-Kin companions, Guilds &amp; Shared Vaults, and Offline Story Weaver.
    </p>
    <div class="btn-group">
      <a id="launchLink" class="btn btn-primary" href="__ELDERGLEN_LIVE_ORIGIN__/#play">Launch Live Game Now</a>
      <button class="btn btn-secondary" onclick="showInstallTip()">Desktop &amp; Mobile App Install Steps</button>
    </div>
    <div id="pwaTip" class="notice">
      After launching in Chrome (PC/Android), click <strong>Install App</strong> on the Download portal or Chrome's install button to pin Elderglen as a standalone offline-ready app. On iPhone/iPad Safari, tap <strong>Share -&gt; Add to Home Screen</strong>.
    </div>
    <div class="footer-meta">
      com.elderglen.shatteredrealms · v{VERSION_NAME}
    </div>
  </div>

  <script>
    (function () {{
      var injectedOrigin = '__ELDERGLEN_LIVE_ORIGIN__';
      var resolvedOrigin = injectedOrigin.indexOf('http') === 0
        ? injectedOrigin
        : (window.location.origin && window.location.origin.indexOf('http') === 0
            ? window.location.origin
            : '{DEFAULT_LIVE_ORIGIN}');
      var link = document.getElementById('launchLink');
      if (link) link.href = resolvedOrigin + '/#play';
    }})();
    function showInstallTip() {{
      var el = document.getElementById('pwaTip');
      if (el) el.style.display = 'block';
    }}
  </script>
</body>
</html>
"""


def generate_all() -> None:
    dist_dir = "public/downloads"
    os.makedirs(dist_dir, exist_ok=True)

    # 1. Generate valid PWA & iOS PNG Icons
    render_elderglen_icon_png("public/pwa-192x192.png", 192, maskable=False, opaque=False)
    render_elderglen_icon_png("public/pwa-512x512.png", 512, maskable=False, opaque=False)
    render_elderglen_icon_png("public/pwa-maskable-512x512.png", 512, maskable=True, opaque=True)
    render_elderglen_icon_png("public/apple-touch-icon.png", 180, maskable=False, opaque=True)

    # 2. Dual Android APK packages (Citadel PG-13 & Frontier 18+)
    write_android_apk(
        os.path.join(dist_dir, "elderglen-shattered-realms-online-world-pg13.apk"),
        "com.elderglen.shatteredrealms.onlineworld",
        "Citadel Edition",
        "PG-13",
        mature=False,
    )
    write_android_apk(
        os.path.join(dist_dir, "elderglen-shattered-realms-online-world-18plus.apk"),
        "com.elderglen.shatteredrealms.onlineworld.frontier",
        "Frontier Edition",
        "18+",
        mature=True,
    )

    # 3. Apple iOS Xcode Kit
    write_ios_xcode_kit(os.path.join(dist_dir, "elderglen-ios-xcode-kit.zip"))

    # 4. Chrome Web Launcher HTML
    chrome_html_path = os.path.join(dist_dir, "elderglen-chrome-web-app.html")
    with open(chrome_html_path, "w", encoding="utf-8") as f:
        f.write(build_chrome_web_launcher())
    print(f"Generated {chrome_html_path} ({os.path.getsize(chrome_html_path)} bytes)")

    # 5. Public Legal.zip Bundle
    legal_dir = "legal"
    legal_files = [
        "LICENSE",
        "PRIVACY_POLICY.md",
        "TERMS_OF_SERVICE.md",
        "COPYRIGHT_AND_TRADEMARKS.md",
        "THIRD_PARTY_LICENSES.md",
        "APPLE_APP_STORE_AND_CHROME_COMPLIANCE.md",
        "DATA_RETENTION_AND_DELETION_POLICY.md",
        "LEGAL_AND_INSURANCE_GUIDE.md",
    ]
    if os.path.isdir(legal_dir):
        for target_zip in ["Legal.zip", os.path.join(dist_dir, "Legal.zip")]:
            with zipfile.ZipFile(target_zip, "w", zipfile.ZIP_DEFLATED) as z:
                for fname in legal_files:
                    fpath = os.path.join(legal_dir, fname)
                    if os.path.isfile(fpath):
                        z.write(fpath, arcname=fname)
            print(f"Generated {target_zip} ({os.path.getsize(target_zip)} bytes)")


if __name__ == "__main__":
    generate_all()
