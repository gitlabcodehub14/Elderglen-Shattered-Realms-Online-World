#!/usr/bin/env python3
import base64
import json
import os
import shutil
import struct
import subprocess
import tempfile
import uuid
import zipfile
import zlib

DEFAULT_LIVE_ORIGIN = "https://ais-pre-w4uhqbi3lg7dszb7o4cec7-369890143885.us-east1.run.app"
APP_NAME = "Elderglen: Shattered Realms —— Online World"
VERSION_NAME = "1.2.1"
VERSION_CODE = 4
ANDROID_JAR = "/usr/lib/android-sdk/platforms/android-23/android.jar"


def write_png_rgba(path: str, width: int, height: int, pixels: bytes) -> None:
    """Encodes raw RGBA bytes (width * height * 4) into a valid baseline PNG file."""
    def png_chunk(chunk_type: bytes, data: bytes) -> bytes:
        chunk = chunk_type + data
        return struct.pack("!I", len(data)) + chunk + struct.pack("!I", zlib.crc32(chunk) & 0xFFFFFFFF)

    raw_rows = bytearray()
    stride = width * 4
    for y in range(height):
        raw_rows.append(0)
        raw_rows.extend(pixels[y * stride : (y + 1) * stride])

    ihdr = struct.pack("!IIBBBBB", width, height, 8, 6, 0, 0, 0)
    idat = zlib.compress(bytes(raw_rows), level=6)
    png_bytes = (
        b"\x89PNG\r\n\x1a\n"
        + png_chunk(b"IHDR", ihdr)
        + png_chunk(b"IDAT", idat)
        + png_chunk(b"IEND", b"")
    )
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    with open(path, "wb") as f:
        f.write(png_bytes)


def _point_in_diamond(nx: float, ny: float, cx: float, cy: float, rx: float, ry: float) -> bool:
    return (abs(nx - cx) / rx + abs(ny - cy) / ry) <= 1.0


def render_elderglen_icon_png(
    path: str,
    size: int,
    maskable: bool = False,
    opaque: bool = False,
    mature: bool = False,
) -> None:
    """Renders crisp anti-aliased RGBA PNG matching Elderglen crystalline motif."""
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
        if mature:
            r = 24.0 + (45.0 - 24.0) * t_bg
            g = 12.0 + (18.0 - 12.0) * t_bg
            b = 20.0 + (32.0 - 20.0) * t_bg
        else:
            r = 15.0 + (30.0 - 15.0) * t_bg
            g = 23.0 + (41.0 - 23.0) * t_bg
            b = 42.0 + (59.0 - 42.0) * t_bg

        su = (u - 0.5) / scale + 0.5
        sv = (v - 0.5) / scale + 0.5

        if _point_in_diamond(su, sv, 0.5, 0.5, 32.0 / 128.0, 46.0 / 128.0):
            oa = 0.30
            if mature:
                r = r * (1.0 - oa) + 244.0 * oa
                g = g * (1.0 - oa) + 63.0 * oa
                b = b * (1.0 - oa) + 94.0 * oa
            else:
                r = r * (1.0 - oa) + 56.0 * oa
                g = g * (1.0 - oa) + 189.0 * oa
                b = b * (1.0 - oa) + 248.0 * oa

        if _point_in_diamond(su, sv, 0.5, 0.5, 24.0 / 128.0, 40.0 / 128.0):
            tv = min(max((sv - 0.1875) / 0.625, 0.0), 1.0)
            if mature:
                if tv < 0.5:
                    k = tv * 2.0
                    r = 253.0 + (244.0 - 253.0) * k
                    g = 186.0 + (63.0 - 186.0) * k
                    b = 116.0 + (94.0 - 116.0) * k
                else:
                    k = (tv - 0.5) * 2.0
                    r = 244.0 + (159.0 - 244.0) * k
                    g = 63.0 + (18.0 - 63.0) * k
                    b = 94.0 + (57.0 - 94.0) * k
            else:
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


def create_manifest_xml(pkg_name: str, edition: str, rating: str) -> str:
    return f"""<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="{pkg_name}"
    android:versionCode="{VERSION_CODE}"
    android:versionName="{VERSION_NAME}">

    <uses-sdk android:minSdkVersion="23" android:targetSdkVersion="34" />
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.VIBRATE" />
    <uses-permission android:name="android.permission.WAKE_LOCK" />

    <application
        android:allowBackup="true"
        android:icon="@mipmap/ic_launcher"
        android:label="@string/app_name"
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
            android:configChanges="orientation|screenSize|keyboardHidden|screenLayout|smallestScreenSize"
            android:screenOrientation="fullSensor">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>
"""


def create_main_activity_java(pkg_name: str, edition_slug: str, edition_label: str) -> str:
    target_url = f"{DEFAULT_LIVE_ORIGIN}/?edition={edition_slug}#play"
    offline_accent = "#fb7185" if edition_slug == "18plus" else "#f59e0b"
    return f"""package {pkg_name};

import android.app.Activity;
import android.graphics.Color;
import android.net.http.SslError;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.SslErrorHandler;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

public class MainActivity extends Activity {{
    private static final String REALM_URL = "{target_url}";
    private WebView webView;

    @Override
    protected void onCreate(Bundle savedInstanceState) {{
        super.onCreate(savedInstanceState);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        getWindow().setFlags(
            WindowManager.LayoutParams.FLAG_FULLSCREEN | WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON,
            WindowManager.LayoutParams.FLAG_FULLSCREEN | WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
        );
        enableImmersiveMode();

        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#070a0f"));
        webView.setLayerType(View.LAYER_TYPE_HARDWARE, null);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {{
            settings.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);
        }}

        webView.setWebChromeClient(new WebChromeClient());
        webView.setWebViewClient(new WebViewClient() {{
            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {{
                if (request != null && request.isForMainFrame()) {{
                    showOfflineSplash(view);
                }}
            }}

            @Override
            public void onReceivedError(WebView view, int errorCode, String description, String failingUrl) {{
                showOfflineSplash(view);
            }}

            @Override
            public void onReceivedSslError(WebView view, SslErrorHandler handler, SslError error) {{
                handler.cancel();
            }}
        }});

        setContentView(webView);
        webView.loadUrl(REALM_URL);
    }}

    private void showOfflineSplash(WebView view) {{
        String html = "<!DOCTYPE html><html><body style='margin:0;background:#070a0f;color:#e2e8f0;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;text-align:center;padding:24px;'>"
            + "<div style='max-width:420px;border:1px solid rgba(255,255,255,0.12);border-radius:14px;padding:28px;background:#0b1019;'>"
            + "<div style='color:{offline_accent};font-size:12px;font-weight:700;letter-spacing:2px;text-transform:uppercase;margin-bottom:8px;'>{edition_label} · v{VERSION_NAME}</div>"
            + "<h2 style='margin:0 0 12px 0;font-size:20px;color:#fff;'>Realm Connection Required</h2>"
            + "<p style='font-size:14px;color:#94a3b8;line-height:1.5;margin:0 0 20px 0;'>Connect to Wi-Fi or mobile data to load the live Elderglen 3D realm and sync offline cache.</p>"
            + "<a href='" + REALM_URL + "' style='display:inline-block;padding:12px 24px;background:{offline_accent};color:#070a0f;font-weight:700;border-radius:8px;text-decoration:none;'>Reconnect Now</a>"
            + "</div></body></html>";
        view.loadDataWithBaseURL(null, html, "text/html", "UTF-8", null);
    }}

    private void enableImmersiveMode() {{
        View decor = getWindow().getDecorView();
        decor.setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_FULLSCREEN
        );
    }}

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {{
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {{
            enableImmersiveMode();
        }}
    }}

    @Override
    public void onBackPressed() {{
        if (webView != null && webView.canGoBack()) {{
            webView.goBack();
        }} else {{
            super.onBackPressed();
        }}
    }}
}}
"""


def ensure_keystore() -> str:
    keystore_path = os.path.abspath("elderglen-release.keystore")
    if not os.path.exists(keystore_path):
        subprocess.run(
            [
                "keytool",
                "-genkey",
                "-v",
                "-keystore",
                keystore_path,
                "-alias",
                "elderglen",
                "-keyalg",
                "RSA",
                "-keysize",
                "2048",
                "-startdate",
                "2024/01/01 00:00:00",
                "-validity",
                "10000",
                "-storepass",
                "elderglen123",
                "-keypass",
                "elderglen123",
                "-dname",
                "CN=Elderglen Interactive, OU=Development, O=Elderglen, L=Realm, ST=Expanse, C=US",
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
    return keystore_path


def write_android_apk(
    apk_path: str,
    pkg_name: str,
    edition: str,
    rating: str,
    mature: bool,
) -> None:
    """Compiles a genuine Android APK using aapt, javac, dalvik-exchange, zipalign, and apksigner."""
    apk_abs_path = os.path.abspath(apk_path)
    os.makedirs(os.path.dirname(apk_abs_path), exist_ok=True)
    keystore = ensure_keystore()
    edition_slug = "18plus" if mature else "pg13"

    with tempfile.TemporaryDirectory(prefix=f"elderglen_apk_{edition_slug}_") as work:
        pkg_rel = os.path.join(*pkg_name.split("."))
        src_dir = os.path.join(work, "src", pkg_rel)
        res_dir = os.path.join(work, "res")
        assets_dir = os.path.join(work, "assets")
        gen_dir = os.path.join(work, "gen")
        obj_dir = os.path.join(work, "obj")
        os.makedirs(src_dir, exist_ok=True)
        os.makedirs(os.path.join(res_dir, "values"), exist_ok=True)
        os.makedirs(assets_dir, exist_ok=True)
        os.makedirs(gen_dir, exist_ok=True)
        os.makedirs(obj_dir, exist_ok=True)

        # Render custom mipmap launcher icons across densities
        densities = [
            ("mipmap-mdpi", 48),
            ("mipmap-hdpi", 72),
            ("mipmap-xhdpi", 96),
            ("mipmap-xxhdpi", 144),
            ("mipmap-xxxhdpi", 192),
        ]
        for folder, px in densities:
            render_elderglen_icon_png(
                os.path.join(res_dir, folder, "ic_launcher.png"),
                px,
                maskable=False,
                opaque=False,
                mature=mature,
            )

        manifest_path = os.path.join(work, "AndroidManifest.xml")
        with open(manifest_path, "w", encoding="utf-8") as f:
            f.write(create_manifest_xml(pkg_name, edition, rating))

        rating_notice = (
            "Frontier mature rating with dark fantasy shaders, visceral visuals, and uncensored lore (18+)."
            if mature
            else "Standard Citadel rating suitable for adventurers ages 13+ (PG-13)."
        )
        short_label = "Elderglen 18+" if mature else "Elderglen"
        with open(os.path.join(res_dir, "values", "strings.xml"), "w", encoding="utf-8") as f:
            f.write(
                f"""<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">{short_label}</string>
    <string name="full_title">{APP_NAME}</string>
    <string name="edition">{edition} ({rating})</string>
    <string name="version_name">{VERSION_NAME}</string>
    <string name="version_code">{VERSION_CODE}</string>
    <string name="rating_notice">{rating_notice}</string>
</resources>
"""
            )

        with open(os.path.join(assets_dir, "game_config.json"), "w", encoding="utf-8") as f:
            json.dump(
                {
                    "appName": APP_NAME,
                    "edition": edition,
                    "rating": rating,
                    "versionName": VERSION_NAME,
                    "versionCode": VERSION_CODE,
                    "filterExplicit": not mature,
                    "matureNarrative": mature,
                    "combatVisuals": (
                        "Visceral Frontier Dark Fantasy" if mature else "Citadel Heroic Fantasy"
                    ),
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
                    "minimapOverlay": True,
                    "liveRealmUrl": f"{DEFAULT_LIVE_ORIGIN}/?edition={edition_slug}#play",
                },
                f,
                indent=2,
            )

        main_java_path = os.path.join(src_dir, "MainActivity.java")
        with open(main_java_path, "w", encoding="utf-8") as f:
            f.write(create_main_activity_java(pkg_name, edition_slug, f"{edition} ({rating})"))

        unsigned_apk = os.path.join(work, "unsigned.apk")
        aligned_apk = os.path.join(work, "aligned.apk")
        compiled_res = os.path.join(work, "compiled_res.zip")

        aapt2_bin = shutil.which("aapt2")
        if not aapt2_bin:
            for candidate in (
                "/usr/lib/android-sdk/build-tools/29.0.3/aapt2",
                "/usr/lib/android-sdk/build-tools/debian/aapt2",
            ):
                if os.path.exists(candidate):
                    aapt2_bin = candidate
                    break
        if not aapt2_bin:
            raise FileNotFoundError("aapt2 binary not found")

        # 1. Compile resources with modern aapt2 and link AndroidManifest.xml + resources + assets
        subprocess.run(
            [aapt2_bin, "compile", "--dir", res_dir, "-o", compiled_res],
            check=True,
        )
        subprocess.run(
            [
                aapt2_bin,
                "link",
                "-o",
                unsigned_apk,
                "-I",
                ANDROID_JAR,
                "--manifest",
                manifest_path,
                "--java",
                gen_dir,
                "-A",
                assets_dir,
                "--min-sdk-version",
                "23",
                "--target-sdk-version",
                "34",
                "--version-code",
                str(VERSION_CODE),
                "--version-name",
                VERSION_NAME,
                compiled_res,
            ],
            check=True,
        )

        # 2. Compile Java source + R.java into Java 8 classfiles
        r_java_path = os.path.join(gen_dir, pkg_rel, "R.java")
        subprocess.run(
            [
                "javac",
                "-source",
                "1.8",
                "-target",
                "1.8",
                "-bootclasspath",
                ANDROID_JAR,
                "-d",
                obj_dir,
                main_java_path,
                r_java_path,
            ],
            check=True,
        )

        # 3. Convert Java classfiles into Dalvik classes.dex
        dex_path = os.path.join(work, "classes.dex")
        subprocess.run(
            [
                "dalvik-exchange",
                "--dex",
                f"--output={dex_path}",
                obj_dir,
            ],
            check=True,
        )

        # 4. Package classes.dex uncompressed into unsigned.apk for clean mmap & alignment
        with open(dex_path, "rb") as df:
            dex_bytes = df.read()
        dex_info = zipfile.ZipInfo("classes.dex", date_time=(1980, 1, 1, 0, 0, 0))
        dex_info.compress_type = zipfile.ZIP_STORED
        dex_info.external_attr = 0o644 << 16
        with zipfile.ZipFile(unsigned_apk, "a") as zf:
            zf.writestr(dex_info, dex_bytes)

        # 5. Align APK on 4-byte boundaries
        subprocess.run(
            ["zipalign", "-p", "-f", "4", unsigned_apk, aligned_apk],
            check=True,
        )

        # 6. Cryptographically sign with v1 + v2 + v3 schemes via apksigner
        subprocess.run(
            [
                "apksigner",
                "sign",
                "--min-sdk-version",
                "23",
                "--v1-signing-enabled",
                "true",
                "--v2-signing-enabled",
                "true",
                "--v3-signing-enabled",
                "true",
                "--v4-signing-enabled",
                "false",
                "--ks",
                keystore,
                "--ks-key-alias",
                "elderglen",
                "--ks-pass",
                "pass:elderglen123",
                "--key-pass",
                "pass:elderglen123",
                "--out",
                apk_abs_path,
                aligned_apk,
            ],
            check=True,
        )

        # 7. Clean optional v4 sidecar and verify alignment, signature & manifest badging
        idsig_path = f"{apk_abs_path}.idsig"
        if os.path.exists(idsig_path):
            os.remove(idsig_path)
        subprocess.run(["zipalign", "-c", "-p", "4", apk_abs_path], check=True)
        subprocess.run(["apksigner", "verify", "--verbose", apk_abs_path], check=True)
        subprocess.run([aapt2_bin, "dump", "badging", apk_abs_path], check=True, stdout=subprocess.DEVNULL)

    print(f"Compiled (aapt2), aligned, signed (v1+v2+v3), and verified {apk_path} ({os.path.getsize(apk_abs_path)} bytes)")


def build_ios_mobileconfig(icon_png_path: str) -> str:
    """Builds an Apple iOS/iPadOS .mobileconfig Web Clip profile with embedded app icon."""
    with open(icon_png_path, "rb") as f:
        icon_b64 = base64.b64encode(f.read()).decode("ascii")
    # Stable deterministic UUIDs derived from version
    root_uuid = str(uuid.uuid5(uuid.NAMESPACE_DNS, f"com.elderglen.shatteredrealms.profile.{VERSION_NAME}"))
    clip_uuid = str(uuid.uuid5(uuid.NAMESPACE_DNS, f"com.elderglen.shatteredrealms.webclip.{VERSION_NAME}"))

    return f"""<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>PayloadContent</key>
    <array>
        <dict>
            <key>FullScreen</key>
            <true/>
            <key>Icon</key>
            <data>
            {icon_b64}
            </data>
            <key>IsRemovable</key>
            <true/>
            <key>Label</key>
            <string>Elderglen</string>
            <key>PayloadDescription</key>
            <string>Installs Elderglen: Shattered Realms Online World v{VERSION_NAME} as a full-screen iOS Home Screen app.</string>
            <key>PayloadDisplayName</key>
            <string>Elderglen Web Clip (v{VERSION_NAME})</string>
            <key>PayloadIdentifier</key>
            <string>com.elderglen.shatteredrealms.webclip</string>
            <key>PayloadType</key>
            <string>com.apple.webClip.managed</string>
            <key>PayloadUUID</key>
            <string>{clip_uuid}</string>
            <key>PayloadVersion</key>
            <integer>1</integer>
            <key>Precomposed</key>
            <true/>
            <key>URL</key>
            <string>__ELDERGLEN_LIVE_ORIGIN__/#play</string>
        </dict>
    </array>
    <key>PayloadDescription</key>
    <string>Adds the standalone full-screen launcher for {APP_NAME} v{VERSION_NAME} (Build {VERSION_CODE}) to your iPhone or iPad Home Screen.</string>
    <key>PayloadDisplayName</key>
    <string>Elderglen Online World (iOS v{VERSION_NAME})</string>
    <key>PayloadIdentifier</key>
    <string>com.elderglen.shatteredrealms.ios</string>
    <key>PayloadOrganization</key>
    <string>Elderglen Interactive</string>
    <key>PayloadRemovalDisallowed</key>
    <false/>
    <key>PayloadType</key>
    <string>Configuration</string>
    <key>PayloadUUID</key>
    <string>{root_uuid}</string>
    <key>PayloadVersion</key>
    <integer>1</integer>
</dict>
</plist>
"""


def write_ios_xcode_kit(zip_path: str, icon_180_path: str, mobileconfig_path: str) -> None:
    with tempfile.TemporaryDirectory(prefix="elderglen_ios_icons_") as tmp_dir:
        icon_1024_path = os.path.join(tmp_dir, "Icon-1024.png")
        render_elderglen_icon_png(icon_1024_path, 1024, maskable=False, opaque=True, mature=False)

        with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as z:
            z.writestr(
                "README_BUILD_IPA.txt",
                f"""{APP_NAME} — Apple iOS / iPadOS Xcode Project Kit
Version: {VERSION_NAME} (Build {VERSION_CODE})

TWO WAYS TO INSTALL ON IPHONE / IPAD:
1. Instant Install (No Mac Required):
   Install "Elderglen-iOS-WebClip.mobileconfig" in iOS Safari (or tap Share -> Add to Home Screen).

2. Compile Native Xcode Archive (.ipa):
   Open Elderglen.xcodeproj in Xcode 15+ (iOS 15+ target), select your Apple Developer Team,
   and press Build & Run or Product -> Archive.
""",
            )
            z.write(mobileconfig_path, arcname="Elderglen-iOS-WebClip.mobileconfig")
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
    <key>CFBundleExecutable</key>
    <string>$(EXECUTABLE_NAME)</string>
    <key>CFBundleIdentifier</key>
    <string>com.elderglen.shatteredrealms</string>
    <key>CFBundleInfoDictionaryVersion</key>
    <string>6.0</string>
    <key>CFBundleName</key>
    <string>$(PRODUCT_NAME)</string>
    <key>CFBundlePackageType</key>
    <string>APPL</string>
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
    <key>UIViewControllerBasedStatusBarAppearance</key>
    <false/>
    <key>UILaunchScreen</key>
    <dict/>
    <key>UISupportedInterfaceOrientations</key>
    <array>
        <string>UIInterfaceOrientationPortrait</string>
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
        config.mediaTypesRequiringUserActionForPlayback = []
        let webView = WKWebView(frame: .zero, configuration: config)
        webView.scrollView.bounces = false
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.isOpaque = false
        webView.backgroundColor = UIColor(red: 0.027, green: 0.039, blue: 0.059, alpha: 1.0)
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
            z.writestr(
                "Elderglen/game_config.json",
                json.dumps(
                    {
                        "appName": APP_NAME,
                        "platform": "iOS / iPadOS",
                        "versionName": VERSION_NAME,
                        "versionCode": VERSION_CODE,
                        "minimapOverlay": True,
                        "guildClanSystem": True,
                        "guildSharedVault": True,
                        "spiritKinCompanions": True,
                        "liveRealmUrl": f"{DEFAULT_LIVE_ORIGIN}/#play",
                    },
                    indent=2,
                ),
            )
            z.writestr(
                "Elderglen/Assets.xcassets/Contents.json",
                json.dumps({"info": {"author": "xcode", "version": 1}}, indent=2),
            )
            z.writestr(
                "Elderglen/Assets.xcassets/AppIcon.appiconset/Contents.json",
                json.dumps(
                    {
                        "images": [
                            {
                                "filename": "Icon-180.png",
                                "idiom": "iphone",
                                "scale": "3x",
                                "size": "60x60",
                            },
                            {
                                "filename": "Icon-1024.png",
                                "idiom": "universal",
                                "platform": "ios",
                                "size": "1024x1024",
                            },
                        ],
                        "info": {"author": "xcode", "version": 1},
                    },
                    indent=2,
                ),
            )
            z.write(icon_180_path, arcname="Elderglen/Assets.xcassets/AppIcon.appiconset/Icon-180.png")
            z.write(icon_1024_path, arcname="Elderglen/Assets.xcassets/AppIcon.appiconset/Icon-1024.png")
            z.writestr(
                "Elderglen.xcodeproj/project.pbxproj",
                f"""// !$*UTF8*$!
{{
	archiveVersion = 1;
	classes = {{}};
	objectVersion = 56;
	objects = {{
		A1000001 /* ElderglenApp.swift */ = {{isa = PBXFileReference; lastKnownFileType = sourcecode.swift; path = ElderglenApp.swift; sourceTree = "<group>"; }};
		A1000002 /* ContentView.swift */ = {{isa = PBXFileReference; lastKnownFileType = sourcecode.swift; path = ContentView.swift; sourceTree = "<group>"; }};
		A1000003 /* Assets.xcassets */ = {{isa = PBXFileReference; lastKnownFileType = folder.assetcatalog; path = Assets.xcassets; sourceTree = "<group>"; }};
		A1000004 /* Info.plist */ = {{isa = PBXFileReference; lastKnownFileType = text.plist.xml; path = Info.plist; sourceTree = "<group>"; }};
		A1000005 /* Elderglen.app */ = {{isa = PBXFileReference; explicitFileType = wrapper.application; includeInIndex = 0; path = Elderglen.app; sourceTree = BUILT_PRODUCTS_DIR; }};
		B1000001 /* ElderglenApp.swift in Sources */ = {{isa = PBXBuildFile; fileRef = A1000001; }};
		B1000002 /* ContentView.swift in Sources */ = {{isa = PBXBuildFile; fileRef = A1000002; }};
		B1000003 /* Assets.xcassets in Resources */ = {{isa = PBXBuildFile; fileRef = A1000003; }};
		C1000001 /* Sources */ = {{isa = PBXSourcesBuildPhase; buildActionMask = 2147483647; files = (B1000001, B1000002); runOnlyForDeploymentPostprocessing = 0; }};
		C1000002 /* Resources */ = {{isa = PBXResourcesBuildPhase; buildActionMask = 2147483647; files = (B1000003); runOnlyForDeploymentPostprocessing = 0; }};
		D1000001 /* Elderglen */ = {{isa = PBXGroup; children = (A1000001, A1000002, A1000003, A1000004); path = Elderglen; sourceTree = "<group>"; }};
		D1000002 /* Products */ = {{isa = PBXGroup; children = (A1000005); name = Products; sourceTree = "<group>"; }};
		D1000000 = {{isa = PBXGroup; children = (D1000001, D1000002); sourceTree = "<group>"; }};
		E1000001 /* Debug */ = {{isa = XCBuildConfiguration; buildSettings = {{ASSETCATALOG_COMPILER_APPICON_NAME = AppIcon; CURRENT_PROJECT_VERSION = {VERSION_CODE}; INFOPLIST_FILE = Elderglen/Info.plist; IPHONEOS_DEPLOYMENT_TARGET = 15.0; MARKETING_VERSION = {VERSION_NAME}; PRODUCT_BUNDLE_IDENTIFIER = com.elderglen.shatteredrealms; PRODUCT_NAME = Elderglen; SWIFT_VERSION = 5.0; TARGETED_DEVICE_FAMILY = "1,2"; }}; name = Debug; }};
		E1000002 /* Release */ = {{isa = XCBuildConfiguration; buildSettings = {{ASSETCATALOG_COMPILER_APPICON_NAME = AppIcon; CURRENT_PROJECT_VERSION = {VERSION_CODE}; INFOPLIST_FILE = Elderglen/Info.plist; IPHONEOS_DEPLOYMENT_TARGET = 15.0; MARKETING_VERSION = {VERSION_NAME}; PRODUCT_BUNDLE_IDENTIFIER = com.elderglen.shatteredrealms; PRODUCT_NAME = Elderglen; SWIFT_VERSION = 5.0; TARGETED_DEVICE_FAMILY = "1,2"; }}; name = Release; }};
		F1000001 /* Build configuration list for PBXNativeTarget "Elderglen" */ = {{isa = XCConfigurationList; buildConfigurations = (E1000001, E1000002); defaultConfigurationIsVisible = 0; defaultConfigurationName = Release; }};
		F1000002 /* Build configuration list for PBXProject "Elderglen" */ = {{isa = XCConfigurationList; buildConfigurations = (E1000001, E1000002); defaultConfigurationIsVisible = 0; defaultConfigurationName = Release; }};
		T1000001 /* Elderglen */ = {{isa = PBXNativeTarget; buildConfigurationList = F1000001; buildPhases = (C1000001, C1000002); buildRules = (); dependencies = (); name = Elderglen; productName = Elderglen; productReference = A1000005; productType = "com.apple.product-type.application"; }};
		P1000001 /* Project object */ = {{isa = PBXProject; attributes = {{LastUpgradeCheck = 1500; }}; buildConfigurationList = F1000002; compatibilityVersion = "Xcode 14.0"; developmentRegion = en; hasScannedForEncodings = 0; knownRegions = (en, Base); mainGroup = D1000000; productRefGroup = D1000002; projectDirPath = ""; projectRoot = ""; targets = (T1000001); }};
	}};
	rootObject = P1000001;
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
      Click below to connect directly to synchronized 3D realms, Minimap Radar, Spirit-Kin companions, Guilds &amp; Shared Vaults, and Offline Story Weaver.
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

    # Clean up stale unused Android studio zip archives if present
    for stale in [
        "elderglen-android-pg13-studio-kit.zip",
        "elderglen-android-18plus-studio-kit.zip",
    ]:
        stale_path = os.path.join(dist_dir, stale)
        if os.path.exists(stale_path):
            os.remove(stale_path)
            print(f"Removed stale archive {stale_path}")

    # 1. Generate valid PWA & iOS PNG Icons
    render_elderglen_icon_png("public/pwa-192x192.png", 192, maskable=False, opaque=False, mature=False)
    render_elderglen_icon_png("public/pwa-512x512.png", 512, maskable=False, opaque=False, mature=False)
    render_elderglen_icon_png("public/pwa-maskable-512x512.png", 512, maskable=True, opaque=True, mature=False)
    render_elderglen_icon_png("public/apple-touch-icon.png", 180, maskable=False, opaque=True, mature=False)

    # 2. Dual Compiled & Cryptographically Signed Android APKs (Citadel PG-13 & Frontier 18+)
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

    # 3. Apple iOS Web Clip (.mobileconfig) + Updated Xcode Project Kit (.zip)
    ios_mobileconfig_path = os.path.join(dist_dir, "elderglen-ios-webclip.mobileconfig")
    with open(ios_mobileconfig_path, "w", encoding="utf-8") as f:
        f.write(build_ios_mobileconfig("public/apple-touch-icon.png"))
    print(f"Generated {ios_mobileconfig_path} ({os.path.getsize(ios_mobileconfig_path)} bytes)")

    write_ios_xcode_kit(
        os.path.join(dist_dir, "elderglen-ios-xcode-kit.zip"),
        "public/apple-touch-icon.png",
        ios_mobileconfig_path,
    )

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

    # 6. Lazy-loaded client fallback bundle for strict third-party cookie-blocking browsers inside iframes
    os.makedirs("src/generated", exist_ok=True)
    fallback_files = [
        ("elderglen-shattered-realms-online-world-pg13.apk", "application/vnd.android.package-archive"),
        ("elderglen-shattered-realms-online-world-18plus.apk", "application/vnd.android.package-archive"),
        ("elderglen-ios-webclip.mobileconfig", "application/x-apple-aspen-config"),
        ("elderglen-ios-xcode-kit.zip", "application/zip"),
        ("elderglen-chrome-web-app.html", "text/html"),
        ("Legal.zip", "application/zip"),
    ]
    entries = []
    for fname, mime in fallback_files:
        fpath = os.path.join(dist_dir, fname)
        if os.path.isfile(fpath):
            with open(fpath, "rb") as f:
                b64 = base64.b64encode(f.read()).decode("ascii")
            entries.append(
                f'  {json.dumps(fname)}: {{ mime: {json.dumps(mime)}, base64: {json.dumps(b64)} }}'
            )
    ts_content = (
        "// Auto-generated by scripts/generate_packages.py. Do not edit manually.\n"
        "export interface FallbackPackageRecord {\n"
        "  mime: string;\n"
        "  base64: string;\n"
        "}\n\n"
        "export const PACKAGE_FALLBACKS: Record<string, FallbackPackageRecord> = {\n"
        + ",\n".join(entries)
        + "\n};\n"
    )
    with open("src/generated/packageFallbacks.ts", "w", encoding="utf-8") as f:
        f.write(ts_content)
    print(f"Generated src/generated/packageFallbacks.ts ({os.path.getsize('src/generated/packageFallbacks.ts')} bytes)")


if __name__ == "__main__":
    generate_all()
