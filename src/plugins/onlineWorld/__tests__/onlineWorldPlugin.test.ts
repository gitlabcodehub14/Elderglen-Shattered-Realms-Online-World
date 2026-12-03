import { createStarterPlayerState } from '../../../data/worldData';
import type { MultiplayerPeer, PlayerState } from '../../../types/game';
import { OnlineWorldPlugin, type OnlineWorldCallbacks } from '../onlineWorldPlugin';

class MockWebSocket {
  static CONNECTING = 0;
  static OPEN = 1;
  static CLOSING = 2;
  static CLOSED = 3;

  static instances: MockWebSocket[] = [];

  public url: string;
  public readyState: number = MockWebSocket.CONNECTING;
  public sentMessages: string[] = [];

  public onopen: (() => void) | null = null;
  public onmessage: ((event: { data: unknown }) => void) | null = null;
  public onclose: (() => void) | null = null;
  public onerror: (() => void) | null = null;

  constructor(url: string) {
    this.url = url;
    MockWebSocket.instances.push(this);
  }

  public send(data: string): void {
    this.sentMessages.push(data);
  }

  public close(): void {
    this.readyState = MockWebSocket.CLOSED;
    if (this.onclose) this.onclose();
  }

  public triggerOpen(): void {
    this.readyState = MockWebSocket.OPEN;
    if (this.onopen) this.onopen();
  }

  public triggerMessage(payload: unknown): void {
    if (this.onmessage) {
      this.onmessage({
        data: typeof payload === 'string' ? payload : JSON.stringify(payload),
      });
    }
  }

  public triggerError(): void {
    if (this.onerror) this.onerror();
  }
}

function createTestPlayer(): PlayerState {
  const player = createStarterPlayerState({
    name: 'Lyra Test',
    title: 'Horizon Scout',
    bodyType: 'strider',
    skinTone: '#e2b494',
    hairStyle: 'braided',
    hairColor: '#3b2417',
    armorPrimary: '#2563eb',
    armorSecondary: '#f59e0b',
    cloakColor: '#1e293b',
    weaponStyle: 'twinblades',
    auraColor: '#38bdf8',
  });
  player.id = 'explorer-self-1';
  player.level = 7;
  player.position = { x: 12.5, y: 0.4, z: -8.2, ry: 1.57 };
  player.currentZone = 'canopy';
  return player;
}

describe('OnlineWorldPlugin', () => {
  const originalWebSocket = globalThis.WebSocket;
  const originalOnLineDescriptor = Object.getOwnPropertyDescriptor(Navigator.prototype, 'onLine');

  let callbacks: jest.Mocked<OnlineWorldCallbacks>;
  let player: PlayerState;

  beforeEach(() => {
    jest.useFakeTimers();
    MockWebSocket.instances = [];
    (globalThis as unknown as { WebSocket: typeof MockWebSocket }).WebSocket = MockWebSocket;

    Object.defineProperty(Navigator.prototype, 'onLine', {
      configurable: true,
      get: () => true,
    });

    player = createTestPlayer();
    callbacks = {
      onConnectionChange: jest.fn(),
      onPeersUpdated: jest.fn(),
      onBossStateUpdated: jest.fn(),
      onChatMessage: jest.fn(),
      onPingUpdate: jest.fn(),
    };
  });

  afterEach(() => {
    jest.useRealTimers();
    globalThis.WebSocket = originalWebSocket;
    if (originalOnLineDescriptor) {
      Object.defineProperty(Navigator.prototype, 'onLine', originalOnLineDescriptor);
    }
  });

  describe('WebSocket connection lifecycle', () => {
    it('connects to /ws, emits onConnectionChange(true) on open, and sends player:join', () => {
      const plugin = new OnlineWorldPlugin('expanse-alpha', player, callbacks);
      plugin.connect();

      expect(MockWebSocket.instances).toHaveLength(1);
      const ws = MockWebSocket.instances[0];
      expect(ws.url).toMatch(/\/ws$/);

      ws.triggerOpen();
      expect(callbacks.onConnectionChange).toHaveBeenCalledWith(true);
      expect(ws.sentMessages).toHaveLength(1);

      const joinMsg = JSON.parse(ws.sentMessages[0]);
      expect(joinMsg.type).toBe('player:join');
      expect(joinMsg.roomId).toBe('expanse-alpha');
      expect(joinMsg.id).toBe('explorer-self-1');
      expect(joinMsg.name).toBe('Lyra Test');
      expect(joinMsg.level).toBe(7);

      plugin.dispose();
    });

    it('skips WebSocket creation and reports disconnected when navigator.onLine is false', () => {
      Object.defineProperty(Navigator.prototype, 'onLine', {
        configurable: true,
        get: () => false,
      });

      const plugin = new OnlineWorldPlugin('expanse-alpha', player, callbacks);
      plugin.connect();

      expect(MockWebSocket.instances).toHaveLength(0);
      expect(callbacks.onConnectionChange).toHaveBeenCalledWith(false);
      plugin.dispose();
    });

    it('schedules auto-reconnect after close and stops reconnecting after dispose()', () => {
      const plugin = new OnlineWorldPlugin('expanse-alpha', player, callbacks);
      plugin.connect();
      const firstWs = MockWebSocket.instances[0];
      firstWs.triggerOpen();

      // Simulate unexpected socket drop
      firstWs.close();
      expect(callbacks.onConnectionChange).toHaveBeenLastCalledWith(false);

      // Reconnect timer fires after 4000ms
      jest.advanceTimersByTime(4000);
      expect(MockWebSocket.instances).toHaveLength(2);

      // Dispose cleanly prevents further reconnects
      plugin.dispose();
      jest.advanceTimersByTime(8000);
      expect(MockWebSocket.instances).toHaveLength(2);
    });

    it('reports disconnected state when socket emits an error', () => {
      const plugin = new OnlineWorldPlugin('expanse-alpha', player, callbacks);
      plugin.connect();
      MockWebSocket.instances[0].triggerError();

      expect(callbacks.onConnectionChange).toHaveBeenCalledWith(false);
      plugin.dispose();
    });
  });

  describe('Message serialization', () => {
    it('serializes position, avatar updates, chat, boss damage, and heartbeat pings accurately', () => {
      const plugin = new OnlineWorldPlugin('sunhaven-coop', player, callbacks);
      plugin.connect();
      const ws = MockWebSocket.instances[0];

      // Before socket opens, outbound sends should safely no-op
      plugin.sendPosition(1, 2, 3, 0.5, 'walk', 'canopy');
      expect(ws.sentMessages).toHaveLength(0);

      ws.triggerOpen();
      ws.sentMessages.length = 0; // clear initial player:join

      plugin.sendPosition(15.2, 1.1, -40.5, 2.3, 'walk', 'canopy');
      plugin.sendAvatarUpdate(player.avatar, 'Lyra Ascended', 12);
      plugin.sendChat('Heading to Elder Ironbark!');
      plugin.sendBossDamage('boss-ironbark', 145);

      expect(ws.sentMessages).toHaveLength(4);
      expect(JSON.parse(ws.sentMessages[0])).toEqual({
        type: 'player:move',
        x: 15.2,
        y: 1.1,
        z: -40.5,
        ry: 2.3,
        anim: 'walk',
        zone: 'canopy',
      });
      expect(JSON.parse(ws.sentMessages[1])).toEqual({
        type: 'player:update',
        name: 'Lyra Ascended',
        level: 12,
        avatar: player.avatar,
      });
      expect(JSON.parse(ws.sentMessages[2])).toEqual({
        type: 'player:chat',
        text: 'Heading to Elder Ironbark!',
      });
      expect(JSON.parse(ws.sentMessages[3])).toEqual({
        type: 'boss:damage',
        bossId: 'boss-ironbark',
        damage: 145,
      });

      // Ping loop sends ping after 6000ms
      jest.advanceTimersByTime(6000);
      expect(ws.sentMessages).toHaveLength(5);
      const pingMsg = JSON.parse(ws.sentMessages[4]);
      expect(pingMsg.type).toBe('ping');
      expect(typeof pingMsg.ts).toBe('number');

      plugin.dispose();
    });
  });

  describe('Player & world state synchronization', () => {
    it('synchronizes room:init peers and world boss states', () => {
      const plugin = new OnlineWorldPlugin('expanse-alpha', player, callbacks);
      plugin.connect();
      const ws = MockWebSocket.instances[0];
      ws.triggerOpen();

      const peerA: MultiplayerPeer = {
        id: 'peer-a',
        name: 'Rowan',
        level: 10,
        platform: 'Desktop',
        zone: 'sunhaven',
        x: 3,
        y: 0,
        z: 5,
        ry: 0,
        anim: 'idle',
        avatar: { weaponStyle: 'greatsword' },
      };

      ws.triggerMessage({
        type: 'room:init',
        roomId: 'expanse-alpha',
        selfId: player.id,
        peers: [peerA],
        bosses: [
          { id: 'boss-ironbark', hp: 420, maxHp: 650 },
          { id: 'boss-wyrm', hp: 1650, maxHp: 1650 },
        ],
      });

      expect(callbacks.onPeersUpdated).toHaveBeenCalledWith([peerA]);
      expect(callbacks.onBossStateUpdated).toHaveBeenCalledWith('boss-ironbark', 420, 650);
      expect(callbacks.onBossStateUpdated).toHaveBeenCalledWith('boss-wyrm', 1650, 1650);

      plugin.dispose();
    });

    it('handles player:joined, player:moved, player:updated, and player:left transitions', () => {
      const plugin = new OnlineWorldPlugin('expanse-alpha', player, callbacks);
      plugin.connect();
      const ws = MockWebSocket.instances[0];
      ws.triggerOpen();

      const peerB: MultiplayerPeer = {
        id: 'peer-b',
        name: 'Soren',
        level: 5,
        platform: 'iOS',
        zone: 'sunhaven',
        x: 0,
        y: 0,
        z: 0,
        ry: 0,
        anim: 'idle',
        avatar: { bodyType: 'mystic' },
      };

      // Self join echo should be ignored
      ws.triggerMessage({
        type: 'player:joined',
        peer: { ...peerB, id: player.id },
      });
      expect(callbacks.onPeersUpdated).not.toHaveBeenCalled();

      // Remote peer joins
      ws.triggerMessage({ type: 'player:joined', peer: peerB });
      expect(callbacks.onPeersUpdated).toHaveBeenLastCalledWith([peerB]);

      // Remote peer moves
      ws.triggerMessage({
        type: 'player:moved',
        id: 'peer-b',
        x: 22,
        y: 1.5,
        z: -60,
        ry: 3.1,
        anim: 'walk',
        zone: 'canopy',
      });
      const movedPeers = callbacks.onPeersUpdated.mock.calls.at(-1)?.[0];
      expect(movedPeers?.[0]).toMatchObject({
        id: 'peer-b',
        x: 22,
        y: 1.5,
        z: -60,
        ry: 3.1,
        anim: 'walk',
        zone: 'canopy',
      });

      // Remote peer updates avatar & level
      ws.triggerMessage({
        type: 'player:updated',
        peer: { ...movedPeers![0], name: 'Archmage Soren', level: 6 },
      });
      const updatedPeers = callbacks.onPeersUpdated.mock.calls.at(-1)?.[0];
      expect(updatedPeers?.[0].name).toBe('Archmage Soren');
      expect(updatedPeers?.[0].level).toBe(6);

      // Remote peer leaves
      ws.triggerMessage({ type: 'player:left', id: 'peer-b' });
      expect(callbacks.onPeersUpdated).toHaveBeenLastCalledWith([]);

      plugin.dispose();
    });

    it('routes boss:state, player:chat, and pong latency updates', () => {
      const plugin = new OnlineWorldPlugin('expanse-alpha', player, callbacks);
      plugin.connect();
      const ws = MockWebSocket.instances[0];
      ws.triggerOpen();

      ws.triggerMessage({
        type: 'boss:state',
        bossId: 'boss-vaelkor',
        hp: 5100,
        maxHp: 7800,
      });
      expect(callbacks.onBossStateUpdated).toHaveBeenCalledWith('boss-vaelkor', 5100, 7800);

      ws.triggerMessage({
        type: 'player:chat',
        name: 'Veyra',
        text: 'Gather at the Meridian Arch!',
        timestamp: 1700000000000,
      });
      expect(callbacks.onChatMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Veyra',
          text: 'Gather at the Meridian Arch!',
          timestamp: 1700000000000,
        })
      );

      const sentTs = Date.now() - 32;
      ws.triggerMessage({ type: 'pong', clientSent: sentTs });
      expect(callbacks.onPingUpdate).toHaveBeenCalledWith(32);

      plugin.dispose();
    });

    it('clears peers and re-joins when switching realms via setRoom()', () => {
      const plugin = new OnlineWorldPlugin('expanse-alpha', player, callbacks);
      plugin.connect();
      const ws = MockWebSocket.instances[0];
      ws.triggerOpen();

      // Update player state before switching rooms
      const updatedPlayer = { ...player, level: 15 };
      plugin.updatePlayerState(updatedPlayer);

      ws.sentMessages.length = 0;
      plugin.setRoom('voidrift-raids');

      expect(plugin.getRoomId()).toBe('voidrift-raids');
      expect(callbacks.onPeersUpdated).toHaveBeenCalledWith([]);
      expect(ws.sentMessages).toHaveLength(1);

      const rejoin = JSON.parse(ws.sentMessages[0]);
      expect(rejoin.type).toBe('player:join');
      expect(rejoin.roomId).toBe('voidrift-raids');
      expect(rejoin.level).toBe(15);

      plugin.dispose();
    });
  });
});
