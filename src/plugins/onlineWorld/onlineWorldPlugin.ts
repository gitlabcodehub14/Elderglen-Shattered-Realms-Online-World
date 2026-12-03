import { detectPlatform } from '../../engine/cryptoSave';
import type {
  AvatarConfig,
  ChatMessage,
  MultiplayerPeer,
  NpcDef,
  PlayerState,
} from '../../types/game';

export interface OnlineWorldCallbacks {
  onConnectionChange: (connected: boolean) => void;
  onPeersUpdated: (peers: MultiplayerPeer[]) => void;
  onBossStateUpdated: (bossId: string, hp: number, maxHp: number) => void;
  onChatMessage: (message: ChatMessage) => void;
  onPingUpdate: (pingMs: number) => void;
}

/**
 * Elderglen: Shattered Realms —— Online World Plugin
 * Encapsulates real-time multiplayer synchronization, network boss raids,
 * realm room management, and server-side narrative AI forwarding.
 */
export class OnlineWorldPlugin {
  private ws: WebSocket | null = null;
  private roomId: string;
  private playerState: PlayerState;
  private callbacks: OnlineWorldCallbacks;
  private peers: Map<string, MultiplayerPeer> = new Map();
  private reconnectTimer = 0;
  private pingTimer = 0;
  private closedByDispose = false;

  constructor(roomId: string, playerState: PlayerState, callbacks: OnlineWorldCallbacks) {
    this.roomId = roomId;
    this.playerState = playerState;
    this.callbacks = callbacks;
  }

  public connect(): void {
    if (this.closedByDispose) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      this.callbacks.onConnectionChange(false);
      return;
    }

    const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const wsUrl = `${proto}://${window.location.host}/ws`;

    try {
      const ws = new WebSocket(wsUrl);
      this.ws = ws;

      ws.onopen = () => {
        this.callbacks.onConnectionChange(true);
        this.sendJoin();
        this.startPingLoop();
      };

      ws.onmessage = (event) => {
        this.handleMessage(event.data);
      };

      ws.onclose = () => {
        this.callbacks.onConnectionChange(false);
        this.stopPingLoop();
        if (!this.closedByDispose) {
          this.reconnectTimer = window.setTimeout(() => this.connect(), 4000);
        }
      };

      ws.onerror = () => {
        this.callbacks.onConnectionChange(false);
      };
    } catch {
      this.callbacks.onConnectionChange(false);
    }
  }

  public updatePlayerState(player: PlayerState): void {
    this.playerState = player;
  }

  public setRoom(newRoomId: string): void {
    if (this.roomId === newRoomId) return;
    this.roomId = newRoomId;
    this.peers.clear();
    this.callbacks.onPeersUpdated([]);
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.sendJoin();
    }
  }

  public getRoomId(): string {
    return this.roomId;
  }

  public sendPosition(
    x: number,
    y: number,
    z: number,
    ry: number,
    anim: string,
    zone: string
  ): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(
        JSON.stringify({
          type: 'player:move',
          x,
          y,
          z,
          ry,
          anim,
          zone,
        })
      );
    }
  }

  public sendAvatarUpdate(avatar: AvatarConfig, name: string, level: number): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(
        JSON.stringify({
          type: 'player:update',
          name,
          level,
          avatar,
        })
      );
    }
  }

  public sendChat(text: string): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'player:chat', text }));
    }
  }

  public sendBossDamage(bossId: string, damage: number): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'boss:damage', bossId, damage }));
    }
  }

  public async requestServerAiDialogue(
    npc: NpcDef,
    player: PlayerState,
    userMessage?: string
  ): Promise<string | null> {
    try {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 4000);

      const res = await fetch('/api/ai/dialogue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          npc: {
            name: npc.name,
            role: npc.role,
            faction: npc.faction,
            zoneId: npc.zoneId,
            personality: npc.personality,
          },
          player: {
            name: player.avatar.name,
            level: player.level,
            bodyType: player.avatar.bodyType,
            weaponStyle: player.avatar.weaponStyle,
          },
          userMessage: userMessage || '',
        }),
        signal: controller.signal,
      });

      window.clearTimeout(timeout);
      if (res.ok) {
        const data = (await res.json()) as { ok: boolean; reply?: string };
        if (data.ok && data.reply && data.reply.trim().length > 4) {
          return data.reply.trim();
        }
      }
    } catch {
      // Graceful fallback handled by localStoryWeaver
    }
    return null;
  }

  private sendJoin(): void {
    if (this.ws?.readyState !== WebSocket.OPEN) return;
    const p = this.playerState;
    this.ws.send(
      JSON.stringify({
        type: 'player:join',
        roomId: this.roomId,
        id: p.id,
        name: p.avatar.name,
        level: p.level,
        platform: detectPlatform(),
        zone: p.currentZone,
        x: p.position.x,
        y: p.position.y,
        z: p.position.z,
        ry: p.position.ry,
        anim: 'idle',
        avatar: p.avatar,
      })
    );
  }

  private handleMessage(raw: unknown): void {
    if (typeof raw !== 'string') return;
    try {
      const msg = JSON.parse(raw) as Record<string, unknown>;
      const type = String(msg.type || '');

      if (type === 'room:init') {
        const initPeers = (msg.peers as MultiplayerPeer[]) || [];
        this.peers.clear();
        for (const peer of initPeers) {
          this.peers.set(peer.id, peer);
        }
        this.callbacks.onPeersUpdated(Array.from(this.peers.values()));

        const bosses = (msg.bosses as Array<{ id: string; hp: number; maxHp: number }>) || [];
        bosses.forEach((b) => this.callbacks.onBossStateUpdated(b.id, b.hp, b.maxHp));
      } else if (type === 'player:joined') {
        const p = msg.peer as MultiplayerPeer;
        if (p && p.id !== this.playerState.id) {
          this.peers.set(p.id, p);
          this.callbacks.onPeersUpdated(Array.from(this.peers.values()));
        }
      } else if (type === 'player:moved') {
        const id = String(msg.id);
        const existing = this.peers.get(id);
        if (existing) {
          existing.x = Number(msg.x);
          existing.y = Number(msg.y);
          existing.z = Number(msg.z);
          existing.ry = Number(msg.ry);
          existing.anim = String(msg.anim || 'idle');
          existing.zone = String(msg.zone || existing.zone);
          this.callbacks.onPeersUpdated(Array.from(this.peers.values()));
        }
      } else if (type === 'player:updated') {
        const updated = msg.peer as MultiplayerPeer;
        if (updated && this.peers.has(updated.id)) {
          this.peers.set(updated.id, updated);
          this.callbacks.onPeersUpdated(Array.from(this.peers.values()));
        }
      } else if (type === 'player:left') {
        const id = String(msg.id);
        if (this.peers.delete(id)) {
          this.callbacks.onPeersUpdated(Array.from(this.peers.values()));
        }
      } else if (type === 'player:chat') {
        this.callbacks.onChatMessage({
          id: `${Date.now()}-${Math.random()}`,
          name: String(msg.name || 'Explorer'),
          text: String(msg.text || ''),
          timestamp: Number(msg.timestamp || Date.now()),
        });
      } else if (type === 'boss:state') {
        this.callbacks.onBossStateUpdated(
          String(msg.bossId),
          Number(msg.hp),
          Number(msg.maxHp)
        );
      } else if (type === 'pong') {
        const sent = Number(msg.clientSent || 0);
        if (sent > 0) {
          this.callbacks.onPingUpdate(Math.max(1, Math.round(Date.now() - sent)));
        }
      }
    } catch {
      // Ignore malformed frames
    }
  }

  private startPingLoop(): void {
    this.stopPingLoop();
    this.pingTimer = window.setInterval(() => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: 'ping', ts: Date.now() }));
      }
    }, 6000);
  }

  private stopPingLoop(): void {
    if (this.pingTimer) {
      window.clearInterval(this.pingTimer);
      this.pingTimer = 0;
    }
  }

  public dispose(): void {
    this.closedByDispose = true;
    window.clearTimeout(this.reconnectTimer);
    this.stopPingLoop();
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.peers.clear();
  }
}
