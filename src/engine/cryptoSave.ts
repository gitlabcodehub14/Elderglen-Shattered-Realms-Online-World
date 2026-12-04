import type { PlatformKind, PlayerState } from '../types/game';
import { createStarterCompanion } from './companionSystem';

const STORAGE_KEY = 'elderglen_save_v1';

function normalizePlayerState(state: PlayerState): PlayerState {
  const hasCompanions = Array.isArray(state.companions) && state.companions.length > 0;
  const starterKin = createStarterCompanion();
  const companions = hasCompanions ? state.companions : [starterKin];
  const activeCompanionUid =
    state.activeCompanionUid !== undefined
      ? state.activeCompanionUid
      : companions[0]?.uid || null;

  const hasPrisms = state.inventory?.some((i) => i.itemId === 'item-binding-prism');
  const inventory = hasPrisms
    ? state.inventory
    : [...(state.inventory || []), { itemId: 'item-binding-prism', quantity: 5 }];

  return {
    ...state,
    companions,
    activeCompanionUid,
    guild: state.guild ?? null,
    pendingGuildInvites: Array.isArray(state.pendingGuildInvites) ? state.pendingGuildInvites : [],
    inventory,
    settings: {
      ...state.settings,
      onlineMode: state.settings?.onlineMode ?? true,
    },
  };
}

export function detectPlatform(): PlatformKind {
  if (typeof navigator === 'undefined') return 'Desktop';
  const ua = navigator.userAgent || '';
  if (/iPad|iPhone|iPod/i.test(ua)) return 'iOS';
  if (/Android/i.test(ua)) return 'Android';
  return 'Desktop';
}

export function saveLocalPlayerState(state: PlayerState): void {
  try {
    const payload = { ...state, lastSavedAt: Date.now() };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadLocalPlayerState(): PlayerState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PlayerState;
    if (!parsed || !parsed.avatar || !parsed.skills) return null;
    return normalizePlayerState(parsed);
  } catch {
    return null;
  }
}

function toBase64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function fromBase64(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function deriveAesKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    enc.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations: 100000,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function exportCharacterEnvelope(
  state: PlayerState,
  passphrase?: string
): Promise<{ filename: string; content: string }> {
  const cleanName = (state.avatar.name || 'explorer')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');

  if (passphrase && passphrase.trim().length > 0 && typeof crypto !== 'undefined' && crypto.subtle) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveAesKey(passphrase.trim(), salt);
    const data = new TextEncoder().encode(JSON.stringify(state));
    const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data);
    const envelope = {
      format: 'elderglen-save-v1',
      encrypted: true,
      salt: toBase64(salt),
      iv: toBase64(iv),
      payload: toBase64(new Uint8Array(encrypted)),
    };
    return {
      filename: `${cleanName}.elderglen.json`,
      content: JSON.stringify(envelope, null, 2),
    };
  }

  const envelope = {
    format: 'elderglen-save-v1',
    encrypted: false,
    state,
  };
  return {
    filename: `${cleanName}.elderglen`,
    content: JSON.stringify(envelope, null, 2),
  };
}

export async function importCharacterEnvelope(
  raw: string,
  passphrase?: string
): Promise<PlayerState> {
  const parsed = JSON.parse(raw) as Record<string, unknown>;

  if (parsed.encrypted === true) {
    if (!passphrase || passphrase.trim().length === 0) {
      throw new Error('ENCRYPTED_NEEDS_PASSPHRASE');
    }
    const salt = fromBase64(String(parsed.salt || ''));
    const iv = fromBase64(String(parsed.iv || ''));
    const cipherBytes = fromBase64(String(parsed.payload || ''));
    const key = await deriveAesKey(passphrase.trim(), salt);
    const plainBuf = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv as BufferSource },
      key,
      cipherBytes as BufferSource
    );
    const decoded = JSON.parse(new TextDecoder().decode(plainBuf)) as PlayerState;
    if (!decoded?.avatar || !decoded?.skills) throw new Error('Invalid save payload');
    return normalizePlayerState(decoded);
  }

  const candidate = (parsed.state || parsed) as PlayerState;
  if (!candidate?.avatar || !candidate?.skills) {
    throw new Error('Unrecognized Elderglen: Shattered Realms —— Online World save file');
  }
  return normalizePlayerState(candidate);
}
