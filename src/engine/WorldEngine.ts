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
  EmoteId,
  HitSplatKind,
  MonsterTemplate,
  MultiplayerPeer,
  PlayerState,
  SubSkillId,
  WeatherState,
  WeatherStatusEffect,
  WorldHudSnapshot,
  ZoneId,
} from '../types/game';
import { audioSynth } from './audioSynth';
import { computeCaptureChance } from './companionSystem';
import { getSkillBonusSummary } from './localStoryWeaver';
import {
  WEATHER_ATMOSPHERE,
  rollNextWeather,
  rollWeatherStatusEffect,
} from './weatherSystem';
import {
  buildAvatarMesh,
  buildBuildingMesh,
  buildMonsterMesh,
  buildNpcMesh,
  buildResourceNodeMesh,
  buildSpiritKinMesh,
  buildWorldEnvironment,
  createBindingPrismMesh,
  createHitSplatSprite,
  getZoneAtPosition,
  groundHeightAt,
  type CharacterRig,
  type SpiritKinRig,
} from './worldBuilder';

export interface WorldEngineCallbacks {
  onHudUpdate: (snap: WorldHudSnapshot) => void;
  onGainXp: (amount: number, skillId?: SubSkillId, skillXp?: number) => void;
  onGainGold: (gold: number) => void;
  onLootItem: (itemId: string, qty: number) => void;
  onDamagePlayer: (hpDelta: number) => void;
  onMonsterKilled: (tpl: MonsterTemplate) => void;
  onCaptureCompanion?: (tpl: MonsterTemplate) => void;
  onConsumePrism?: () => boolean;
  onCompanionAssist?: (uid: string, bondXpGain: number, healAmount?: number) => void;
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
  lungeTimer: number;
  hitFlash: number;
  burnTimer: number;
  burnTickTimer: number;
  group: THREE.Group;
  bodyGroup: THREE.Group;
  core: THREE.Mesh;
  limbs: THREE.Mesh[];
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

interface ActiveHitSplat {
  sprite: THREE.Sprite;
  baseScaleX: number;
  baseScaleY: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
}

interface ActivePrismProjectile {
  mesh: THREE.Group;
  startX: number;
  startY: number;
  startZ: number;
  targetMon: ActiveMonster;
  age: number;
  duration: number;
}

// Pre-allocated math helpers for zero GC inside tick
const _camForward = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _fogColorTarget = new THREE.Color();
const _bgColorTarget = new THREE.Color();
const _weatherTintColor = new THREE.Color();

function createRainStreakTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 64);
    grad.addColorStop(0, 'rgba(186, 230, 253, 0)');
    grad.addColorStop(0.3, 'rgba(186, 230, 253, 0.78)');
    grad.addColorStop(0.85, 'rgba(224, 242, 254, 0.92)');
    grad.addColorStop(1, 'rgba(224, 242, 254, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(6, 2, 4, 60);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMistWispTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(226, 232, 240, 0.55)');
    grad.addColorStop(0.5, 'rgba(203, 213, 225, 0.22)');
    grad.addColorStop(1, 'rgba(203, 213, 225, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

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
  private attackComboStep = 0;
  private gatherAnimTimer = 0;
  private prismThrowAnimTimer = 0;
  private surgeAnimTimer = 0;
  private skillBurstCooldown = 0;
  private dodgeCooldown = 0;
  private dodgeVelX = 0;
  private dodgeVelZ = 0;
  private dodgeActiveTimer = 0;
  private screenShake = 0;

  private activeEmote: EmoteId | null = null;
  private emoteTimer = 0;

  private burstRing: THREE.Mesh;
  private burstRingLife = 0;

  // Companion 3D Rig & AI state
  private activeCompanionUid: string | null = null;
  private companionRig: SpiritKinRig | null = null;
  private companionPos = new THREE.Vector3(2.2, 0, 5.2);
  private companionRy = Math.PI;
  private companionActionCooldown = 1.6;
  private companionLungeTimer = 0;
  private companionLungeTarget = new THREE.Vector3();

  // Floating Hit Splats & Prism Projectiles
  private activeHitSplats: ActiveHitSplat[] = [];
  private activePrisms: ActivePrismProjectile[] = [];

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

  private weather: WeatherState = 'Clear';
  private weatherEffect: WeatherStatusEffect | null = null;
  private weatherTimer = 38;
  private rainPoints: THREE.Points;
  private rainPositions: Float32Array;
  private fogPoints: THREE.Points;
  private fogPositions: Float32Array;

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
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    mountEl.innerHTML = '';
    mountEl.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#132033');
    this.scene.fog = new THREE.FogExp2('#132033', 0.0085);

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
          lungeTimer: 0,
          hitFlash: 0,
          burnTimer: 0,
          burnTickTimer: 0,
          group: built.group,
          bodyGroup: built.bodyGroup,
          core: built.core,
          limbs: built.limbs,
          updateHpLabel: built.updateHpLabel,
        });
      });
    }

    // Build Player Avatar with Overhead HP Bar
    this.playerRig = this.createPlayerRig(initialPlayer);
    this.scene.add(this.playerRig.group);

    // Sync Initial Spirit-Kin Companion
    this.syncActiveCompanion(initialPlayer);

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

    // Cosmetic 3D Weather Particle Systems (Rain streaks & Mist wisps)
    const rainCount = 320;
    this.rainPositions = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      this.rainPositions[i * 3] = this.px + (Math.random() - 0.5) * 48;
      this.rainPositions[i * 3 + 1] = this.py + Math.random() * 24;
      this.rainPositions[i * 3 + 2] = this.pz + (Math.random() - 0.5) * 48;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));
    const rainMat = new THREE.PointsMaterial({
      size: 0.72,
      map: createRainStreakTexture(),
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      color: '#bae6fd',
    });
    this.rainPoints = new THREE.Points(rainGeo, rainMat);
    this.rainPoints.frustumCulled = false;
    this.rainPoints.visible = false;
    this.scene.add(this.rainPoints);

    const fogCount = 130;
    this.fogPositions = new Float32Array(fogCount * 3);
    for (let i = 0; i < fogCount; i++) {
      this.fogPositions[i * 3] = this.px + (Math.random() - 0.5) * 56;
      this.fogPositions[i * 3 + 1] = this.py + 0.6 + Math.random() * 6.5;
      this.fogPositions[i * 3 + 2] = this.pz + (Math.random() - 0.5) * 56;
    }
    const fogGeo = new THREE.BufferGeometry();
    fogGeo.setAttribute('position', new THREE.BufferAttribute(this.fogPositions, 3));
    const fogMat = new THREE.PointsMaterial({
      size: 5.5,
      map: createMistWispTexture(),
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      color: '#cbd5e1',
    });
    this.fogPoints = new THREE.Points(fogGeo, fogMat);
    this.fogPoints.frustumCulled = false;
    this.fogPoints.visible = false;
    this.scene.add(this.fogPoints);

    this.weatherEffect = rollWeatherStatusEffect(this.weather);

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

  private createPlayerRig(p: PlayerState): CharacterRig {
    const rig = buildAvatarMesh(p.avatar, {
      name: p.avatar.name,
      subtitle: `Lv ${p.level}`,
      accent: p.avatar.auraColor || '#38bdf8',
      showHpBar: true,
    });
    rig.group.position.set(this.px, this.py, this.pz);
    rig.group.rotation.y = this.ry;
    rig.updateHpBar?.(p.hp, p.maxHp, p.avatar.name, `Lv ${p.level}`);
    return rig;
  }

  private syncActiveCompanion(p: PlayerState): void {
    const activeKin = p.companions?.find((c) => c.uid === p.activeCompanionUid) || null;
    if (!activeKin) {
      if (this.companionRig) {
        this.scene.remove(this.companionRig.group);
        this.companionRig = null;
        this.activeCompanionUid = null;
      }
      return;
    }

    if (this.activeCompanionUid !== activeKin.uid || !this.companionRig) {
      if (this.companionRig) {
        this.scene.remove(this.companionRig.group);
      }
      this.companionRig = buildSpiritKinMesh(activeKin);
      this.companionPos.set(this.px + 2.2, groundHeightAt(this.px + 2.2, this.pz + 1.4), this.pz + 1.4);
      this.companionRig.group.position.copy(this.companionPos);
      this.scene.add(this.companionRig.group);
      this.activeCompanionUid = activeKin.uid;
    } else {
      this.companionRig.updateHpLabel(activeKin.hp, activeKin.maxHp, activeKin.level, activeKin.name);
    }
  }

  public syncPlayerState(player: PlayerState): void {
    const avatarChanged =
      JSON.stringify(this.playerState.avatar) !== JSON.stringify(player.avatar);
    const vitalsChanged =
      Math.ceil(this.playerState.hp) !== Math.ceil(player.hp) ||
      this.playerState.maxHp !== player.maxHp ||
      this.playerState.level !== player.level;

    this.playerState = player;
    audioSynth.setMuted(player.settings.audioMuted);
    if (!this.isSoftwareGl) {
      const scale = Math.max(0.65, Math.min(2, (player.settings.renderScale || 1) * window.devicePixelRatio));
      this.renderer.setPixelRatio(player.settings.batterySaver ? 1 : scale);
    }
    if (avatarChanged) {
      this.updateAvatarPreview(player.avatar);
    } else if (vitalsChanged) {
      this.playerRig.updateHpBar?.(player.hp, player.maxHp, player.avatar.name, `Lv ${player.level}`);
    }

    this.syncActiveCompanion(player);
  }

  public updateAvatarPreview(avatar: AvatarConfig): void {
    this.scene.remove(this.playerRig.group);
    this.playerRig = this.createPlayerRig({ ...this.playerState, avatar });
    this.scene.add(this.playerRig.group);
  }

  public setTitlePanorama(enabled: boolean): void {
    this.titlePanorama = enabled;
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
  }

  public resize(): void {
    this.onResizeBound();
  }

  public cycleWeather(explicitWeather?: WeatherState): WeatherState {
    const next = explicitWeather ?? rollNextWeather(this.weather);
    this.applyWeatherState(next, true);
    return next;
  }

  private applyWeatherState(nextWeather: WeatherState, notify: boolean): void {
    this.weather = nextWeather;
    this.weatherEffect = rollWeatherStatusEffect(nextWeather);
    this.weatherTimer = 34 + Math.random() * 20;

    this.rainPoints.visible = nextWeather === 'Rain';
    this.fogPoints.visible = nextWeather === 'Fog';

    if (notify && !this.titlePanorama) {
      const effectSuffix = this.weatherEffect
        ? ` (${this.weatherEffect.label})`
        : '';
      this.callbacks.onNotify(
        `Weather shifted to ${nextWeather}${effectSuffix}`,
        nextWeather === 'Clear' ? 'info' : 'warn'
      );
    }
    this.emitHudSnapshot();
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
    this.companionPos.set(this.px + 2.1, this.py, this.pz + 1.4);
    this.companionRig?.group.position.copy(this.companionPos);
    this.activeZoneId = zoneId;
    this.callbacks.onZoneChanged(zoneId, z.name);
  }

  public triggerEmote(emote: EmoteId): void {
    this.activeEmote = emote;
    this.emoteTimer = 2.4;
    if (emote === 'cheer') {
      if (this.isGrounded) {
        this.vy = 5.4;
        this.isGrounded = false;
      }
      audioSynth.playGather();
    } else if (emote === 'meditate') {
      audioSynth.playSkillCast();
    } else {
      audioSynth.playCoin();
    }

    const labels: Record<EmoteId, string> = {
      cheer: 'Cheered joyfully!',
      salute: 'Rendered a Concord Salute.',
      meditate: 'Entered Aether Meditation.',
      beckon: 'Beckoned Spirit-Kin & companions!',
      warstance: 'Adopted Vanguard War Stance!',
    };
    this.callbacks.onNotify(labels[emote], 'info');
    this.emitHudSnapshot();
  }

  public spawnHitSplat(
    x: number,
    y: number,
    z: number,
    valueText: string,
    kind: HitSplatKind
  ): void {
    const sprite = createHitSplatSprite(valueText, kind);
    const scatterX = (Math.random() - 0.5) * 1.1;
    const scatterZ = (Math.random() - 0.5) * 1.1;
    sprite.position.set(x + scatterX, y + 1.9, z + scatterZ);
    this.scene.add(sprite);

    this.activeHitSplats.push({
      sprite,
      baseScaleX: sprite.scale.x,
      baseScaleY: sprite.scale.y,
      vx: scatterX * 0.45,
      vy: kind === 'crit' ? 2.8 : 2.15,
      vz: scatterZ * 0.45,
      age: 0,
      life: kind === 'crit' ? 1.25 : 0.95,
    });
  }

  public spawnPlayerHealSplat(amount: number): void {
    if (amount <= 0) return;
    this.spawnHitSplat(this.px, this.py, this.pz, `+${Math.round(amount)}`, 'heal');
  }

  public triggerJump(): void {
    if (!this.isGrounded) return;
    this.activeEmote = null;
    this.vy = 8.4;
    this.isGrounded = false;
    audioSynth.playJump();
  }

  public triggerDodge(): void {
    if (this.dodgeCooldown > 0 || this.playerState.stamina < 16) return;
    this.activeEmote = null;
    this.dodgeCooldown = 1.1;
    this.dodgeActiveTimer = 0.24;
    this.dodgeVelX = Math.sin(this.ry) * 18;
    this.dodgeVelZ = Math.cos(this.ry) * 18;
    audioSynth.playJump();
  }

  public triggerPrimaryAttack(): void {
    if (this.attackSwingTimer > 0) return;
    this.activeEmote = null;
    this.attackSwingTimer = 0.34;
    this.attackComboStep = (this.attackComboStep + 1) % 3;
    audioSynth.playSwing();

    const wpnAtk = ITEM_BY_ID[this.playerState.equipped.weaponId]?.stats?.attack || 10;
    const gearAtk = ITEM_BY_ID[this.playerState.equipped.gearId]?.stats?.attack || 0;
    const bonuses = getSkillBonusSummary(this.playerState);
    const totalAtk = wpnAtk + gearAtk + bonuses.attackBonus + this.playerState.level * 2;

    this.performMeleeHit(4.4, totalAtk, false);
  }

  public triggerSkillBurst(): void {
    if (this.skillBurstCooldown > 0) {
      this.callbacks.onNotify('Aether Surge recharging...', 'warn');
      return;
    }
    this.activeEmote = null;
    this.skillBurstCooldown = 3.6;
    this.attackSwingTimer = 0.44;
    this.surgeAnimTimer = 0.48;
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
    this.performMeleeHit(7.0, burstDamage, true);
  }

  public triggerThrowCapturePrism(): void {
    const prismCount =
      this.playerState.inventory.find((e) => e.itemId === 'item-binding-prism')?.quantity || 0;
    if (prismCount <= 0) {
      this.callbacks.onNotify(
        'Out of Meridian Binding Prisms! Craft more in Craft Web or buy at Meridian Outfitter.',
        'warn'
      );
      return;
    }

    let nearest: ActiveMonster | null = null;
    let bestDist = 14.5;
    for (const mon of this.monsters) {
      if (!mon.alive) continue;
      const d = Math.hypot(mon.x - this.px, mon.z - this.pz);
      if (d < bestDist) {
        bestDist = d;
        nearest = mon;
      }
    }

    if (!nearest) {
      this.callbacks.onNotify('Move closer to a frontier beast to throw a Binding Prism!', 'warn');
      return;
    }

    if (this.callbacks.onConsumePrism && !this.callbacks.onConsumePrism()) {
      return;
    }

    this.activeEmote = null;
    this.prismThrowAnimTimer = 0.36;
    this.ry = Math.atan2(nearest.x - this.px, nearest.z - this.pz);
    audioSynth.playSkillCast();

    const mesh = createBindingPrismMesh();
    mesh.position.set(this.px, this.py + 1.4, this.pz);
    this.scene.add(mesh);

    this.activePrisms.push({
      mesh,
      startX: this.px,
      startY: this.py + 1.4,
      startZ: this.pz,
      targetMon: nearest,
      age: 0,
      duration: 0.38,
    });
  }

  private performMeleeHit(range: number, baseDamage: number, isAoE: boolean): void {
    let hitCount = 0;
    const volleyLv = this.playerState.skills.volley?.level || 1;
    const critChance = Math.min(0.45, 0.14 + volleyLv * 0.015);

    for (const mon of this.monsters) {
      if (!mon.alive) continue;
      const dist = Math.hypot(mon.x - this.px, mon.z - this.pz);
      if (dist > range + (mon.tpl.isBoss ? 1.4 : 0)) continue;

      const isCrit = Math.random() < critChance;
      const raw = baseDamage - mon.tpl.defense * 0.45 + (Math.random() * 5 - 2);
      const dmg = Math.max(4, Math.round(raw * (isCrit ? 1.65 : 1)));
      mon.hitFlash = 0.22;
      if (isAoE || isCrit) {
        mon.burnTimer = 3.2;
        mon.burnTickTimer = 1.0;
      }

      this.screenShake = Math.max(this.screenShake, isAoE ? 0.26 : isCrit ? 0.18 : 0.1);
      audioSynth.playHit();
      hitCount++;

      const splatKind: HitSplatKind = isCrit ? 'crit' : isAoE ? 'arcane' : 'melee';
      this.spawnHitSplat(mon.x, mon.y + mon.tpl.scale * 0.8, mon.z, `${dmg}`, splatKind);

      if (mon.tpl.isBoss && this.callbacks.onBossDamageNetwork) {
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

  private handleMonsterDefeated(mon: ActiveMonster, captured = false): void {
    mon.alive = false;
    mon.group.visible = false;
    mon.burnTimer = 0;
    mon.respawnTimer = mon.tpl.isBoss ? 45 : 16;

    if (captured) {
      this.callbacks.onGainXp(Math.round(mon.tpl.xpReward * 0.85), 'inspiration', 28);
      audioSynth.playLevelUp();
      return;
    }

    const bonuses = getSkillBonusSummary(this.playerState);
    const xp = Math.round(mon.tpl.xpReward * bonuses.xpMultiplier);
    const [minG, maxG] = mon.tpl.goldReward;
    const gold = Math.floor(minG + Math.random() * (maxG - minG + 1));

    this.callbacks.onGainXp(xp, 'vanguard', Math.round(xp * 0.45));
    this.callbacks.onGainGold(gold);
    this.callbacks.onMonsterKilled(mon.tpl);
    audioSynth.playCoin();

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

    for (const res of this.resources) {
      if (!res.available) continue;
      const d = Math.hypot(res.def.x - this.px, res.def.z - this.pz);
      if (d < 4.6) {
        res.available = false;
        res.group.visible = false;
        res.respawnTimer = 18;
        this.gatherAnimTimer = 0.45;

        const activeKin = this.playerState.companions?.find(
          (c) => c.uid === this.playerState.activeCompanionUid
        );
        const kinGatherBonus = activeKin?.role === 'gatherer' ? 0.35 : 0;
        const bonuses = getSkillBonusSummary(this.playerState);
        const qty = Math.random() < bonuses.gatherBonusChance + kinGatherBonus ? 2 : 1;
        this.callbacks.onLootItem(res.def.itemId, qty);
        this.callbacks.onGainXp(24, res.def.skillId, 34);
        if (activeKin) {
          this.callbacks.onCompanionAssist?.(activeKin.uid, 14);
        }
        this.spawnHitSplat(res.def.x, groundHeightAt(res.def.x, res.def.z), res.def.z, `+${qty}`, 'heal');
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

    for (const [id, active] of this.remotePeers.entries()) {
      if (!incomingIds.has(id) || id === selfId) {
        this.scene.remove(active.rig.group);
        this.remotePeers.delete(id);
      }
    }

    for (const peer of peers) {
      if (peer.id === selfId) continue;
      const existing = this.remotePeers.get(peer.id);
      if (!existing) {
        const rig = buildAvatarMesh(peer.avatar || {}, {
          name: peer.name,
          subtitle: `Lv ${peer.level} · ${peer.platform}`,
          accent: '#38bdf8',
          showHpBar: true,
        });
        rig.updateHpBar?.(100, 100, peer.name, `Lv ${peer.level} · ${peer.platform}`);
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
    const elapsedSec = now * 0.001;
    this.lastTickTime = now;
    this.fpsAvg = this.fpsAvg * 0.9 + (1 / dt) * 0.1;

    if (this.titlePanorama) {
      const t = now * 0.00018;
      this.camera.position.set(Math.cos(t) * 26, 12.5, Math.sin(t) * 26 - 2);
      this.camera.lookAt(0, 2.2, -4);
      this.renderer.render(this.scene, this.camera);
      this.scheduleNextFrame();
      return;
    }

    if (!this.paused) {
      this.updateWeather(dt, elapsedSec);
      this.updatePlayer(dt, elapsedSec);
      this.updateCompanion(dt, elapsedSec);
      this.updateMonsters(dt, elapsedSec);
      this.updatePrisms(dt);
      this.updateHitSplats(dt);
      this.updateResources(dt);
      this.updatePeers(dt, elapsedSec);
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
      const anim = this.activeEmote
        ? `emote:${this.activeEmote}`
        : this.attackSwingTimer > 0
          ? 'attack'
          : !this.isGrounded
            ? 'jump'
            : this.walkPhase > 0
              ? 'walk'
              : 'idle';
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

  private applyPoseForEmote(rig: CharacterRig, emote: EmoteId, elapsedSec: number): void {
    switch (emote) {
      case 'cheer': {
        rig.bodyGroup.position.y = Math.abs(Math.sin(elapsedSec * 7.5)) * 0.28;
        rig.leftArm.rotation.x = -2.7 + Math.sin(elapsedSec * 12) * 0.3;
        rig.rightArm.rotation.x = -2.7 - Math.sin(elapsedSec * 12) * 0.3;
        rig.torso.rotation.y = Math.sin(elapsedSec * 5) * 0.2;
        break;
      }
      case 'salute': {
        rig.bodyGroup.position.y = 0;
        rig.torso.rotation.x = 0.22;
        rig.head.rotation.x = 0.18;
        rig.rightArm.rotation.x = -1.75;
        rig.rightArm.rotation.z = -0.65;
        rig.leftArm.rotation.x = 0.15;
        break;
      }
      case 'meditate': {
        rig.bodyGroup.position.y = 0.42 + Math.sin(elapsedSec * 3.2) * 0.12;
        rig.leftLeg.rotation.x = -0.75;
        rig.rightLeg.rotation.x = -0.75;
        rig.leftArm.rotation.x = -0.55;
        rig.rightArm.rotation.x = -0.55;
        rig.head.rotation.x = -0.1;
        rig.auraRing.scale.setScalar(1.35 + Math.sin(elapsedSec * 5) * 0.18);
        break;
      }
      case 'beckon': {
        rig.leftArm.rotation.x = -2.1 + Math.sin(elapsedSec * 9) * 0.45;
        rig.rightArm.rotation.x = 0.1;
        rig.torso.rotation.y = 0.25;
        break;
      }
      case 'warstance': {
        rig.leftLeg.rotation.x = -0.32;
        rig.rightLeg.rotation.x = 0.34;
        rig.torso.rotation.x = 0.2;
        rig.torso.rotation.y = -0.35;
        rig.rightArm.rotation.x = -2.25;
        rig.leftArm.rotation.x = -0.95;
        rig.auraRing.scale.setScalar(1.25);
        break;
      }
    }
  }

  private updatePlayer(dt: number, elapsedSec: number): void {
    this.attackSwingTimer = Math.max(0, this.attackSwingTimer - dt);
    this.gatherAnimTimer = Math.max(0, this.gatherAnimTimer - dt);
    this.prismThrowAnimTimer = Math.max(0, this.prismThrowAnimTimer - dt);
    this.surgeAnimTimer = Math.max(0, this.surgeAnimTimer - dt);
    this.skillBurstCooldown = Math.max(0, this.skillBurstCooldown - dt);
    this.dodgeCooldown = Math.max(0, this.dodgeCooldown - dt);
    this.screenShake = Math.max(0, this.screenShake - dt * 1.4);

    if (this.emoteTimer > 0) {
      this.emoteTimer = Math.max(0, this.emoteTimer - dt);
      if (this.emoteTimer === 0) this.activeEmote = null;
    }

    if (this.burstRingLife > 0) {
      this.burstRingLife = Math.max(0, this.burstRingLife - dt);
      const progress = 1 - this.burstRingLife / 0.45;
      this.burstRing.scale.setScalar(1 + progress * 6.2);
      (this.burstRing.material as THREE.MeshBasicMaterial).opacity = (1 - progress) * 0.75;
      if (this.burstRingLife <= 0) this.burstRing.visible = false;
    }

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
      this.activeEmote = null;
      this.emoteTimer = 0;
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
      const weatherSpeedMult = this.weatherEffect?.moveSpeedMultiplier ?? 1;
      const moveSpeed = 9.2 * (bonuses.speedMultiplier + gearSpeed) * weatherSpeedMult;

      this.px += _moveDir.x * moveSpeed * dt;
      this.pz += _moveDir.z * moveSpeed * dt;

      const targetRy = Math.atan2(_moveDir.x, _moveDir.z);
      let diff = targetRy - this.ry;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.ry += diff * Math.min(1, dt * 12);
    }

    const distOrigin = Math.hypot(this.px, this.pz);
    if (distOrigin > 134) {
      const scale = 134 / distOrigin;
      this.px *= scale;
      this.pz *= scale;
    }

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

    // Reset expressive secondary rotations smoothly each frame
    this.playerRig.bodyGroup.rotation.y = THREE.MathUtils.damp(this.playerRig.bodyGroup.rotation.y, 0, 12, dt);
    this.playerRig.bodyGroup.rotation.x = THREE.MathUtils.damp(this.playerRig.bodyGroup.rotation.x, 0, 12, dt);
    this.playerRig.torso.rotation.x = THREE.MathUtils.damp(this.playerRig.torso.rotation.x, 0, 12, dt);
    this.playerRig.torso.rotation.y = THREE.MathUtils.damp(this.playerRig.torso.rotation.y, 0, 12, dt);
    this.playerRig.head.rotation.x = THREE.MathUtils.damp(this.playerRig.head.rotation.x, 0, 10, dt);
    this.playerRig.rightArm.rotation.z = THREE.MathUtils.damp(this.playerRig.rightArm.rotation.z, 0, 12, dt);
    this.playerRig.auraRing.scale.setScalar(1 + Math.sin(elapsedSec * 3.2) * 0.06);

    if (this.activeEmote && !moving) {
      this.applyPoseForEmote(this.playerRig, this.activeEmote, elapsedSec);
    } else if (this.surgeAnimTimer > 0) {
      const p = 1 - this.surgeAnimTimer / 0.48;
      this.playerRig.bodyGroup.position.y = Math.sin(p * Math.PI) * 0.9;
      this.playerRig.bodyGroup.rotation.y = p * Math.PI * 2;
      this.playerRig.leftArm.rotation.x = -2.4;
      this.playerRig.rightArm.rotation.x = -2.4;
    } else if (this.dodgeActiveTimer > 0) {
      this.playerRig.bodyGroup.rotation.x = 0.48;
      this.playerRig.bodyGroup.position.y = 0.25;
      this.playerRig.cloak.rotation.x = 0.85;
    } else if (this.prismThrowAnimTimer > 0) {
      const p = 1 - this.prismThrowAnimTimer / 0.36;
      this.playerRig.rightArm.rotation.x = -2.3 + p * 2.5;
      this.playerRig.torso.rotation.y = -0.35 + p * 0.7;
      this.playerRig.bodyGroup.position.y = 0;
    } else if (this.gatherAnimTimer > 0) {
      const p = 1 - this.gatherAnimTimer / 0.45;
      this.playerRig.torso.rotation.x = Math.sin(p * Math.PI) * 0.62;
      this.playerRig.leftArm.rotation.x = -Math.sin(p * Math.PI) * 0.9;
      this.playerRig.rightArm.rotation.x = -Math.sin(p * Math.PI) * 0.9;
      this.playerRig.bodyGroup.position.y = -Math.sin(p * Math.PI) * 0.22;
    } else if (!this.isGrounded) {
      this.playerRig.bodyGroup.position.y = 0;
      this.playerRig.leftLeg.rotation.x = -0.55;
      this.playerRig.rightLeg.rotation.x = 0.35;
      this.playerRig.leftArm.rotation.x = -0.9;
      this.playerRig.rightArm.rotation.x = -0.9;
      this.playerRig.cloak.rotation.x = 0.65;
    } else if (moving) {
      this.walkPhase += dt * 11;
      const swing = Math.sin(this.walkPhase) * 0.58;
      this.playerRig.bodyGroup.position.y = Math.abs(Math.cos(this.walkPhase)) * 0.08;
      this.playerRig.leftLeg.rotation.x = swing;
      this.playerRig.rightLeg.rotation.x = -swing;
      this.playerRig.leftArm.rotation.x = -swing * 0.65;
      this.playerRig.cloak.rotation.x = 0.25 + Math.abs(swing) * 0.18;
    } else {
      this.walkPhase = 0;
      // Subtle expressive idle breathing + weapon glint
      this.playerRig.bodyGroup.position.y = Math.sin(elapsedSec * 2.4) * 0.035;
      this.playerRig.leftLeg.rotation.x = THREE.MathUtils.damp(this.playerRig.leftLeg.rotation.x, 0, 10, dt);
      this.playerRig.rightLeg.rotation.x = THREE.MathUtils.damp(this.playerRig.rightLeg.rotation.x, 0, 10, dt);
      this.playerRig.leftArm.rotation.x = THREE.MathUtils.damp(
        this.playerRig.leftArm.rotation.x,
        Math.sin(elapsedSec * 2.4) * 0.06,
        10,
        dt
      );
      this.playerRig.cloak.rotation.x = THREE.MathUtils.damp(
        this.playerRig.cloak.rotation.x,
        0.12 + Math.sin(elapsedSec * 2.1) * 0.04,
        8,
        dt
      );
    }

    if (this.attackSwingTimer > 0 && this.surgeAnimTimer <= 0 && !this.activeEmote) {
      const p = 1 - this.attackSwingTimer / 0.34;
      if (this.attackComboStep === 0) {
        this.playerRig.rightArm.rotation.x = -Math.sin(p * Math.PI) * 2.1;
        this.playerRig.torso.rotation.y = (p - 0.5) * 0.75;
      } else if (this.attackComboStep === 1) {
        this.playerRig.rightArm.rotation.x = -1.3;
        this.playerRig.rightArm.rotation.z = (0.5 - p) * 2.2;
        this.playerRig.torso.rotation.y = (0.5 - p) * 0.85;
      } else {
        this.playerRig.rightArm.rotation.x = -2.6 + p * 2.8;
        this.playerRig.leftArm.rotation.x = -1.2 + p * 1.4;
        this.playerRig.torso.rotation.x = Math.sin(p * Math.PI) * 0.38;
      }
    } else if (!this.activeEmote && this.surgeAnimTimer <= 0 && this.prismThrowAnimTimer <= 0 && this.gatherAnimTimer <= 0) {
      this.playerRig.rightArm.rotation.x = THREE.MathUtils.damp(
        this.playerRig.rightArm.rotation.x,
        moving ? Math.sin(this.walkPhase) * 0.45 : Math.cos(elapsedSec * 2.4) * 0.06,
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

    const atmo = WEATHER_ATMOSPHERE[this.weather];
    _fogColorTarget.set(zone.fogColor);
    if (atmo.fogTintMix > 0) {
      _weatherTintColor.set(atmo.fogTintHex);
      _fogColorTarget.lerp(_weatherTintColor, atmo.fogTintMix);
    }
    _bgColorTarget.copy(_fogColorTarget);

    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.lerp(_fogColorTarget, dt * 2.2);
      this.scene.fog.density = THREE.MathUtils.damp(this.scene.fog.density, atmo.fogDensity, 2.2, dt);
    }
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.lerp(_bgColorTarget, dt * 2.2);
    }
    this.keyLight.intensity = THREE.MathUtils.damp(this.keyLight.intensity, atmo.keyLightIntensity, 2.4, dt);
    this.hemiLight.intensity = THREE.MathUtils.damp(this.hemiLight.intensity, atmo.hemiLightIntensity, 2.4, dt);

    this.keyLight.position.set(this.px + 28, this.py + 42, this.pz + 24);
    this.keyLight.target.position.set(this.px, this.py, this.pz);
  }

  private updateCompanion(dt: number, elapsedSec: number): void {
    const activeKin = this.playerState.companions?.find(
      (c) => c.uid === this.playerState.activeCompanionUid
    );
    if (!this.companionRig || !activeKin) return;

    this.companionActionCooldown = Math.max(0, this.companionActionCooldown - dt);
    this.companionLungeTimer = Math.max(0, this.companionLungeTimer - dt);

    // Wing flap & orbiting halo animations
    const flapSpeed = this.activeEmote === 'cheer' ? 14 : 7.5;
    const flap = Math.sin(elapsedSec * flapSpeed) * 0.42;
    this.companionRig.leftWing.rotation.z = flap;
    this.companionRig.rightWing.rotation.z = -flap;
    this.companionRig.haloRing.rotation.z += dt * 2.2;
    this.companionRig.bodyGroup.position.y =
      Math.sin(elapsedSec * 3.8) * 0.14 +
      (this.activeEmote === 'cheer' ? Math.abs(Math.sin(elapsedSec * 7.5)) * 0.32 : 0);

    // Follow offset beside player
    const desiredX = this.px + Math.cos(this.ry + 0.5) * 2.35;
    const desiredZ = this.pz - Math.sin(this.ry + 0.5) * 2.35;

    if (this.companionLungeTimer > 0) {
      this.companionPos.x = THREE.MathUtils.damp(this.companionPos.x, this.companionLungeTarget.x, 16, dt);
      this.companionPos.z = THREE.MathUtils.damp(this.companionPos.z, this.companionLungeTarget.z, 16, dt);
    } else {
      this.companionPos.x = THREE.MathUtils.damp(this.companionPos.x, desiredX, 5.2, dt);
      this.companionPos.z = THREE.MathUtils.damp(this.companionPos.z, desiredZ, 5.2, dt);
    }

    this.companionPos.y = groundHeightAt(this.companionPos.x, this.companionPos.z);
    this.companionRig.group.position.copy(this.companionPos);

    const dxLook =
      (this.companionLungeTimer > 0 ? this.companionLungeTarget.x : desiredX) - this.companionPos.x;
    const dzLook =
      (this.companionLungeTimer > 0 ? this.companionLungeTarget.z : desiredZ) - this.companionPos.z;
    if (Math.hypot(dxLook, dzLook) > 0.15) {
      this.companionRy = Math.atan2(dxLook, dzLook);
    } else {
      this.companionRy = this.ry;
    }
    this.companionRig.group.rotation.y = this.companionRy;

    // Companion Combat / Mending Assist AI
    if (this.companionActionCooldown <= 0) {
      // Mender heals player when injured
      if (activeKin.role === 'mender' && this.playerState.hp < this.playerState.maxHp * 0.88) {
        this.companionActionCooldown = 4.2;
        const healAmt = Math.round(14 + activeKin.level * 2.5);
        this.callbacks.onCompanionAssist?.(activeKin.uid, 12, healAmt);
        this.spawnPlayerHealSplat(healAmt);
        audioSynth.playGather();
        return;
      }

      // Vanguard / Gatherer assists against nearest alive monster in range
      if (this.activeZoneId !== 'sunhaven') {
        let targetMon: ActiveMonster | null = null;
        let bestDist = 11.5;
        for (const mon of this.monsters) {
          if (!mon.alive) continue;
          const d = Math.hypot(mon.x - this.px, mon.z - this.pz);
          if (d < bestDist) {
            bestDist = d;
            targetMon = mon;
          }
        }

        if (targetMon) {
          this.companionActionCooldown = activeKin.role === 'vanguard' ? 2.1 : 2.9;
          this.companionLungeTimer = 0.28;
          this.companionLungeTarget.set(targetMon.x, targetMon.y, targetMon.z);

          const dmg = Math.max(5, Math.round(activeKin.attack + activeKin.level * 1.6 - targetMon.tpl.defense * 0.25));
          targetMon.hitFlash = 0.18;
          targetMon.hp = Math.max(0, targetMon.hp - dmg);
          targetMon.updateHpLabel(targetMon.hp, targetMon.maxHp);
          this.spawnHitSplat(
            targetMon.x,
            targetMon.y + targetMon.tpl.scale * 0.9,
            targetMon.z,
            `${dmg}`,
            'companion'
          );

          if (targetMon.tpl.isBoss && this.callbacks.onBossDamageNetwork) {
            this.callbacks.onBossDamageNetwork(targetMon.tpl.id, dmg);
          }

          this.callbacks.onCompanionAssist?.(activeKin.uid, 16);
          if (targetMon.hp <= 0 && targetMon.alive) {
            this.handleMonsterDefeated(targetMon);
          }
        }
      }
    }
  }

  private updatePrisms(dt: number): void {
    for (let i = this.activePrisms.length - 1; i >= 0; i--) {
      const p = this.activePrisms[i];
      p.age += dt;
      const t = Math.min(1, p.age / p.duration);
      const tx = p.targetMon.x;
      const ty = p.targetMon.y + p.targetMon.tpl.scale * 0.9;
      const tz = p.targetMon.z;

      p.mesh.position.set(
        THREE.MathUtils.lerp(p.startX, tx, t),
        THREE.MathUtils.lerp(p.startY, ty, t) + Math.sin(t * Math.PI) * 1.9,
        THREE.MathUtils.lerp(p.startZ, tz, t)
      );
      p.mesh.rotation.y += dt * 14;
      p.mesh.rotation.x += dt * 9;

      if (t >= 1) {
        this.scene.remove(p.mesh);
        p.mesh.traverse((o) => {
          if (o instanceof THREE.Mesh) {
            o.geometry.dispose();
            (o.material as THREE.Material).dispose();
          }
        });
        this.activePrisms.splice(i, 1);

        const mon = p.targetMon;
        if (!mon.alive) continue;

        const chance = computeCaptureChance(mon.hp, mon.maxHp, mon.tpl.isBoss);
        const caught = Math.random() <= chance;

        if (caught) {
          this.burstRingLife = 0.45;
          this.burstRing.visible = true;
          this.burstRing.position.set(mon.x, mon.y + 0.25, mon.z);
          this.burstRing.scale.setScalar(1);
          (this.burstRing.material as THREE.MeshBasicMaterial).color.set('#10b981');

          this.spawnHitSplat(mon.x, mon.y + 1.2, mon.z, 'TAMED!', 'companion');
          this.handleMonsterDefeated(mon, true);
          this.callbacks.onCaptureCompanion?.(mon.tpl);
        } else {
          mon.hitFlash = 0.25;
          this.spawnHitSplat(mon.x, mon.y + 1.1, mon.z, 'RESIST', 'status');
          this.callbacks.onNotify(
            `${mon.tpl.name} broke free! (${Math.round(chance * 100)}% chance — weaken it further!)`,
            'warn'
          );
        }
      }
    }
  }

  private updateHitSplats(dt: number): void {
    for (let i = this.activeHitSplats.length - 1; i >= 0; i--) {
      const hs = this.activeHitSplats[i];
      hs.age += dt;
      const p = hs.age / hs.life;

      hs.sprite.position.x += hs.vx * dt;
      hs.sprite.position.y += hs.vy * dt * Math.max(0.2, 1 - p * 0.7);
      hs.sprite.position.z += hs.vz * dt;

      const pop = p < 0.16 ? 0.65 + (p / 0.16) * 0.55 : 1.2 - p * 0.22;
      hs.sprite.scale.set(hs.baseScaleX * pop, hs.baseScaleY * pop, 1);
      (hs.sprite.material as THREE.SpriteMaterial).opacity =
        p < 0.65 ? 1 : Math.max(0, 1 - (p - 0.65) / 0.35);

      if (hs.age >= hs.life) {
        this.scene.remove(hs.sprite);
        const mat = hs.sprite.material as THREE.SpriteMaterial;
        mat.map?.dispose();
        mat.dispose();
        this.activeHitSplats.splice(i, 1);
      }
    }
  }

  private updateWeather(dt: number, elapsedSec: number): void {
    this.weatherTimer -= dt;
    if (this.weatherTimer <= 0) {
      this.applyWeatherState(rollNextWeather(this.weather), true);
    }

    if (this.weather === 'Rain') {
      const posAttr = this.rainPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = this.rainPositions;
      const minX = this.px - 24;
      const maxX = this.px + 24;
      const minY = this.py - 1.5;
      const maxY = this.py + 22.5;
      const minZ = this.pz - 24;
      const maxZ = this.pz + 24;

      for (let i = 0; i < arr.length; i += 3) {
        arr[i] -= 2.4 * dt;
        arr[i + 1] -= 23.0 * dt;
        arr[i + 2] += 1.1 * dt;

        if (arr[i + 1] < minY) {
          arr[i + 1] = maxY - Math.random() * 2;
          arr[i] = minX + Math.random() * 48;
          arr[i + 2] = minZ + Math.random() * 48;
        } else {
          if (arr[i] < minX) arr[i] += 48;
          else if (arr[i] > maxX) arr[i] -= 48;
          if (arr[i + 2] < minZ) arr[i + 2] += 48;
          else if (arr[i + 2] > maxZ) arr[i + 2] -= 48;
        }
      }
      posAttr.needsUpdate = true;
    } else if (this.weather === 'Fog') {
      const posAttr = this.fogPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = this.fogPositions;
      const minX = this.px - 28;
      const maxX = this.px + 28;
      const minZ = this.pz - 28;
      const maxZ = this.pz + 28;
      const driftX = Math.cos(elapsedSec * 0.25) * 1.4 * dt;
      const driftZ = Math.sin(elapsedSec * 0.2) * 1.1 * dt;

      for (let i = 0; i < arr.length; i += 3) {
        arr[i] += driftX;
        arr[i + 2] += driftZ;
        if (arr[i] < minX) arr[i] += 56;
        else if (arr[i] > maxX) arr[i] -= 56;
        if (arr[i + 2] < minZ) arr[i + 2] += 56;
        else if (arr[i + 2] > maxZ) arr[i + 2] -= 56;
        arr[i + 1] = this.py + 1.2 + ((i * 0.37) % 5.5);
      }
      posAttr.needsUpdate = true;
    }
  }

  private updateMonsters(dt: number, elapsedSec: number): void {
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
      mon.lungeTimer = Math.max(0, mon.lungeTimer - dt);

      // Periodic status DoT ticks from Surge/Crit Resonance
      if (mon.burnTimer > 0) {
        mon.burnTimer = Math.max(0, mon.burnTimer - dt);
        mon.burnTickTimer -= dt;
        if (mon.burnTickTimer <= 0) {
          mon.burnTickTimer = 1.0;
          const dotDmg = Math.max(3, Math.round(4 + this.playerState.level * 1.1));
          mon.hp = Math.max(0, mon.hp - dotDmg);
          mon.updateHpLabel(mon.hp, mon.maxHp);
          this.spawnHitSplat(mon.x, mon.y + mon.tpl.scale * 0.85, mon.z, `${dotDmg}`, 'status');
          if (mon.tpl.isBoss && this.callbacks.onBossDamageNetwork) {
            this.callbacks.onBossDamageNetwork(mon.tpl.id, dotDmg);
          }
          if (mon.hp <= 0 && mon.alive) {
            this.handleMonsterDefeated(mon);
            continue;
          }
        }
      }

      if (mon.hitFlash > 0) {
        mon.hitFlash -= dt;
        mon.group.scale.setScalar(1 + Math.sin(mon.hitFlash * 24) * 0.08);
      } else {
        mon.group.scale.setScalar(1);
      }

      const distPlayer = Math.hypot(this.px - mon.x, this.pz - mon.z);
      const distHome = Math.hypot(mon.x - mon.homeX, mon.z - mon.homeZ);
      let isMoving = false;

      if (!playerInSafeZone && distPlayer < mon.tpl.aggroRadius && distHome < mon.tpl.leashRadius) {
        if (distPlayer > 2.3) {
          isMoving = true;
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
          mon.lungeTimer = 0.25;
          const armDef = ITEM_BY_ID[this.playerState.equipped.armorId]?.stats?.defense || 4;
          const gearDef = ITEM_BY_ID[this.playerState.equipped.gearId]?.stats?.defense || 0;
          const bonuses = getSkillBonusSummary(this.playerState);
          const weatherDefDelta = this.weatherEffect?.defenseDelta ?? 0;
          const totalDef = armDef + gearDef + bonuses.defenseBonus + weatherDefDelta;
          const rawDmg = Math.max(2, Math.round(mon.tpl.attack - totalDef * 0.42));
          this.callbacks.onDamagePlayer(-rawDmg);
          this.spawnHitSplat(this.px, this.py + 1.1, this.pz, `-${rawDmg}`, 'damage');
          this.screenShake = Math.max(this.screenShake, 0.14);
        }
      } else if (distHome > 1.2) {
        isMoving = true;
        const dirX = (mon.homeX - mon.x) / distHome;
        const dirZ = (mon.homeZ - mon.z) / distHome;
        mon.x += dirX * mon.tpl.speed * 0.85 * dt;
        mon.z += dirZ * mon.tpl.speed * 0.85 * dt;
        mon.group.rotation.y = Math.atan2(dirX, dirZ);
      }

      // Expressive monster animations (idle breathing, limb stomp, lunge strike)
      if (mon.lungeTimer > 0) {
        const lp = Math.sin((1 - mon.lungeTimer / 0.25) * Math.PI);
        mon.bodyGroup.position.z = lp * 0.55;
        mon.bodyGroup.rotation.x = lp * 0.25;
      } else {
        mon.bodyGroup.position.z = THREE.MathUtils.damp(mon.bodyGroup.position.z, 0, 10, dt);
        mon.bodyGroup.rotation.x = THREE.MathUtils.damp(mon.bodyGroup.rotation.x, 0, 10, dt);
      }

      if (isMoving) {
        const stride = Math.sin(elapsedSec * 9.5) * 0.42;
        if (mon.limbs[0]) mon.limbs[0].rotation.x = stride;
        if (mon.limbs[1]) mon.limbs[1].rotation.x = -stride;
        mon.bodyGroup.position.y = Math.abs(Math.cos(elapsedSec * 9.5)) * 0.14 * mon.tpl.scale;
      } else {
        if (mon.limbs[0]) mon.limbs[0].rotation.x = THREE.MathUtils.damp(mon.limbs[0].rotation.x, 0, 8, dt);
        if (mon.limbs[1]) mon.limbs[1].rotation.x = THREE.MathUtils.damp(mon.limbs[1].rotation.x, 0, 8, dt);
        mon.bodyGroup.position.y = Math.sin(elapsedSec * 2.5 + mon.homeX) * 0.06 * mon.tpl.scale;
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

      peer.rig.bodyGroup.position.y = 0;
      peer.rig.torso.rotation.set(0, 0, 0);
      peer.rig.head.rotation.set(0, 0, 0);

      if (peer.anim.startsWith('emote:')) {
        const emoteId = peer.anim.slice(6) as EmoteId;
        this.applyPoseForEmote(peer.rig, emoteId, elapsedSec);
      } else if (dist > 0.08 || peer.anim === 'walk') {
        const swing = Math.sin(elapsedSec * 10) * 0.5;
        peer.rig.leftLeg.rotation.x = swing;
        peer.rig.rightLeg.rotation.x = -swing;
        peer.rig.leftArm.rotation.x = -swing * 0.55;
        peer.rig.rightArm.rotation.x = swing * 0.55;
      } else if (peer.anim === 'attack') {
        peer.rig.rightArm.rotation.x = -Math.abs(Math.sin(elapsedSec * 12)) * 1.9;
      } else {
        peer.rig.leftLeg.rotation.x = THREE.MathUtils.damp(peer.rig.leftLeg.rotation.x, 0, 8, dt);
        peer.rig.rightLeg.rotation.x = THREE.MathUtils.damp(peer.rig.rightLeg.rotation.x, 0, 8, dt);
        peer.rig.leftArm.rotation.x = THREE.MathUtils.damp(peer.rig.leftArm.rotation.x, 0, 8, dt);
        peer.rig.rightArm.rotation.x = THREE.MathUtils.damp(peer.rig.rightArm.rotation.x, 0, 8, dt);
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

    let nearbyBindableMonster: WorldHudSnapshot['nearbyBindableMonster'] = null;
    let bestMonDist = 14.5;
    for (const mon of this.monsters) {
      if (!mon.alive) continue;
      const d = Math.hypot(mon.x - this.px, mon.z - this.pz);
      if (d < bestMonDist) {
        bestMonDist = d;
        nearbyBindableMonster = {
          uid: mon.uid,
          name: mon.tpl.name,
          hpRatio: mon.hp / Math.max(1, mon.maxHp),
          level: mon.tpl.level,
        };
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

    const activeKin = this.playerState.companions?.find(
      (c) => c.uid === this.playerState.activeCompanionUid
    );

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
    if (activeKin) {
      entitiesForRadar.push({
        id: activeKin.uid,
        kind: 'companion',
        x: this.companionPos.x,
        z: this.companionPos.z,
        label: activeKin.name,
      });
    }

    const zone = ZONE_BY_ID[this.activeZoneId] || ZONE_BY_ID.sunhaven;
    const bindingPrisms =
      this.playerState.inventory.find((e) => e.itemId === 'item-binding-prism')?.quantity || 0;

    this.callbacks.onHudUpdate({
      hp: this.playerState.hp,
      maxHp: this.playerState.maxHp,
      stamina: this.playerState.stamina,
      maxStamina: this.playerState.maxStamina,
      zoneId: this.activeZoneId,
      zoneName: zone.name,
      weather: this.weather,
      weatherEffect: this.weatherEffect,
      fps: Math.round(this.fpsAvg),
      nearbyNpcId,
      nearbyNpcName,
      nearbyResourceId,
      nearbyResourceName,
      activeEmote: this.activeEmote,
      bindingPrisms,
      nearbyBindableMonster,
      activeCompanion: activeKin
        ? {
            uid: activeKin.uid,
            name: activeKin.name,
            level: activeKin.level,
            bondXp: activeKin.bondXp,
            hp: activeKin.hp,
            maxHp: activeKin.maxHp,
            role: activeKin.role,
            accentColor: activeKin.accentColor,
          }
        : null,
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
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.Sprite) {
        if ('geometry' in obj && obj.geometry) obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => {
            if ('map' in m && m.map instanceof THREE.Texture) m.map.dispose();
            m.dispose();
          });
        } else if (obj.material) {
          if ('map' in obj.material && obj.material.map instanceof THREE.Texture) {
            obj.material.map.dispose();
          }
          obj.material.dispose();
        }
      }
    });
    this.scene.environment?.dispose();
    this.renderer.dispose();
  }
}
