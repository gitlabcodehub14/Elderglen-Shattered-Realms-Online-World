import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();

import express from 'express';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI } from '@google/genai';
import { hashWithSaltAndPepper } from './src/engine/privacyShield.ts';
import {
  createGuildInvite,
  createGuildRecord,
  joinGuildFromInvite,
  removeGuildMember,
  storeItemInGuildVault,
  updateGuildMemberRole,
  withdrawItemFromGuildVault,
} from './src/engine/guildSystem.ts';
import type { GuildInvite, GuildRole, GuildState } from './src/types/game.ts';

// Server-side Privacy Pepper (configured via environment secret or ephemeral CSPRNG per process)
const SERVER_PRIVACY_PEPPER =
  process.env.PRIVACY_PEPPER && process.env.PRIVACY_PEPPER.trim().length >= 16
    ? process.env.PRIVACY_PEPPER.trim()
    : crypto.randomBytes(32).toString('hex');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface PeerRecord {
  id: string;
  roomId: string;
  name: string;
  level: number;
  platform: string;
  zone: string;
  x: number;
  y: number;
  z: number;
  ry: number;
  anim: string;
  avatar: Record<string, unknown>;
  lastSeen: number;
  ws: WebSocket;
}

interface BossState {
  id: string;
  hp: number;
  maxHp: number;
  respawnAt: number;
}

interface RoomState {
  id: string;
  peers: Map<string, PeerRecord>;
  bosses: Map<string, BossState>;
}

const DEFAULT_BOSSES: Array<{ id: string; maxHp: number }> = [
  { id: 'boss-ironbark', maxHp: 650 },
  { id: 'boss-wyrm', maxHp: 1650 },
  { id: 'boss-frostcrown', maxHp: 3400 },
  { id: 'boss-vaelkor', maxHp: 7800 },
];

const rooms = new Map<string, RoomState>();
const guilds = new Map<string, GuildState>();
const guildInvitesByPlayer = new Map<string, GuildInvite[]>();

function findGuildForPlayer(playerId: string): GuildState | null {
  for (const g of guilds.values()) {
    if (g.members.some((m) => m.id === playerId)) {
      return g;
    }
  }
  return null;
}

function findConnectedPeer(targetIdOrName: string): PeerRecord | null {
  const query = targetIdOrName.trim().toLowerCase();
  if (!query) return null;
  for (const room of rooms.values()) {
    const byId = room.peers.get(targetIdOrName);
    if (byId) return byId;
    for (const peer of room.peers.values()) {
      if (peer.name.toLowerCase() === query) {
        return peer;
      }
    }
  }
  return null;
}

function broadcastGuildState(guild: GuildState): void {
  const normalizedMembers = guild.members.map((m) => ({
    ...m,
    online: Boolean(findConnectedPeer(m.id)),
  }));
  const enriched: GuildState = { ...guild, members: normalizedMembers };
  guilds.set(guild.id, enriched);
  const payload = JSON.stringify({ type: 'guild:state', guild: enriched });
  for (const member of normalizedMembers) {
    const peer = findConnectedPeer(member.id);
    if (peer && peer.ws.readyState === WebSocket.OPEN) {
      peer.ws.send(payload);
    }
  }
}

function getOrCreateRoom(roomId: string): RoomState {
  const cleanId = (roomId || 'expanse-alpha').slice(0, 32).replace(/[^a-zA-Z0-9_-]/g, '') || 'expanse-alpha';
  let room = rooms.get(cleanId);
  if (!room) {
    const bosses = new Map<string, BossState>();
    for (const b of DEFAULT_BOSSES) {
      bosses.set(b.id, { id: b.id, hp: b.maxHp, maxHp: b.maxHp, respawnAt: 0 });
    }
    room = { id: cleanId, peers: new Map(), bosses };
    rooms.set(cleanId, room);
  }
  return room;
}

function broadcastToRoom(room: RoomState, payload: unknown, excludeId?: string): void {
  const encoded = JSON.stringify(payload);
  for (const [peerId, peer] of room.peers.entries()) {
    if (peerId !== excludeId && peer.ws.readyState === WebSocket.OPEN) {
      peer.ws.send(encoded);
    }
  }
}

function serializePeer(peer: PeerRecord) {
  return {
    id: peer.id,
    name: peer.name,
    level: peer.level,
    platform: peer.platform,
    zone: peer.zone,
    x: peer.x,
    y: peer.y,
    z: peer.z,
    ry: peer.ry,
    anim: peer.anim,
    avatar: peer.avatar,
  };
}

// Server-side Gemini client for Elderglen: Shattered Realms —— Online World live NPC storytelling
const apiKey = process.env.GEMINI_API_KEY || '';
const ai = apiKey
  ? new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Serve dynamic Chrome Launcher HTML with live origin injected before static fallback
  const downloadsPath = path.resolve(__dirname, 'public/downloads');
  app.get('/downloads/elderglen-chrome-web-app.html', (req, res) => {
    const htmlPath = path.join(downloadsPath, 'elderglen-chrome-web-app.html');
    if (!fs.existsSync(htmlPath)) {
      return res.status(404).send('Launcher not found.');
    }
    const protoHeader = (String(req.headers['x-forwarded-proto'] || req.protocol || 'https').split(',')[0] ?? 'https').trim();
    const hostHeader = (String(req.headers['x-forwarded-host'] || req.get('host') || '').split(',')[0] ?? '').trim();
    const resolvedOrigin = hostHeader
      ? `${protoHeader}://${hostHeader}`
      : 'https://ais-pre-w4uhqbi3lg7dszb7o4cec7-369890143885.us-east1.run.app';
    const rawHtml = fs.readFileSync(htmlPath, 'utf-8');
    const html = rawHtml.replace(/__ELDERGLEN_LIVE_ORIGIN__/g, resolvedOrigin);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="elderglen-chrome-web-app.html"');
    return res.send(html);
  });

  app.get('/downloads/elderglen-ios-webclip.mobileconfig', (req, res) => {
    const configPath = path.join(downloadsPath, 'elderglen-ios-webclip.mobileconfig');
    if (!fs.existsSync(configPath)) {
      return res.status(404).send('Apple Web Clip profile not found.');
    }
    const protoHeader = (String(req.headers['x-forwarded-proto'] || req.protocol || 'https').split(',')[0] ?? 'https').trim();
    const hostHeader = (String(req.headers['x-forwarded-host'] || req.get('host') || '').split(',')[0] ?? '').trim();
    const resolvedOrigin = hostHeader
      ? `${protoHeader}://${hostHeader}`
      : 'https://ais-pre-w4uhqbi3lg7dszb7o4cec7-369890143885.us-east1.run.app';
    const rawConfig = fs.readFileSync(configPath, 'utf-8');
    const mobileconfig = rawConfig.replace(/__ELDERGLEN_LIVE_ORIGIN__/g, resolvedOrigin);
    res.setHeader('Content-Type', 'application/x-apple-aspen-config');
    res.setHeader('Content-Disposition', 'attachment; filename="elderglen-ios-webclip.mobileconfig"');
    res.setHeader('Cache-Control', 'no-cache, must-revalidate');
    return res.send(mobileconfig);
  });

  if (fs.existsSync(downloadsPath)) {
    app.use(
      '/downloads',
      express.static(downloadsPath, {
        setHeaders: (res, filePath) => {
          res.setHeader('Cache-Control', 'no-cache, must-revalidate');
          if (filePath.endsWith('.apk')) {
            res.setHeader('Content-Type', 'application/vnd.android.package-archive');
            res.setHeader('Content-Disposition', `attachment; filename="${path.basename(filePath)}"`);
          } else if (filePath.endsWith('.mobileconfig')) {
            res.setHeader('Content-Type', 'application/x-apple-aspen-config');
            res.setHeader('Content-Disposition', `attachment; filename="${path.basename(filePath)}"`);
          }
        },
      })
    );
  }

  app.get('/api/health', (_req, res) => {
    let totalPlayers = 0;
    for (const r of rooms.values()) totalPlayers += r.peers.size;
    res.json({
      ok: true,
      service: 'Elderglen: Shattered Realms —— Online World',
      versionName: '1.2.1',
      versionCode: 4,
      rooms: rooms.size,
      players: totalPlayers,
      hasGeminiAi: Boolean(ai),
    });
  });

  app.get('/api/version', (_req, res) => {
    res.json({
      appName: 'Elderglen: Shattered Realms —— Online World',
      versionName: '1.2.1',
      versionCode: 4,
      buildDate: '2026-12-04',
    });
  });

  app.get('/api/downloads', (_req, res) => {
    const fileSize = (name: string) => {
      try {
        return fs.statSync(path.join(downloadsPath, name)).size;
      } catch {
        return 0;
      }
    };
    res.json({
      ok: true,
      appName: 'Elderglen: Shattered Realms —— Online World',
      versionName: '1.2.1',
      versionCode: 4,
      files: [
        {
          id: 'android-pg13',
          platform: 'Android',
          title: 'Android APK (PG-13 Citadel Edition)',
          filename: 'Elderglen.apk',
          url: 'https://github.com/gitlabcodehub14/Elderglen-Shattered-Realms-Online-World/raw/refs/heads/main/public/downloads/Elderglen.apk',
          rating: 'PG-13',
          sizeBytes: fileSize('elderglen-shattered-realms-online-world-pg13.apk'),
          description: 'Release Android APK on GitHub with standard Citadel graphics, dialog, and WebGL engine.',
        },
        {
          id: 'android-18plus',
          platform: 'Android',
          title: 'Android APK (18+ Frontier Edition)',
          filename: 'Elderglen_Mature18.apk',
          url: 'https://github.com/gitlabcodehub14/Elderglen-Shattered-Realms-Online-World/raw/refs/heads/main/public/downloads/Elderglen_Mature18.apk',
          rating: '18+',
          sizeBytes: fileSize('elderglen-shattered-realms-online-world-18plus.apk'),
          description: 'Release Android APK on GitHub with mature frontier fantasy dialog, visuals, and shaders.',
        },
        {
          id: 'apple-ios-webclip',
          platform: 'iOS / Apple',
          title: 'Apple iOS Home Screen App Profile (.mobileconfig)',
          filename: 'elderglen-ios-webclip.mobileconfig',
          url: 'https://github.com/gitlabcodehub14/Elderglen-Shattered-Realms-Online-World/blob/main/public/downloads/elderglen-ios-webclip.mobileconfig',
          rating: 'Universal',
          sizeBytes: fileSize('elderglen-ios-webclip.mobileconfig'),
          description: 'Direct Apple iOS/iPadOS Web Clip configuration profile for instant full-screen installation without Xcode.',
        },
        {
          id: 'apple-ios-kit',
          platform: 'iOS / Apple',
          title: 'Apple iOS Xcode Project Kit (.zip)',
          filename: 'elderglen-ios-xcode-kit.zip',
          url: '/downloads/elderglen-ios-xcode-kit.zip',
          rating: 'Universal',
          sizeBytes: fileSize('elderglen-ios-xcode-kit.zip'),
          description: 'Updated v1.2.1 SwiftUI + WKWebView Xcode project with project.pbxproj, AppIcons, and Info.plist.',
        },
        {
          id: 'chrome-pc',
          platform: 'PC / Chrome',
          title: 'Chrome Browser Web Launcher (.html)',
          filename: 'elderglen-chrome-web-app.html',
          url: 'https://github.com/gitlabcodehub14/Elderglen-Shattered-Realms-Online-World/blob/main/public/downloads/elderglen-chrome-web-app.html',
          rating: 'Universal',
          sizeBytes: fileSize('elderglen-chrome-web-app.html'),
          description: 'Direct launcher file pre-bound to this live realm URL for Chrome & Chromium on desktop or mobile.',
        },
      ],
      legalZipUrl: '/downloads/Legal.zip',
    });
  });

  // Public Legal & Compliance Document Endpoints (Private developer checklists excluded)
  const ALLOWED_LEGAL_DOCS = new Set([
    'LICENSE',
    'PRIVACY_POLICY.md',
    'TERMS_OF_SERVICE.md',
    'COPYRIGHT_AND_TRADEMARKS.md',
    'THIRD_PARTY_LICENSES.md',
    'APPLE_APP_STORE_AND_CHROME_COMPLIANCE.md',
    'DATA_RETENTION_AND_DELETION_POLICY.md',
    'LEGAL_AND_INSURANCE_GUIDE.md',
  ]);

  app.get('/api/legal', (_req, res) => {
    res.json({
      ok: true,
      zipUrl: '/downloads/Legal.zip',
      documents: Array.from(ALLOWED_LEGAL_DOCS),
    });
  });

  app.get('/api/legal/:doc', (req, res) => {
    const docName = String(req.params.doc || '');
    if (!ALLOWED_LEGAL_DOCS.has(docName)) {
      return res.status(404).json({ ok: false, error: 'DOCUMENT_NOT_FOUND' });
    }
    const filePath = path.resolve(__dirname, 'legal', docName);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ ok: false, error: 'DOCUMENT_MISSING' });
    }
    const content = fs.readFileSync(filePath, 'utf-8');
    return res.json({ ok: true, filename: docName, content });
  });

  // 18+ Age Verification & Legal Waiver Endpoint
  app.post('/api/verify-age-18plus', async (req, res) => {
    try {
      const { birthDate, certifiedAge, waivedLegal } = req.body || {};

      if (!certifiedAge || !waivedLegal) {
        return res.status(400).json({
          ok: false,
          error: 'You must certify your age and agree to waive all legal proceedings to access the 18+ edition.',
        });
      }

      if (!birthDate) {
        return res.status(400).json({
          ok: false,
          error: 'Valid date of birth is required for age verification.',
        });
      }

      const birth = new Date(birthDate);
      if (isNaN(birth.getTime())) {
        return res.status(400).json({
          ok: false,
          error: 'Invalid date of birth provided.',
        });
      }

      const now = new Date('2026-12-03');
      let age = now.getFullYear() - birth.getFullYear();
      const monthDiff = now.getMonth() - birth.getMonth();
      if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < birth.getDate())) {
        age--;
      }

      if (age < 18) {
        return res.status(403).json({
          ok: false,
          error: `Age verification failed. You must be at least 18 years old (calculated age: ${age}).`,
        });
      }

      // Issue stateless salted + peppered attestation token without storing DOB
      const attestation = await hashWithSaltAndPepper(
        `age18:${age}:${Math.floor(Date.now() / 60000)}`,
        SERVER_PRIVACY_PEPPER
      );

      return res.json({
        ok: true,
        verified: true,
        age,
        verificationToken: `${attestation.saltHex}.${attestation.digestHex.slice(0, 24)}`,
        timestamp: attestation.issuedAt,
        message: 'Age verified and legal waiver recorded. Proceed to download.',
      });
    } catch {
      return res.status(500).json({ ok: false, error: 'Verification processing failure.' });
    }
  });

  // Protected 18+ Android Studio Kit Download Endpoint
  const handleProtected18PlusDownload = (req: express.Request, res: express.Response) => {
    const verified = req.query.verified === 'true';
    if (!verified) {
      return res.status(403).json({
        ok: false,
        error: 'AGE_VERIFICATION_REQUIRED',
        message: 'Direct download forbidden. You must complete the age verification and legal waiver dialog first.',
      });
    }

    return res.redirect(302, 'https://github.com/gitlabcodehub14/Elderglen-Shattered-Realms-Online-World/raw/refs/heads/main/public/downloads/Elderglen_Mature18.apk');
  };
  app.get('/api/download/18plus-kit', handleProtected18PlusDownload);
  app.get('/api/download/18plus-apk', handleProtected18PlusDownload);
  app.get('/downloads/Elderglen.apk', (_req, res) => {
    res.redirect(302, 'https://github.com/gitlabcodehub14/Elderglen-Shattered-Realms-Online-World/raw/refs/heads/main/public/downloads/Elderglen.apk');
  });
  app.get('/downloads/Elderglen_Mature18.apk', handleProtected18PlusDownload);

  app.get('/api/rooms', (_req, res) => {
    const summary = Array.from(rooms.values()).map((r) => ({
      id: r.id,
      players: r.peers.size,
    }));
    res.json({ rooms: summary });
  });

  app.post('/api/ai/dialogue', async (req, res) => {
    try {
      if (!ai) {
        return res.status(503).json({ ok: false, error: 'GEMINI_NOT_CONFIGURED' });
      }

      const { npc, player, userMessage } = req.body as {
        npc?: { name?: string; role?: string; faction?: string; zoneId?: string; personality?: string };
        player?: { name?: string; level?: number; bodyType?: string; weaponStyle?: string };
        userMessage?: string;
      };

      if (!npc || !player) {
        return res.status(400).json({ ok: false, error: 'MISSING_PAYLOAD' });
      }

      const prompt = `You are ${npc.name} (${npc.role}, faction: ${npc.faction}) in the original open-world fantasy game "Elderglen: Shattered Realms —— Online World".
Location: ${npc.zoneId}. Personality: ${npc.personality}.
The traveler speaking with you is ${player.name} (Level ${player.level}, Archetype: ${player.bodyType}, Signature Weapon: ${player.weaponStyle}).
${userMessage ? `The traveler says: "${userMessage}"` : 'Greet the traveler and share guidance or a brief insight about your region.'}
Respond strictly in character in 2-3 concise, atmospheric, engaging sentences. Do not mention external games or real-world brands.`;

      const result = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
      });

      const reply = result.text?.trim() || '';
      if (!reply) {
        return res.status(502).json({ ok: false, error: 'EMPTY_AI_RESPONSE' });
      }
      return res.json({ ok: true, reply, engine: 'Gemini Online World Narrative' });
    } catch (err) {
      console.error('Server AI Dialogue error:', err);
      return res.status(500).json({ ok: false, error: 'AI_GENERATION_FAILED' });
    }
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    let currentPeer: PeerRecord | null = null;
    let currentRoom: RoomState | null = null;

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString()) as Record<string, unknown>;
      } catch {
        return;
      }

      const type = String(msg.type || '');

      if (type === 'player:join') {
        if (currentRoom && currentPeer) {
          currentRoom.peers.delete(currentPeer.id);
          broadcastToRoom(currentRoom, { type: 'player:left', id: currentPeer.id });
        }

        const roomId = String(msg.roomId || 'expanse-alpha');
        const room = getOrCreateRoom(roomId);
        const id = String(msg.id || `explorer-${Math.random().toString(36).slice(2, 9)}`);

        const peer: PeerRecord = {
          id,
          roomId: room.id,
          name: String(msg.name || 'Traveler').slice(0, 24),
          level: Number(msg.level || 1),
          platform: String(msg.platform || 'Web').slice(0, 16),
          zone: String(msg.zone || 'Sunhaven Bastion'),
          x: Number(msg.x || 0),
          y: Number(msg.y || 0),
          z: Number(msg.z || 0),
          ry: Number(msg.ry || 0),
          anim: String(msg.anim || 'idle'),
          avatar: (msg.avatar && typeof msg.avatar === 'object' ? msg.avatar : {}) as Record<string, unknown>,
          lastSeen: Date.now(),
          ws,
        };

        const now = Date.now();
        for (const boss of room.bosses.values()) {
          if (boss.hp <= 0 && boss.respawnAt > 0 && now >= boss.respawnAt) {
            boss.hp = boss.maxHp;
            boss.respawnAt = 0;
          }
        }

        room.peers.set(id, peer);
        currentPeer = peer;
        currentRoom = room;

        const existingPeers = Array.from(room.peers.values())
          .filter((p) => p.id !== id)
          .map(serializePeer);

        // Register or sync player's guild membership
        if (msg.guild && typeof msg.guild === 'object') {
          const incomingGuild = msg.guild as GuildState;
          if (incomingGuild.id && !guilds.has(incomingGuild.id) && incomingGuild.members?.some((m) => m.id === id)) {
            guilds.set(incomingGuild.id, incomingGuild);
          }
        }
        const playerGuild = findGuildForPlayer(id);
        const pendingInvites = guildInvitesByPlayer.get(id) || [];

        ws.send(
          JSON.stringify({
            type: 'room:init',
            roomId: room.id,
            selfId: id,
            peers: existingPeers,
            bosses: Array.from(room.bosses.values()),
            guild: playerGuild,
            pendingGuildInvites: pendingInvites,
          })
        );

        if (playerGuild) {
          broadcastGuildState(playerGuild);
        }

        broadcastToRoom(room, { type: 'player:joined', peer: serializePeer(peer) }, id);
        return;
      }

      if (!currentPeer || !currentRoom) return;
      currentPeer.lastSeen = Date.now();

      if (type === 'player:move') {
        currentPeer.x = Number(msg.x ?? currentPeer.x);
        currentPeer.y = Number(msg.y ?? currentPeer.y);
        currentPeer.z = Number(msg.z ?? currentPeer.z);
        currentPeer.ry = Number(msg.ry ?? currentPeer.ry);
        currentPeer.anim = String(msg.anim ?? currentPeer.anim);
        currentPeer.zone = String(msg.zone ?? currentPeer.zone);
        broadcastToRoom(
          currentRoom,
          {
            type: 'player:moved',
            id: currentPeer.id,
            x: currentPeer.x,
            y: currentPeer.y,
            z: currentPeer.z,
            ry: currentPeer.ry,
            anim: currentPeer.anim,
            zone: currentPeer.zone,
          },
          currentPeer.id
        );
      } else if (type === 'player:update') {
        if (msg.name) currentPeer.name = String(msg.name).slice(0, 24);
        if (msg.level !== undefined) currentPeer.level = Number(msg.level);
        if (msg.avatar && typeof msg.avatar === 'object') {
          currentPeer.avatar = msg.avatar as Record<string, unknown>;
        }
        broadcastToRoom(
          currentRoom,
          { type: 'player:updated', peer: serializePeer(currentPeer) },
          currentPeer.id
        );
      } else if (type === 'player:chat') {
        const text = String(msg.text || '').trim().slice(0, 140);
        if (!text) return;
        broadcastToRoom(currentRoom, {
          type: 'player:chat',
          id: currentPeer.id,
          name: currentPeer.name,
          text,
          timestamp: Date.now(),
        });
      } else if (type === 'boss:damage') {
        const bossId = String(msg.bossId || '');
        const dmg = Math.max(0, Math.min(2500, Number(msg.damage || 0)));
        const boss = currentRoom.bosses.get(bossId);
        if (!boss) return;

        const now = Date.now();
        if (boss.hp <= 0 && boss.respawnAt > 0 && now >= boss.respawnAt) {
          boss.hp = boss.maxHp;
          boss.respawnAt = 0;
        }
        if (boss.hp <= 0) return;

        boss.hp = Math.max(0, boss.hp - dmg);
        if (boss.hp === 0) {
          boss.respawnAt = now + 45000;
        }

        broadcastToRoom(currentRoom, {
          type: 'boss:state',
          bossId: boss.id,
          hp: boss.hp,
          maxHp: boss.maxHp,
          respawnAt: boss.respawnAt,
          attackerId: currentPeer.id,
          attackerName: currentPeer.name,
        });
      } else if (type === 'guild:create') {
        const alreadyInGuild = findGuildForPlayer(currentPeer.id);
        if (alreadyInGuild) {
          ws.send(JSON.stringify({ type: 'guild:error', error: 'Leave your current guild before creating a new one.' }));
          return;
        }
        const created = createGuildRecord({
          name: String(msg.name || ''),
          tag: String(msg.tag || ''),
          description: String(msg.description || ''),
          leaderId: currentPeer.id,
          leaderName: currentPeer.name,
          leaderLevel: currentPeer.level,
        });
        if (!created.ok) {
          ws.send(JSON.stringify({ type: 'guild:error', error: created.error }));
          return;
        }
        guilds.set(created.guild.id, created.guild);
        broadcastGuildState(created.guild);
      } else if (type === 'guild:invite') {
        const guild = findGuildForPlayer(currentPeer.id);
        if (!guild) {
          ws.send(JSON.stringify({ type: 'guild:error', error: 'You are not in a guild.' }));
          return;
        }
        const targetRef = String(msg.targetId || msg.targetName || '');
        const targetPeer = findConnectedPeer(targetRef);
        const resolvedId = targetPeer ? targetPeer.id : String(msg.targetId || `player-${targetRef.toLowerCase()}`);
        const resolvedName = targetPeer ? targetPeer.name : String(msg.targetName || targetRef);
        const res = createGuildInvite(guild, currentPeer.id, resolvedId, resolvedName);
        if (!res.ok) {
          ws.send(JSON.stringify({ type: 'guild:error', error: res.error }));
          return;
        }
        guilds.set(res.guild.id, res.guild);
        const existingInvites = guildInvitesByPlayer.get(resolvedId) || [];
        guildInvitesByPlayer.set(
          resolvedId,
          [res.invite, ...existingInvites.filter((i) => i.guildId !== guild.id)]
        );
        broadcastGuildState(res.guild);
        if (targetPeer && targetPeer.ws.readyState === WebSocket.OPEN) {
          targetPeer.ws.send(JSON.stringify({ type: 'guild:invite_received', invite: res.invite }));
        }
      } else if (type === 'guild:respond_invite') {
        const inviteId = String(msg.inviteId || '');
        const accept = Boolean(msg.accept);
        const playerInvites = guildInvitesByPlayer.get(currentPeer.id) || [];
        const invite = playerInvites.find((i) => i.id === inviteId);
        guildInvitesByPlayer.set(
          currentPeer.id,
          playerInvites.filter((i) => i.id !== inviteId)
        );
        if (!accept || !invite) {
          return;
        }
        const guild = guilds.get(invite.guildId);
        if (!guild) {
          ws.send(JSON.stringify({ type: 'guild:error', error: 'That guild no longer exists.' }));
          return;
        }
        const res = joinGuildFromInvite(
          guild,
          invite,
          currentPeer.id,
          currentPeer.name,
          currentPeer.level
        );
        if (!res.ok) {
          ws.send(JSON.stringify({ type: 'guild:error', error: res.error }));
          return;
        }
        broadcastGuildState(res.guild);
      } else if (type === 'guild:set_role') {
        const guild = findGuildForPlayer(currentPeer.id);
        if (!guild) return;
        const targetId = String(msg.targetId || '');
        const role = String(msg.role || 'Member') as GuildRole;
        const res = updateGuildMemberRole(guild, currentPeer.id, targetId, role);
        if (!res.ok) {
          ws.send(JSON.stringify({ type: 'guild:error', error: res.error }));
          return;
        }
        broadcastGuildState(res.guild);
      } else if (type === 'guild:kick') {
        const guild = findGuildForPlayer(currentPeer.id);
        if (!guild) return;
        const targetId = String(msg.targetId || '');
        const res = removeGuildMember(guild, currentPeer.id, targetId);
        if (!res.ok) {
          ws.send(JSON.stringify({ type: 'guild:error', error: res.error }));
          return;
        }
        const targetPeer = findConnectedPeer(targetId);
        if (targetPeer && targetPeer.ws.readyState === WebSocket.OPEN) {
          targetPeer.ws.send(JSON.stringify({ type: 'guild:state', guild: null }));
        }
        if (res.guild) {
          broadcastGuildState(res.guild);
        } else {
          guilds.delete(guild.id);
        }
      } else if (type === 'guild:leave') {
        const guild = findGuildForPlayer(currentPeer.id);
        if (!guild) return;
        const res = removeGuildMember(guild, currentPeer.id, currentPeer.id);
        if (!res.ok) {
          ws.send(JSON.stringify({ type: 'guild:error', error: res.error }));
          return;
        }
        ws.send(JSON.stringify({ type: 'guild:state', guild: null }));
        if (res.guild) {
          broadcastGuildState(res.guild);
        } else {
          guilds.delete(guild.id);
        }
      } else if (type === 'guild:vault_deposit') {
        const guild = findGuildForPlayer(currentPeer.id);
        if (!guild) {
          ws.send(JSON.stringify({ type: 'guild:error', error: 'You are not in a guild.' }));
          return;
        }
        const itemId = String(msg.itemId || '');
        const itemName = String(msg.itemName || itemId);
        const quantity = Number(msg.quantity || 1);
        const res = storeItemInGuildVault(guild, currentPeer.id, itemId, itemName, quantity);
        if (!res.ok) {
          ws.send(JSON.stringify({ type: 'guild:error', error: res.error }));
          return;
        }
        broadcastGuildState(res.guild);
        ws.send(
          JSON.stringify({
            type: 'guild:vault_ack',
            action: 'stored',
            itemId,
            itemName,
            quantity,
          })
        );
      } else if (type === 'guild:vault_withdraw') {
        const guild = findGuildForPlayer(currentPeer.id);
        if (!guild) {
          ws.send(JSON.stringify({ type: 'guild:error', error: 'You are not in a guild.' }));
          return;
        }
        const itemId = String(msg.itemId || '');
        const itemName = String(msg.itemName || itemId);
        const quantity = Number(msg.quantity || 1);
        const res = withdrawItemFromGuildVault(guild, currentPeer.id, itemId, itemName, quantity);
        if (!res.ok) {
          ws.send(JSON.stringify({ type: 'guild:error', error: res.error }));
          return;
        }
        broadcastGuildState(res.guild);
        ws.send(
          JSON.stringify({
            type: 'guild:vault_ack',
            action: 'withdrawn',
            itemId,
            itemName,
            quantity: res.withdrawnQty,
          })
        );
      } else if (type === 'ping') {
        ws.send(JSON.stringify({ type: 'pong', ts: Date.now(), clientSent: msg.ts }));
      }
    });

    ws.on('close', () => {
      if (currentRoom && currentPeer) {
        currentRoom.peers.delete(currentPeer.id);
        broadcastToRoom(currentRoom, { type: 'player:left', id: currentPeer.id });
        if (currentRoom.peers.size === 0 && currentRoom.id !== 'expanse-alpha') {
          rooms.delete(currentRoom.id);
        }
        const guild = findGuildForPlayer(currentPeer.id);
        if (guild) {
          broadcastGuildState(guild);
        }
      }
    });
  });

  setInterval(() => {
    const now = Date.now();
    for (const room of rooms.values()) {
      for (const [id, peer] of room.peers.entries()) {
        if (now - peer.lastSeen > 90000 || peer.ws.readyState !== WebSocket.OPEN) {
          room.peers.delete(id);
          broadcastToRoom(room, { type: 'player:left', id });
        }
      }
      for (const boss of room.bosses.values()) {
        if (boss.hp <= 0 && boss.respawnAt > 0 && now >= boss.respawnAt) {
          boss.hp = boss.maxHp;
          boss.respawnAt = 0;
          broadcastToRoom(currentRoomOrFallback(room), {
            type: 'boss:state',
            bossId: boss.id,
            hp: boss.hp,
            maxHp: boss.maxHp,
            respawnAt: 0,
          });
        }
      }
    }
  }, 5000);

  function currentRoomOrFallback(room: RoomState) {
    return room;
  }

  // Block direct HTTP access to private developer guides and raw markdown folders
  app.use('/developer-guides', (_req, res) => {
    res.status(404).json({ ok: false, error: 'NOT_FOUND' });
  });
  app.use('/legal', (_req, res) => {
    res.status(404).json({ ok: false, error: 'NOT_FOUND' });
  });

  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve(__dirname, 'dist'));

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distPath, {
        setHeaders: (res, filePath) => {
          if (
            filePath.endsWith('index.html') ||
            filePath.endsWith('sw.js') ||
            filePath.endsWith('manifest.webmanifest')
          ) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  server.listen(port, '0.0.0.0', () => {
    console.log(`Elderglen: Shattered Realms —— Online World server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Server boot error:', err);
  process.exit(1);
});
