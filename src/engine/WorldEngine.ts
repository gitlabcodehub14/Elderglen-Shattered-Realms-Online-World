import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  BUILDINGS,
  ITEM_BY_ID,
  MONSTERS,
  NPCS,
  RESOURCE_NODES,
  ZONE_BY_ID,
} from '../data/worldData';
import type {
  AvatarConfig,
  MonsterTemplate,
  MultiplayerPeer,
  PlayerState,
  SubSkillId,
  WorldHudSnapshot,
  ZoneId,
} from '../types/game';
import { audioSynth } from './audioSynth';
import { getSkillBonusSummary } from './localStoryWeaver';
import {
  buildAvatarMesh,
  buildBuildingMesh,
  buildMonsterMesh,
  buildNpcMesh,
  buildResourceNodeMesh,
  buildWorldEnvironment,
  getZoneAtPosition,
  groundHeightAt,
  type CharacterRig,
} from './worldBuilder';

export interface WorldEngineCallbacks {
  onHudUpdate: (snap: WorldHudSnapshot) => void;
  onGainXp: (amount: number, skillId?: SubSkillId, skillXp?: number) => void;
  onGainGold: (gold: number) => void;
  onLootItem: (itemId: string, qty: number) => void;
  onDamagePlayer: (hpDelta: number) => void;
  onMonsterKilled: (tpl: MonsterTemplate) => void;
  onZoneChanged: (zoneId: ZoneId, zoneName: string) => void;
  onNotify: (msg: string, tone: 'info' | 'loot' | 'warn' | 'epic') => void;
  onBossDamageNetwork?: (bossId: string, damage: number) => void;
  onPositionBroadcast?: (x: number, y: number, z: number, ry: number, anim: string, zone: string) => void;
}

interface ActiveMonster {
  uid: string;
  tpl: MonsterTemplate;
  homeX: number;
  homeZ: number;
  x: number;
  y: number;
  z: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  respawnTimer: number;
  attackCooldown: number;
  hitFlash: number;
  group: THREE.Group;
  core: THREE.Mesh;
  updateHpLabel: (hp: number, maxHp: number) => void;
}

interface ActiveResource {
  def: (typeof RESOURCE_NODES)[number];
  group: THREE.Group;
  available: boolean;
  respawnTimer: number;
}

interface ActivePeer {
  id: string;
  name: string;
  level: number;
  platform: string;
  targetX: number;
  targetY: number;
  targetZ: number;
  targetRy: number;
  anim: string;
  rig: CharacterRig;
}

// Pre-allocated math helpers for zero GC inside tick
const _camForward = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _fogColorTarget = new THREE.Color();
const _bgColorTarget = new THREE.Color();

export class WorldEngine {
  private mountEl: HTMLElement;
  private callbacks: WorldEngineCallbacks;
  private playerState: PlayerState;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private isSoftwareGl: boolean;

  private playerRig: CharacterRig;
  private px = 0;
  private py = 0;
  private pz = 4;
  private vy = 0;
  private ry = Math.PI;
  private isGrounded = true;
  private walkPhase = 0;
  private attackSwingTimer = 0;
  private skillBurstCooldown = 0;
  private dodgeCooldown = 0;
  private dodgeVelX = 0;
  private dodgeVelZ = 0;
  private dodgeActiveTimer = 0;
  private screenShake = 0;

  private burstRing: THREE.Mesh;
  private burstRingLife = 0;

  private camYaw = 0;
  private camPitch = 0.42;
  private camDistance = 12.5;
  private camCurrentPos = new THREE.Vector3(0, 8, 16);
  private camLookTarget = new THREE.Vector3(0, 1.5, 4);
  private isDraggingLook = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  private keys = new Set<string>();
  private joyX = 0;
  private joyY = 0;

  private monsters: ActiveMonster[] = [];
  private resources: ActiveResource[] = [];
  private remotePeers: Map<string, ActivePeer> = new Map();

  private titlePanorama = true;
  private paused = false;
  private disposed = false;
  private frameId = 0;
  private lastTickTime = performance.now();
  private hudTimer = 0;
  private netBroadcastTimer = 0;
  private fpsAvg = 60;
  private activeZoneId: ZoneId = 'sunhaven';

  private onKeyDownBound: (e: KeyboardEvent) => void;
  private onKeyUpBound: (e: KeyboardEvent) => void;
  private onResizeBound: () => void;
  private onPointerDownBound: (e: PointerEvent) => void;
  private onPointerMoveBound: (e: PointerEvent) => void;
  private onPointerUpBound: () => void;
  private onWheelBound: (e: WheelEvent) => void;
  private onContextLostBound: (e: Event) => void;

  constructor(mountEl: HTMLElement, initialPlayer: PlayerState, callbacks: WorldEngineCallbacks) {
    this.mountEl = mountEl;
    this.playerState = initialPlayer;
    this.callbacks = callbacks;

    this.px = initialPlayer.position.x || 0;
    this.pz = initialPlayer.position.z || 4;
    this.py = groundHeightAt(this.px, this.pz);
    this.ry = initialPlayer.position.ry ?? Math.PI;
    this.activeZoneId = initialPlayer.currentZone || 'sunhaven';

    // Software WebGL detection via renderer string
    this.isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return false;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(mountEl.clientWidth || window.innerWidth, mountEl.clientHeight || window.innerHeight);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    mountEl.innerHTML = '';
    mountEl.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#132033');
    this.scene.fog = new THREE.FogExp2('#132033', 0.0085);

    // Mandatory studio environment reflections
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const width = mountEl.clientWidth || window.innerWidth;
    const height = mountEl.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(56, width / height, 0.25, 320);

    // 3-point warm/cool outdoor lighting rig
    this.hemiLight = new THREE.HemisphereLight('#bae6fd', '#3b2f26', 0.72);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight('#fff3db', 1.45);
    this.keyLight.position.set(28, 44, 24);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = 1024;
    this.keyLight.shadow.mapSize.height = 1024;
    const d = 42;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 140;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    const rimLight = new THREE.DirectionalLight('#7dd3fc', 0.42);
    rimLight.position.set(-30, 18, -32);
    this.scene.add(rimLight);

    // Build terrain, foliage, monuments, buildings, NPCs, resources, monsters
    buildWorldEnvironment(this.scene, this.renderer.capabilities.getMaxAnisotropy());

    for (const b of BUILDINGS) {
      this.scene.add(buildBuildingMesh(b));
    }

    for (const npc of NPCS) {
      this.scene.add(buildNpcMesh(npc));
    }

    for (const res of RESOURCE_NODES) {
      const group = buildResourceNodeMesh(res);
      this.scene.add(group);
      this.resources.push({
        def: res,
        group,
        available: true,
        respawnTimer: 0,
      });
    }

    for (const tpl of MONSTERS) {
      tpl.spawnPoints.forEach(([sx, sz], idx) => {
        const built = buildMonsterMesh(tpl);
        const sy = groundHeightAt(sx, sz);
        built.group.position.set(sx, sy, sz);
        this.scene.add(built.group);
        this.monsters.push({
          uid: `${tpl.id}-${idx}`,
          tpl,
          homeX: sx,
          homeZ: sz,
          x: sx,
          y: sy,
          z: sz,
          hp: tpl.maxHp,
          maxHp: tpl.maxHp,
          alive: true,
          respawnTimer: 0,
          attackCooldown: 0,
          hitFlash: 0,
          group: built.group,
          core: built.core,
          updateHpLabel: built.updateHpLabel,
        });
      });
    }

    // Build Player Avatar
    this.playerRig = buildAvatarMesh(initialPlayer.avatar);
    this.playerRig.group.position.set(this.px, this.py, this.pz);
    this.playerRig.group.rotation.y = this.ry;
    this.scene.add(this.playerRig.group);

    // Aether Burst Shockwave Ring
    const ringGeo = new THREE.RingGeometry(0.6, 1.1, 32);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: initialPlayer.avatar.auraColor || '#38bdf8',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.burstRing = new THREE.Mesh(ringGeo, ringMat);
    this.burstRing.visible = false;
    this.scene.add(this.burstRing);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Input bindings
    this.onKeyDownBound = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName || '')) return;
      this.keys.add(e.code);
      if (e.code === 'Space' && !this.paused && !this.titlePanorama) this.triggerJump();
      if (e.code === 'KeyJ' && !this.paused && !this.titlePanorama) this.triggerPrimaryAttack();
      if (e.code === 'KeyK' && !this.paused && !this.titlePanorama) this.triggerSkillBurst();
      if (e.code === 'ShiftLeft' && !this.paused && !this.titlePanorama) this.triggerDodge();
    };
    this.onKeyUpBound = (e) => {
      this.keys.delete(e.code);
    };
    this.onResizeBound = () => {
      const w = this.mountEl.clientWidth || window.innerWidth;
      const h = this.mountEl.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };
    this.onPointerDownBound = (e) => {
      if (e.target !== this.renderer.domElement) return;
      this.isDraggingLook = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    };
    this.onPointerMoveBound = (e) => {
      if (!this.isDraggingLook || this.paused || this.titlePanorama) return;
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.camYaw -= dx * 0.0055;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.0045, 0.14, 1.15);
    };
    this.onPointerUpBound = () => {
      this.isDraggingLook = false;
    };
    this.onWheelBound = (e) => {
      if (this.paused || this.titlePanorama) return;
      this.camDistance = THREE.MathUtils.clamp(this.camDistance + e.deltaY * 0.008, 6.5, 24);
    };
    this.onContextLostBound = (e) => {
      e.preventDefault();
    };

    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    window.addEventListener('resize', this.onResizeBound);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDownBound);
    window.addEventListener('pointermove', this.onPointerMoveBound);
    window.addEventListener('pointerup', this.onPointerUpBound);
    this.renderer.domElement.addEventListener('wheel', this.onWheelBound, { passive: true });
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLostBound);

    this.scheduleNextFrame();
  }

  public syncPlayerState(player: PlayerState): void {
    const avatarChanged =
      JSON.stringify(this.playerState.avatar) !== JSON.stringify(player.avatar);
    this.playerState = player;
    audioSynth.setMuted(player.settings.audioMuted);
    if (!this.isSoftwareGl) {
      const scale = Math.max(0.65, Math.min(2, (player.settings.renderScale || 1) * window.devicePixelRatio));
      this.renderer.setPixelRatio(player.settings.batterySaver ? 1 : scale);
    }
    if (avatarChanged) {
      this.updateAvatarPreview(player.avatar);
    }
  }

  public updateAvatarPreview(avatar: AvatarConfig): void {
    this.scene.remove(this.playerRig.group);
    this.playerRig = buildAvatarMesh(avatar);
    this.playerRig.group.position.set(this.px, this.py, this.pz);
    this.playerRig.group.rotation.y = this.ry;
    this.scene.add(this.playerRig.group);
  }

  public setTitlePanorama(enabled: boolean): void {
    this.titlePanorama = enabled;
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
  }

  public setJoystickVector(x: number, y: number): void {
    this.joyX = x;
    this.joyY = y;
  }

  public teleportToZone(zoneId: ZoneId): void {
    const z = ZONE_BY_ID[zoneId];
    if (!z) return;
    this.px = z.center[0];
    this.pz = z.center[1] + (zoneId === 'sunhaven' ? 4 : 18);
    this.py = groundHeightAt(this.px, this.pz);
    this.vy = 0;
    this.isGrounded = true;
    this.playerRig.group.position.set(this.px, this.py, this.pz);
    this.activeZoneId = zoneId;
    this.callbacks.onZoneChanged(zoneId, z.name);
  }

  public triggerJump(): void {
    if (!this.isGrounded) return;
    this.vy = 8.4;
    this.isGrounded = false;
    audioSynth.playJump();
  }

  public triggerDodge(): void {
    if (this.dodgeCooldown > 0 || this.playerState.stamina < 16) return;
    this.dodgeCooldown = 1.1;
    this.dodgeActiveTimer = 0.24;
    this.dodgeVelX = Math.sin(this.ry) * 18;
    this.dodgeVelZ = Math.cos(this.ry) * 18;
    audioSynth.playJump();
  }

  public triggerPrimaryAttack(): void {
    if (this.attackSwingTimer > 0) return;
    this.attackSwingTimer = 0.34;
    audioSynth.playSwing();

    const wpnAtk = ITEM_BY_ID[this.playerState.equipped.weaponId]?.stats?.attack || 10;
    const gearAtk = ITEM_BY_ID[this.playerState.equipped.gearId]?.stats?.attack || 0;
    const bonuses = getSkillBonusSummary(this.playerState);
    const totalAtk = wpnAtk + gearAtk + bonuses.attackBonus + this.playerState.level * 2;

    this.performMeleeHit(4.2, totalAtk, false);
  }

  public triggerSkillBurst(): void {
    if (this.skillBurstCooldown > 0) {
      this.callbacks.onNotify('Aether Surge recharging...', 'warn');
      return;
    }
    this.skillBurstCooldown = 3.6;
    this.attackSwingTimer = 0.42;
    this.burstRingLife = 0.45;
    this.burstRing.visible = true;
    this.burstRing.position.set(this.px, this.py + 0.15, this.pz);
    this.burstRing.scale.setScalar(1);
    (this.burstRing.material as THREE.MeshBasicMaterial).color.set(
      this.playerState.avatar.auraColor || '#38bdf8'
    );
    audioSynth.playSkillCast();

    const wpnAtk = ITEM_BY_ID[this.playerState.equipped.weaponId]?.stats?.attack || 10;
    const bonuses = getSkillBonusSummary(this.playerState);
    const burstDamage = Math.round((wpnAtk + bonuses.attackBonus + this.playerState.level * 3) * 1.85);
    this.performMeleeHit(6.8, burstDamage, true);
  }

  private performMeleeHit(range: number, baseDamage: number, isAoE: boolean): void {
    let hitCount = 0;
    for (const mon of this.monsters) {
      if (!mon.alive) continue;
      const dist = Math.hypot(mon.x - this.px, mon.z - this.pz);
      if (dist > range + (mon.tpl.isBoss ? 1.4 : 0)) continue;

      const dmg = Math.max(4, Math.round(baseDamage - mon.tpl.defense * 0.45 + (Math.random() * 5 - 2)));
      mon.hitFlash = 0.2;
      this.screenShake = Math.max(this.screenShake, isAoE ? 0.26 : 0.12);
      audioSynth.playHit();
      hitCount++;

      if (mon.tpl.isBoss && this.callbacks.onBossDamageNetwork) {
        // Authoritative room boss sync + immediate local responsiveness
        mon.hp = Math.max(0, mon.hp - dmg);
        mon.updateHpLabel(mon.hp, mon.maxHp);
        this.callbacks.onBossDamageNetwork(mon.tpl.id, dmg);
      } else {
        mon.hp = Math.max(0, mon.hp - dmg);
        mon.updateHpLabel(mon.hp, mon.maxHp);
      }

      if (mon.hp <= 0 && mon.alive) {
        this.handleMonsterDefeated(mon);
      }

      if (!isAoE) break;
    }

    if (hitCount > 0) {
      this.callbacks.onGainXp(0, isAoE ? 'arcane' : 'vanguard', isAoE ? 14 : 9);
    }
  }

  private handleMonsterDefeated(mon: ActiveMonster): void {
    mon.alive = false;
    mon.group.visible = false;
    mon.respawnTimer = mon.tpl.isBoss ? 45 : 16;

    const bonuses = getSkillBonusSummary(this.playerState);
    const xp = Math.round(mon.tpl.xpReward * bonuses.xpMultiplier);
    const [minG, maxG] = mon.tpl.goldReward;
    const gold = Math.floor(minG + Math.random() * (maxG - minG + 1));

    this.callbacks.onGainXp(xp, 'vanguard', Math.round(xp * 0.45));
    this.callbacks.onGainGold(gold);
    this.callbacks.onMonsterKilled(mon.tpl);
    audioSynth.playCoin();

    // Roll loot table
    const roll = Math.random() * 100;
    let acc = 0;
    for (const entry of mon.tpl.lootTable) {
      acc += entry.weight;
      if (roll <= acc) {
        const qty = Math.floor(entry.minQty + Math.random() * (entry.maxQty - entry.minQty + 1));
        this.callbacks.onLootItem(entry.itemId, qty);
        const item = ITEM_BY_ID[entry.itemId];
        this.callbacks.onNotify(`Looted ${qty}× ${item?.name || entry.itemId} (+${gold}g)`, 'loot');
        break;
      }
    }
  }

  public triggerInteract(): string | null {
    // 1. Check nearby NPC
    let closestNpcId: string | null = null;
    let bestNpcDist = 5.2;
    for (const npc of NPCS) {
      const d = Math.hypot(npc.x - this.px, npc.z - this.pz);
      if (d < bestNpcDist) {
        bestNpcDist = d;
        closestNpcId = npc.id;
      }
    }
    if (closestNpcId) {
      return closestNpcId;
    }

    // 2. Check nearby gatherable resource node
    for (const res of this.resources) {
      if (!res.available) continue;
      const d = Math.hypot(res.def.x - this.px, res.def.z - this.pz);
      if (d < 4.6) {
        res.available = false;
        res.group.visible = false;
        res.respawnTimer = 18;

        const bonuses = getSkillBonusSummary(this.playerState);
        const qty = Math.random() < bonuses.gatherBonusChance ? 2 : 1;
        this.callbacks.onLootItem(res.def.itemId, qty);
        this.callbacks.onGainXp(24, res.def.skillId, 34);
        audioSynth.playGather();

        const item = ITEM_BY_ID[res.def.itemId];
        this.callbacks.onNotify(`Gathered ${qty}× ${item?.name || res.def.name}`, 'loot');
        return null;
      }
    }

    return null;
  }

  public syncRemotePeers(peers: MultiplayerPeer[], selfId: string): void {
    const incomingIds = new Set(peers.map((p) => p.id));

    // Remove departed peers
    for (const [id, active] of this.remotePeers.entries()) {
      if (!incomingIds.has(id) || id === selfId) {
        this.scene.remove(active.rig.group);
        this.remotePeers.delete(id);
      }
    }

    // Add or update peers
    for (const peer of peers) {
      if (peer.id === selfId) continue;
      const existing = this.remotePeers.get(peer.id);
      if (!existing) {
        const rig = buildAvatarMesh(peer.avatar || {}, {
          name: peer.name,
          subtitle: `Lv ${peer.level} · ${peer.platform}`,
          accent: '#38bdf8',
        });
        rig.group.position.set(peer.x, peer.y, peer.z);
        rig.group.rotation.y = peer.ry;
        this.scene.add(rig.group);
        this.remotePeers.set(peer.id, {
          id: peer.id,
          name: peer.name,
          level: peer.level,
          platform: peer.platform,
          targetX: peer.x,
          targetY: peer.y,
          targetZ: peer.z,
          targetRy: peer.ry,
          anim: peer.anim || 'idle',
          rig,
        });
      } else {
        existing.targetX = peer.x;
        existing.targetY = peer.y;
        existing.targetZ = peer.z;
        existing.targetRy = peer.ry;
        existing.anim = peer.anim || 'idle';
      }
    }
  }

  public syncBossStateFromNetwork(bossId: string, hp: number, maxHp: number): void {
    for (const mon of this.monsters) {
      if (mon.tpl.id === bossId) {
        mon.maxHp = maxHp;
        mon.hp = hp;
        if (hp <= 0 && mon.alive) {
          mon.alive = false;
          mon.group.visible = false;
          mon.respawnTimer = 45;
        } else if (hp > 0 && !mon.alive) {
          mon.alive = true;
          mon.group.visible = true;
          mon.x = mon.homeX;
          mon.z = mon.homeZ;
          mon.y = groundHeightAt(mon.x, mon.z);
          mon.group.position.set(mon.x, mon.y, mon.z);
        }
        mon.updateHpLabel(mon.hp, mon.maxHp);
      }
    }
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => {
        if (!this.disposed) this.tick();
      });
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!sync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick(): void {
    if (this.disposed) return;

    const now = performance.now();
    const dt = Math.min(0.08, Math.max(0.001, (now - this.lastTickTime) / 1000));
    this.lastTickTime = now;
    this.fpsAvg = this.fpsAvg * 0.9 + (1 / dt) * 0.1;

    if (this.titlePanorama) {
      // Gentle scenic camera orbit over Sunhaven Bastion
      const t = now * 0.00018;
      this.camera.position.set(Math.cos(t) * 26, 12.5, Math.sin(t) * 26 - 2);
      this.camera.lookAt(0, 2.2, -4);
      this.renderer.render(this.scene, this.camera);
      this.scheduleNextFrame();
      return;
    }

    if (!this.paused) {
      this.updatePlayer(dt);
      this.updateMonsters(dt);
      this.updateResources(dt);
      this.updatePeers(dt, now * 0.001);
      this.updateCamera(dt);
    }

    this.renderer.render(this.scene, this.camera);

    this.hudTimer += dt;
    if (this.hudTimer >= 0.1) {
      this.hudTimer = 0;
      this.emitHudSnapshot();
    }

    this.netBroadcastTimer += dt;
    if (this.netBroadcastTimer >= 0.12 && this.callbacks.onPositionBroadcast) {
      this.netBroadcastTimer = 0;
      const anim = this.attackSwingTimer > 0 ? 'attack' : !this.isGrounded ? 'jump' : this.walkPhase > 0 ? 'walk' : 'idle';
      this.callbacks.onPositionBroadcast(
        Number(this.px.toFixed(2)),
        Number(this.py.toFixed(2)),
        Number(this.pz.toFixed(2)),
        Number(this.ry.toFixed(2)),
        anim,
        this.activeZoneId
      );
    }

    this.scheduleNextFrame();
  }

  private updatePlayer(dt: number): void {
    this.attackSwingTimer = Math.max(0, this.attackSwingTimer - dt);
    this.skillBurstCooldown = Math.max(0, this.skillBurstCooldown - dt);
    this.dodgeCooldown = Math.max(0, this.dodgeCooldown - dt);
    this.screenShake = Math.max(0, this.screenShake - dt * 1.4);

    if (this.burstRingLife > 0) {
      this.burstRingLife = Math.max(0, this.burstRingLife - dt);
      const progress = 1 - this.burstRingLife / 0.45;
      this.burstRing.scale.setScalar(1 + progress * 6.2);
      (this.burstRing.material as THREE.MeshBasicMaterial).opacity = (1 - progress) * 0.75;
      if (this.burstRingLife <= 0) this.burstRing.visible = false;
    }

    // Input direction relative to camera yaw
    let inputX = this.joyX;
    let inputZ = this.joyY;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inputZ -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inputZ += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inputX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inputX += 1;

    const len = Math.hypot(inputX, inputZ);
    let moving = false;

    if (this.dodgeActiveTimer > 0) {
      this.dodgeActiveTimer -= dt;
      this.px += this.dodgeVelX * dt;
      this.pz += this.dodgeVelZ * dt;
      moving = true;
    } else if (len > 0.08) {
      moving = true;
      const nx = inputX / Math.max(1, len);
      const nz = inputZ / Math.max(1, len);

      _camForward.set(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw));
      _camRight.set(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw));

      _moveDir
        .set(0, 0, 0)
        .addScaledVector(_camForward, -nz)
        .addScaledVector(_camRight, nx)
        .normalize();

      const bonuses = getSkillBonusSummary(this.playerState);
      const gearSpeed = ITEM_BY_ID[this.playerState.equipped.gearId]?.stats?.speedBonus || 0;
      const moveSpeed = 9.2 * (bonuses.speedMultiplier + gearSpeed);

      this.px += _moveDir.x * moveSpeed * dt;
      this.pz += _moveDir.z * moveSpeed * dt;

      const targetRy = Math.atan2(_moveDir.x, _moveDir.z);
      // Smooth angular wrap
      let diff = targetRy - this.ry;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.ry += diff * Math.min(1, dt * 12);
    }

    // World bounds clamp
    const distOrigin = Math.hypot(this.px, this.pz);
    if (distOrigin > 134) {
      const scale = 134 / distOrigin;
      this.px *= scale;
      this.pz *= scale;
    }

    // Vertical physics
    const groundY = groundHeightAt(this.px, this.pz);
    if (!this.isGrounded || this.py > groundY) {
      this.vy -= 21 * dt;
      this.py += this.vy * dt;
      if (this.py <= groundY) {
        this.py = groundY;
        this.vy = 0;
        this.isGrounded = true;
      }
    } else {
      this.py = groundY;
    }

    this.playerRig.group.position.set(this.px, this.py, this.pz);
    this.playerRig.group.rotation.y = this.ry;

    // Procedural limb animation
    if (moving) {
      this.walkPhase += dt * 11;
      const swing = Math.sin(this.walkPhase) * 0.58;
      this.playerRig.leftLeg.rotation.x = swing;
      this.playerRig.rightLeg.rotation.x = -swing;
      this.playerRig.leftArm.rotation.x = -swing * 0.65;
      this.playerRig.cloak.rotation.x = 0.25 + Math.abs(swing) * 0.18;
    } else {
      this.walkPhase = 0;
      this.playerRig.leftLeg.rotation.x = THREE.MathUtils.damp(this.playerRig.leftLeg.rotation.x, 0, 10, dt);
      this.playerRig.rightLeg.rotation.x = THREE.MathUtils.damp(this.playerRig.rightLeg.rotation.x, 0, 10, dt);
      this.playerRig.leftArm.rotation.x = THREE.MathUtils.damp(this.playerRig.leftArm.rotation.x, 0, 10, dt);
      this.playerRig.cloak.rotation.x = THREE.MathUtils.damp(this.playerRig.cloak.rotation.x, 0.12, 8, dt);
    }

    if (this.attackSwingTimer > 0) {
      const p = 1 - this.attackSwingTimer / 0.34;
      this.playerRig.rightArm.rotation.x = -Math.sin(p * Math.PI) * 1.9;
    } else {
      this.playerRig.rightArm.rotation.x = THREE.MathUtils.damp(
        this.playerRig.rightArm.rotation.x,
        moving ? Math.sin(this.walkPhase) * 0.45 : 0,
        12,
        dt
      );
    }

    // Zone transition & atmospheric fog transition
    const zone = getZoneAtPosition(this.px, this.pz);
    if (zone.id !== this.activeZoneId) {
      this.activeZoneId = zone.id;
      this.callbacks.onZoneChanged(zone.id, zone.name);
    }

    _fogColorTarget.set(zone.fogColor);
    _bgColorTarget.set(zone.fogColor);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.lerp(_fogColorTarget, dt * 2.2);
    }
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.lerp(_bgColorTarget, dt * 2.2);
    }

    // Keep shadow frustum anchored around player
    this.keyLight.position.set(this.px + 28, this.py + 42, this.pz + 24);
    this.keyLight.target.position.set(this.px, this.py, this.pz);
  }

  private updateMonsters(dt: number): void {
    const playerInSafeZone = this.activeZoneId === 'sunhaven';

    for (const mon of this.monsters) {
      if (!mon.alive) {
        mon.respawnTimer -= dt;
        if (mon.respawnTimer <= 0 && !mon.tpl.isBoss) {
          mon.alive = true;
          mon.hp = mon.maxHp;
          mon.x = mon.homeX;
          mon.z = mon.homeZ;
          mon.y = groundHeightAt(mon.x, mon.z);
          mon.group.position.set(mon.x, mon.y, mon.z);
          mon.group.visible = true;
          mon.updateHpLabel(mon.hp, mon.maxHp);
        }
        continue;
      }

      mon.core.rotation.y += dt * 1.8;
      mon.attackCooldown = Math.max(0, mon.attackCooldown - dt);

      if (mon.hitFlash > 0) {
        mon.hitFlash -= dt;
        mon.group.scale.setScalar(1 + Math.sin(mon.hitFlash * 24) * 0.08);
      } else {
        mon.group.scale.setScalar(1);
      }

      const distPlayer = Math.hypot(this.px - mon.x, this.pz - mon.z);
      const distHome = Math.hypot(mon.x - mon.homeX, mon.z - mon.homeZ);

      // Strict Safe-Zone & Leash bounds: monsters never enter Sunhaven Bastion
      if (!playerInSafeZone && distPlayer < mon.tpl.aggroRadius && distHome < mon.tpl.leashRadius) {
        if (distPlayer > 2.3) {
          const dirX = (this.px - mon.x) / distPlayer;
          const dirZ = (this.pz - mon.z) / distPlayer;
          const nextX = mon.x + dirX * mon.tpl.speed * dt;
          const nextZ = mon.z + dirZ * mon.tpl.speed * dt;
          if (Math.hypot(nextX, nextZ) > 36) {
            mon.x = nextX;
            mon.z = nextZ;
          }
          mon.group.rotation.y = Math.atan2(dirX, dirZ);
        } else if (mon.attackCooldown <= 0) {
          mon.attackCooldown = mon.tpl.isBoss ? 1.8 : 1.5;
          const armDef = ITEM_BY_ID[this.playerState.equipped.armorId]?.stats?.defense || 4;
          const gearDef = ITEM_BY_ID[this.playerState.equipped.gearId]?.stats?.defense || 0;
          const bonuses = getSkillBonusSummary(this.playerState);
          const totalDef = armDef + gearDef + bonuses.defenseBonus;
          const rawDmg = Math.max(2, Math.round(mon.tpl.attack - totalDef * 0.42));
          this.callbacks.onDamagePlayer(-rawDmg);
          this.screenShake = Math.max(this.screenShake, 0.14);
        }
      } else if (distHome > 1.2) {
        // Return calmly to home spawn
        const dirX = (mon.homeX - mon.x) / distHome;
        const dirZ = (mon.homeZ - mon.z) / distHome;
        mon.x += dirX * mon.tpl.speed * 0.85 * dt;
        mon.z += dirZ * mon.tpl.speed * 0.85 * dt;
        mon.group.rotation.y = Math.atan2(dirX, dirZ);
      }

      mon.y = groundHeightAt(mon.x, mon.z);
      mon.group.position.set(mon.x, mon.y, mon.z);
    }
  }

  private updateResources(dt: number): void {
    for (const res of this.resources) {
      if (!res.available) {
        res.respawnTimer -= dt;
        if (res.respawnTimer <= 0) {
          res.available = true;
          res.group.visible = true;
        }
      } else {
        res.group.rotation.y += dt * 0.35;
      }
    }
  }

  private updatePeers(dt: number, elapsedSec: number): void {
    for (const peer of this.remotePeers.values()) {
      const pos = peer.rig.group.position;
      const dist = Math.hypot(peer.targetX - pos.x, peer.targetZ - pos.z);
      pos.x = THREE.MathUtils.damp(pos.x, peer.targetX, 9, dt);
      pos.y = THREE.MathUtils.damp(pos.y, peer.targetY, 10, dt);
      pos.z = THREE.MathUtils.damp(pos.z, peer.targetZ, 9, dt);

      let diff = peer.targetRy - peer.rig.group.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      peer.rig.group.rotation.y += diff * Math.min(1, dt * 10);

      if (dist > 0.08 || peer.anim === 'walk') {
        const swing = Math.sin(elapsedSec * 10) * 0.5;
        peer.rig.leftLeg.rotation.x = swing;
        peer.rig.rightLeg.rotation.x = -swing;
      } else {
        peer.rig.leftLeg.rotation.x = THREE.MathUtils.damp(peer.rig.leftLeg.rotation.x, 0, 8, dt);
        peer.rig.rightLeg.rotation.x = THREE.MathUtils.damp(peer.rig.rightLeg.rotation.x, 0, 8, dt);
      }
    }
  }

  private updateCamera(dt: number): void {
    const horizDist = Math.cos(this.camPitch) * this.camDistance;
    const vertDist = Math.sin(this.camPitch) * this.camDistance;

    const targetCamX = this.px + Math.sin(this.camYaw) * horizDist;
    const targetCamY = Math.max(groundHeightAt(targetCamX, this.pz + Math.cos(this.camYaw) * horizDist) + 1.4, this.py + 1.6 + vertDist);
    const targetCamZ = this.pz + Math.cos(this.camYaw) * horizDist;

    this.camCurrentPos.x = THREE.MathUtils.damp(this.camCurrentPos.x, targetCamX, 11, dt);
    this.camCurrentPos.y = THREE.MathUtils.damp(this.camCurrentPos.y, targetCamY, 11, dt);
    this.camCurrentPos.z = THREE.MathUtils.damp(this.camCurrentPos.z, targetCamZ, 11, dt);

    const shakeX = this.screenShake > 0 ? (Math.random() - 0.5) * this.screenShake : 0;
    const shakeY = this.screenShake > 0 ? (Math.random() - 0.5) * this.screenShake : 0;

    this.camera.position.set(
      this.camCurrentPos.x + shakeX,
      this.camCurrentPos.y + shakeY,
      this.camCurrentPos.z
    );

    this.camLookTarget.x = THREE.MathUtils.damp(this.camLookTarget.x, this.px, 14, dt);
    this.camLookTarget.y = THREE.MathUtils.damp(this.camLookTarget.y, this.py + 1.55, 14, dt);
    this.camLookTarget.z = THREE.MathUtils.damp(this.camLookTarget.z, this.pz, 14, dt);
    this.camera.lookAt(this.camLookTarget);
  }

  private emitHudSnapshot(): void {
    let nearbyNpcId: string | null = null;
    let nearbyNpcName: string | null = null;
    let bestNpc = 5.2;
    for (const npc of NPCS) {
      const d = Math.hypot(npc.x - this.px, npc.z - this.pz);
      if (d < bestNpc) {
        bestNpc = d;
        nearbyNpcId = npc.id;
        nearbyNpcName = npc.name;
      }
    }

    let nearbyResourceId: string | null = null;
    let nearbyResourceName: string | null = null;
    let bestRes = 4.6;
    for (const res of this.resources) {
      if (!res.available) continue;
      const d = Math.hypot(res.def.x - this.px, res.def.z - this.pz);
      if (d < bestRes) {
        bestRes = d;
        nearbyResourceId = res.def.id;
        nearbyResourceName = res.def.name;
      }
    }

    let activeBoss: WorldHudSnapshot['activeBoss'] = null;
    for (const mon of this.monsters) {
      if (mon.alive && mon.tpl.isBoss) {
        const d = Math.hypot(mon.x - this.px, mon.z - this.pz);
        if (d < 28) {
          activeBoss = {
            id: mon.tpl.id,
            name: mon.tpl.name,
            hp: mon.hp,
            maxHp: mon.maxHp,
            level: mon.tpl.level,
          };
          break;
        }
      }
    }

    const entitiesForRadar: WorldHudSnapshot['entitiesForRadar'] = [];
    for (const npc of NPCS) {
      entitiesForRadar.push({
        id: npc.id,
        kind: npc.hasShop ? 'shop' : 'npc',
        x: npc.x,
        z: npc.z,
        label: npc.name,
      });
    }
    for (const mon of this.monsters) {
      if (!mon.alive) continue;
      entitiesForRadar.push({
        id: mon.uid,
        kind: mon.tpl.isBoss ? 'boss' : 'monster',
        x: mon.x,
        z: mon.z,
        label: mon.tpl.name,
      });
    }
    for (const peer of this.remotePeers.values()) {
      entitiesForRadar.push({
        id: peer.id,
        kind: 'peer',
        x: peer.rig.group.position.x,
        z: peer.rig.group.position.z,
        label: peer.name,
      });
    }

    const zone = ZONE_BY_ID[this.activeZoneId] || ZONE_BY_ID.sunhaven;

    this.callbacks.onHudUpdate({
      hp: this.playerState.hp,
      maxHp: this.playerState.maxHp,
      stamina: this.playerState.stamina,
      maxStamina: this.playerState.maxStamina,
      zoneId: this.activeZoneId,
      zoneName: zone.name,
      fps: Math.round(this.fpsAvg),
      nearbyNpcId,
      nearbyNpcName,
      nearbyResourceId,
      nearbyResourceName,
      activeBoss,
      playerPos: { x: this.px, z: this.pz, ry: this.ry },
      entitiesForRadar,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    window.removeEventListener('resize', this.onResizeBound);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDownBound);
    window.removeEventListener('pointermove', this.onPointerMoveBound);
    window.removeEventListener('pointerup', this.onPointerUpBound);
    this.renderer.domElement.removeEventListener('wheel', this.onWheelBound);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLostBound);

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
    this.renderer.dispose();
  }
}
