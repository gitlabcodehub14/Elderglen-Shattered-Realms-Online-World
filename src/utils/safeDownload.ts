import type React from 'react';

function getMimeType(filename: string): string {
  if (filename.endsWith('.apk')) return 'application/vnd.android.package-archive';
  if (filename.endsWith('.mobileconfig')) return 'application/x-apple-aspen-config';
  if (filename.endsWith('.zip')) return 'application/zip';
  if (filename.endsWith('.html')) return 'text/html; charset=utf-8';
  return 'application/octet-stream';
}

function triggerNativeDownload(url: string, filename: string): void {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => {
    URL.revokeObjectURL(blobUrl);
  }, 600000);
}

function isTopLevelContext(): boolean {
  try {
    return window.self === window.top;
  } catch {
    return false;
  }
}

function base64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(base64);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function isAuthInterstitial(contentType: string, bytes: Uint8Array, filename: string): boolean {
  if (!filename.endsWith('.html') && contentType.toLowerCase().includes('text/html')) {
    return true;
  }
  // Check APK/ZIP magic header ('PK\x03\x04') when expecting an APK or ZIP
  if (filename.endsWith('.apk') || filename.endsWith('.zip')) {
    if (bytes.length < 4 || bytes[0] !== 0x50 || bytes[1] !== 0x4b) {
      return true;
    }
  }
  // Check mobileconfig plist XML header when expecting a mobileconfig
  if (filename.endsWith('.mobileconfig')) {
    const head = new TextDecoder().decode(bytes.slice(0, 128));
    if (!head.includes('<?xml') && !head.includes('<plist')) {
      return true;
    }
  }
  return false;
}

export type DownloadMethod = 'network-direct' | 'fallback-blob' | 'direct';

export async function downloadFileSafely(
  url: string,
  filename: string
): Promise<DownloadMethod> {
  if (url.startsWith('http://') || url.startsWith('https://')) {
    window.open(url, '_blank', 'noopener,noreferrer');
    return 'direct';
  }

  const mime = getMimeType(filename);

  try {
    const res = await fetch(url, {
      credentials: 'include',
      cache: 'no-store',
    });
    if (res.ok) {
      const contentType = res.headers.get('content-type') || '';
      const arrayBuf = await res.arrayBuffer();
      const bytes = new Uint8Array(arrayBuf);
      if (!isAuthInterstitial(contentType, bytes, filename)) {
        triggerNativeDownload(url, filename);
        return 'network-direct';
      }
    }
  } catch {
    // Fall through to bundled verified fallback if network/cookie blocked
  }

  const { PACKAGE_FALLBACKS } = await import('../generated/packageFallbacks');
  const record = PACKAGE_FALLBACKS[filename];
  if (record) {
    let bytes = base64ToUint8Array(record.base64);
    if (filename.endsWith('.mobileconfig') || filename.endsWith('.html')) {
      const origin =
        window.location.origin && window.location.origin.startsWith('http')
          ? window.location.origin
          : 'https://ais-pre-w4uhqbi3lg7dszb7o4cec7-369890143885.us-east1.run.app';
      const decoded = new TextDecoder().decode(bytes).replace(/__ELDERGLEN_LIVE_ORIGIN__/g, origin);
      const encoded = new TextEncoder().encode(decoded);
      const copyBuffer = new ArrayBuffer(encoded.byteLength);
      const copyView = new Uint8Array(copyBuffer);
      copyView.set(encoded);
      bytes = copyView;
    }
    triggerBlobDownload(new Blob([bytes], { type: record.mime || mime }), filename);
    return 'fallback-blob';
  }

  // Last-resort direct navigation if filename has no bundled fallback
  window.location.assign(url);
  return 'direct';
}

export function handleSafeDownloadClick(
  e: React.MouseEvent<HTMLAnchorElement>,
  url: string,
  filename: string,
  onCompleted?: (method: DownloadMethod) => void
): void {
  if (url.startsWith('http://') || url.startsWith('https://')) {
    onCompleted?.('direct');
    return;
  }
  if (isTopLevelContext()) {
    onCompleted?.('direct');
    return;
  }
  e.preventDefault();
  void downloadFileSafely(url, filename).then((method) => {
    onCompleted?.(method);
  });
}
