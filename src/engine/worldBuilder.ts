import * as THREE from 'three';
import { ZONES } from '../data/worldData';
import type {
  AvatarConfig,
  BuildingDef,
  CompanionKinState,
  HitSplatKind,
  MonsterTemplate,
  NpcDef,
  ResourceNodeDef,
  ZoneDef,
} from '../types/game';

export interface CharacterRig {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  torso: THREE.Mesh;
  head: THREE.Mesh;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  cloak: THREE.Mesh;
  weaponGroup: THREE.Group;
  auraRing: THREE.Mesh;
  badgeSprite?: THREE.Sprite;
  updateHpBar?: (hp: number, maxHp: number, title: string, subtitle?: string) => void;
}

const sharedShadowTexture = createContactShadowTexture();

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.58)');
    grad.addColorStop(0.6, 'rgba(0, 0, 0, 0.25)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createContactShadow(radius = 0.85): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: sharedShadowTexture,
    transparent: true,
    depthWrite: false,
    opacity: 0.85,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.03;
  return mesh;
}

export function createBillboardBadge(
  title: string,
  subtitle: string,
  accentHex = '#38bdf8'
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 88;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 320, 88);
    ctx.fillStyle = 'rgba(11, 17, 26, 0.84)';
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 2.5;
    roundRect(ctx, 8, 8, 304, 70, 12);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(title.slice(0, 22), 160, 38);

    ctx.fillStyle = accentHex;
    ctx.font = '600 15px "JetBrains Mono", monospace';
    ctx.fillText(subtitle.slice(0, 28), 160, 62);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.9, 0.8, 1);
  return sprite;
}

const HIT_SPLAT_PALETTE: Record<
  HitSplatKind,
  { bg: string; border: string; text: string; tag: string }
> = {
  melee: { bg: 'rgba(127, 29, 29, 0.94)', border: '#ef4444', text: '#fef2f2', tag: 'STRIKE' },
  crit: { bg: 'rgba(120, 53, 15, 0.96)', border: '#fbbf24', text: '#fef08a', tag: 'CRIT!' },
  arcane: { bg: 'rgba(59, 7, 100, 0.94)', border: '#38bdf8', text: '#e0f2fe', tag: 'SURGE' },
  companion: { bg: 'rgba(6, 78, 59, 0.94)', border: '#10b981', text: '#d1fae5', tag: 'KIN' },
  status: { bg: 'rgba(54, 83, 20, 0.94)', border: '#a3e635', text: '#ecfccb', tag: 'STATUS' },
  heal: { bg: 'rgba(20, 83, 45, 0.94)', border: '#4ade80', text: '#dcfce7', tag: 'HEAL' },
  damage: { bg: 'rgba(136, 19, 55, 0.94)', border: '#fb7185', text: '#ffe4e6', tag: 'HIT' },
};

export function createHitSplatSprite(valueText: string, kind: HitSplatKind): THREE.Sprite {
  const palette = HIT_SPLAT_PALETTE[kind];
  const canvas = document.createElement('canvas');
  canvas.width = 200;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 200, 96);

    // Shield / burst backdrop
    ctx.fillStyle = palette.bg;
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = kind === 'crit' ? 5 : 3.5;
    roundRect(ctx, 14, 12, 172, 72, kind === 'crit' ? 18 : 14);
    ctx.fill();
    ctx.stroke();

    // Top combat style tag
    ctx.textAlign = 'center';
    ctx.fillStyle = palette.border;
    ctx.font = '800 16px "JetBrains Mono", monospace';
    ctx.fillText(palette.tag, 100, 34);

    // Bold impact number / text
    ctx.fillStyle = palette.text;
    ctx.font = kind === 'crit' ? '900 34px "Plus Jakarta Sans", sans-serif' : '800 30px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(valueText.slice(0, 10), 100, 70);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  const scaleMult = kind === 'crit' ? 1.25 : 1.0;
  sprite.scale.set(2.15 * scaleMult, 1.02 * scaleMult, 1);
  sprite.renderOrder = 15;
  return sprite;
}

export function createBindingPrismMesh(): THREE.Group {
  const g = new THREE.Group();
  const outer = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.28, 0),
    new THREE.MeshPhysicalMaterial({
      color: '#38bdf8',
      emissive: '#0284c7',
      emissiveIntensity: 0.9,
      roughness: 0.1,
      metalness: 0.15,
      clearcoat: 1,
    })
  );
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.38, 0.045, 8, 24),
    new THREE.MeshBasicMaterial({ color: '#fbbf24' })
  );
  ring.rotation.x = Math.PI / 2;
  g.add(outer, ring);
  return g;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function groundHeightAt(x: number, z: number): number {
  const distOrigin = Math.hypot(x, z);
  // Keep Sunhaven Bastion safe plaza level and clean
  if (distOrigin < 33) return 0;

  const blend = THREE.MathUtils.smoothstep(distOrigin, 33, 46);
  const gentleWave = Math.sin(x * 0.055) * Math.cos(z * 0.055) * 1.45;
  const ridgeWave = Math.sin(x * 0.024 + 0.9) * Math.sin(z * 0.022 - 0.5) * 2.1;

  // Frostspire Ridge elevation
  const frostDist = Math.hypot(x + 82, z);
  const frostLift = frostDist < 54 ? (1 - frostDist / 54) * 3.4 : 0;

  // Siltstone mesa step
  const siltDist = Math.hypot(x - 82, z);
  const siltMesa = siltDist < 42 ? Math.round((1 - siltDist / 42) * 2) * 0.85 : 0;

  // Outer perimeter mountain rim beyond playable frontier
  const outerRim = distOrigin > 136 ? Math.pow((distOrigin - 136) * 0.14, 1.55) * 2.5 : 0;

  return (gentleWave + ridgeWave + frostLift + siltMesa) * blend + outerRim;
}

export function getZoneAtPosition(x: number, z: number): ZoneDef {
  let closest = ZONES[0];
  let bestDist = Infinity;
  for (const zDef of ZONES) {
    const d = Math.hypot(x - zDef.center[0], z - zDef.center[1]);
    if (d <= zDef.radius && d < bestDist) {
      bestDist = d;
      closest = zDef;
    }
  }
  if (bestDist === Infinity) {
    // Fallback to nearest zone
    for (const zDef of ZONES) {
      const d = Math.hypot(x - zDef.center[0], z - zDef.center[1]);
      if (d < bestDist) {
        bestDist = d;
        closest = zDef;
      }
    }
  }
  return closest;
}

function createTerrainTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#d4d4d8';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2400; i++) {
      const px = (i * 73) % 256;
      const py = (i * 137) % 256;
      const shade = 195 + ((i * 29) % 45);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(px, py, 2, 2);
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.06)';
    ctx.lineWidth = 1;
    for (let g = 0; g < 256; g += 32) {
      ctx.beginPath();
      ctx.moveTo(g, 0);
      ctx.lineTo(g, 256);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, g);
      ctx.lineTo(256, g);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(38, 38);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function buildWorldEnvironment(scene: THREE.Scene, maxAnisotropy: number): void {
  // 1. Sculpted vertex-colored open-world terrain (360 x 360)
  const size = 360;
  const segs = 136;
  const terrainGeo = new THREE.PlaneGeometry(size, size, segs, segs);
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);
  const cSunhaven = new THREE.Color('#47624f');
  const cRoad = new THREE.Color('#78716c');
  const cCanopy = new THREE.Color('#234c36');
  const cSilt = new THREE.Color('#8c4a32');
  const cFrost = new THREE.Color('#64829e');
  const cVoid = new THREE.Color('#342552');
  const cRim = new THREE.Color('#1e293b');
  const workColor = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    const vy = groundHeightAt(vx, vz);
    posAttr.setY(i, vy);

    const distOrigin = Math.hypot(vx, vz);
    if (distOrigin > 138) {
      workColor.copy(cRim);
    } else if (distOrigin < 33) {
      // Sunhaven stone plaza & meridian cross-roads
      const onPath = Math.abs(vx) < 3.4 || Math.abs(vz) < 3.4 || distOrigin < 10;
      workColor.copy(onPath ? cRoad : cSunhaven);
    } else {
      const zone = getZoneAtPosition(vx, vz);
      if (zone.id === 'canopy') workColor.copy(cCanopy);
      else if (zone.id === 'siltstone') workColor.copy(cSilt);
      else if (zone.id === 'frostspire') workColor.copy(cFrost);
      else if (zone.id === 'voidrift') workColor.copy(cVoid);
      else workColor.copy(cSunhaven);

      // Subtle elevation & path tinting
      const onRoad = (Math.abs(vx) < 2.8 || Math.abs(vz) < 2.8) && distOrigin < 110;
      if (onRoad) workColor.lerp(cRoad, 0.55);
      const noise = ((Math.sin(vx * 0.27) + Math.cos(vz * 0.23)) * 0.5 + 0.5) * 0.14;
      workColor.offsetHSL(0, 0, noise - 0.06);
    }

    colors[i * 3] = workColor.r;
    colors[i * 3 + 1] = workColor.g;
    colors[i * 3 + 2] = workColor.b;
  }

  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: createTerrainTexture(maxAnisotropy),
    roughness: 0.88,
    metalness: 0.04,
  });
  const terrain = new THREE.Mesh(terrainGeo, terrainMat);
  terrain.receiveShadow = true;
  scene.add(terrain);

  // 2. Sunhaven Central Meridian Fountain / Beacon Monument (Composite 6-part Group)
  const monument = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.72, metalness: 0.15 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.28, metalness: 0.85 });
  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: '#38bdf8',
    emissive: '#0284c7',
    emissiveIntensity: 0.55,
    roughness: 0.15,
    metalness: 0.1,
    clearcoat: 1.0,
  });

  const plinth1 = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.9, 0.45, 8), baseMat);
  plinth1.position.y = 0.225;
  plinth1.receiveShadow = true;
  monument.add(plinth1);

  const plinth2 = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.3, 0.55, 8), baseMat);
  plinth2.position.y = 0.72;
  monument.add(plinth2);

  const goldRing = new THREE.Mesh(new THREE.TorusGeometry(2.9, 0.12, 10, 32), trimMat);
  goldRing.rotation.x = Math.PI / 2;
  goldRing.position.y = 1.02;
  monument.add(goldRing);

  const obelisk = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), crystalMat);
  obelisk.position.y = 2.65;
  obelisk.scale.set(0.75, 1.55, 0.75);
  obelisk.castShadow = true;
  monument.add(obelisk);

  // 4 cardinal meridian pillars
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2 + Math.PI / 4;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 2.5, 6), baseMat);
    col.position.set(Math.cos(ang) * 3.6, 1.25, Math.sin(ang) * 3.6);
    col.castShadow = true;
    monument.add(col);
  }
  monument.position.set(0, 0, -2);
  scene.add(monument);

  // 3. Instanced Biome Trees & Rocks for rich outdoor scenery
  const treeCount = 150;
  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.36, 2.2, 7);
  trunkGeo.translate(0, 1.1, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#5c4033', roughness: 0.9, metalness: 0.0 });
  const canopyGeo = new THREE.ConeGeometry(1.65, 3.6, 7);
  canopyGeo.translate(0, 3.4, 0);
  const canopyMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.78, metalness: 0.02 });

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, treeCount);
  trunks.castShadow = true;
  canopies.castShadow = true;
  canopies.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const instColor = new THREE.Color();
  let placedTrees = 0;
  let attempt = 0;

  while (placedTrees < treeCount && attempt < 1800) {
    attempt++;
    const angle = (attempt * 2.39996) % (Math.PI * 2);
    const radius = 38 + ((attempt * 19.7) % 94);
    const tx = Math.cos(angle) * radius;
    const tz = Math.sin(angle) * radius;
    if (Math.abs(tx) < 5 || Math.abs(tz) < 5) continue;

    const zone = getZoneAtPosition(tx, tz);
    if (zone.id === 'siltstone' && attempt % 3 !== 0) continue;

    const ty = groundHeightAt(tx, tz);
    const s = 0.82 + ((attempt * 13) % 38) / 100;
    dummy.position.set(tx, ty - 0.1, tz);
    dummy.rotation.set(0, angle, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();

    trunks.setMatrixAt(placedTrees, dummy.matrix);
    canopies.setMatrixAt(placedTrees, dummy.matrix);

    if (zone.id === 'canopy') instColor.set('#1f6f4a').offsetHSL(0, 0, ((attempt % 7) - 3) * 0.025);
    else if (zone.id === 'frostspire') instColor.set('#5b859e').offsetHSL(0, 0, ((attempt % 7) - 3) * 0.025);
    else if (zone.id === 'voidrift') instColor.set('#4c1d95').offsetHSL(0, 0, ((attempt % 5) - 2) * 0.03);
    else instColor.set('#526b3d');

    canopies.setColorAt(placedTrees, instColor);
    placedTrees++;
  }
  trunks.count = placedTrees;
  canopies.count = placedTrees;
  trunks.instanceMatrix.needsUpdate = true;
  canopies.instanceMatrix.needsUpdate = true;
  if (canopies.instanceColor) canopies.instanceColor.needsUpdate = true;
  trunks.computeBoundingSphere();
  canopies.computeBoundingSphere();
  scene.add(trunks);
  scene.add(canopies);

  // Instanced Rocks & Boulders
  const rockCount = 120;
  const rockGeo = new THREE.DodecahedronGeometry(1.15, 0);
  rockGeo.translate(0, 0.55, 0);
  const rockMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.86, metalness: 0.08 });
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  rocks.castShadow = true;
  rocks.receiveShadow = true;

  let placedRocks = 0;
  for (let i = 0; i < rockCount; i++) {
    const ang = (i * 1.6180339 * Math.PI * 2) % (Math.PI * 2);
    const rad = 36 + ((i * 23.4) % 98);
    const rx = Math.cos(ang) * rad;
    const rz = Math.sin(ang) * rad;
    if (Math.abs(rx) < 4.5 || Math.abs(rz) < 4.5) continue;

    const ry = groundHeightAt(rx, rz);
    const sx = 0.75 + ((i * 7) % 10) * 0.14;
    const sy = 0.55 + ((i * 5) % 8) * 0.12;
    dummy.position.set(rx, ry - 0.15, rz);
    dummy.rotation.set((i % 5) * 0.12, ang, (i % 3) * 0.1);
    dummy.scale.set(sx, sy, sx * 0.9);
    dummy.updateMatrix();
    rocks.setMatrixAt(placedRocks, dummy.matrix);

    const z = getZoneAtPosition(rx, rz);
    if (z.id === 'siltstone') instColor.set('#9a4f35');
    else if (z.id === 'frostspire') instColor.set('#94a3b8');
    else if (z.id === 'voidrift') instColor.set('#3b275e');
    else instColor.set('#64748b');

    rocks.setColorAt(placedRocks, instColor);
    placedRocks++;
  }
  rocks.count = placedRocks;
  rocks.instanceMatrix.needsUpdate = true;
  if (rocks.instanceColor) rocks.instanceColor.needsUpdate = true;
  rocks.computeBoundingSphere();
  scene.add(rocks);
}

export function buildBuildingMesh(b: BuildingDef): THREE.Group {
  const group = new THREE.Group();
  const baseY = groundHeightAt(b.x, b.z);
  group.position.set(b.x, baseY, b.z);

  const wallMat = new THREE.MeshStandardMaterial({ color: b.wallColor, roughness: 0.78, metalness: 0.06 });
  const roofMat = new THREE.MeshStandardMaterial({ color: b.roofColor, roughness: 0.58, metalness: 0.18 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.45, metalness: 0.5 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: '#fde68a',
    emissive: '#f59e0b',
    emissiveIntensity: 0.9,
    roughness: 0.3,
  });

  // Stone Foundation
  const foundation = new THREE.Mesh(
    new THREE.BoxGeometry(b.width + 0.8, 0.5, b.depth + 0.8),
    trimMat
  );
  foundation.position.y = 0.25;
  foundation.receiveShadow = true;
  group.add(foundation);

  // Main Walls
  const walls = new THREE.Mesh(
    new THREE.BoxGeometry(b.width, b.height, b.depth),
    wallMat
  );
  walls.position.y = 0.5 + b.height / 2;
  walls.castShadow = true;
  walls.receiveShadow = true;
  group.add(walls);

  // Pitched Roof
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(Math.max(b.width, b.depth) * 0.78, b.height * 0.55, 4),
    roofMat
  );
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 0.5 + b.height + b.height * 0.26;
  roof.castShadow = true;
  group.add(roof);

  // Doorway Arch & Glowing Windows
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 2.6, 0.35),
    new THREE.MeshStandardMaterial({ color: '#3f2e21', roughness: 0.85 })
  );
  door.position.set(0, 1.8, b.depth / 2 + 0.05);
  group.add(door);

  const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.55, 0.45), glowMat);
  lantern.position.set(1.5, 2.7, b.depth / 2 + 0.25);
  group.add(lantern);

  const sign = createBillboardBadge(b.name, b.purpose.slice(0, 26), '#f59e0b');
  sign.position.set(0, b.height + b.height * 0.65 + 1.4, 0);
  group.add(sign);

  return group;
}

export function buildAvatarMesh(
  avatar: Partial<AvatarConfig>,
  label?: { name: string; subtitle: string; accent?: string; showHpBar?: boolean }
): CharacterRig {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const bodyScale =
    avatar.bodyType === 'vanguard'
      ? { w: 1.08, h: 1.02 }
      : avatar.bodyType === 'mystic'
        ? { w: 0.9, h: 1.0 }
        : avatar.bodyType === 'strider'
          ? { w: 0.94, h: 1.04 }
          : { w: 1.02, h: 0.98 };

  const skinMat = new THREE.MeshStandardMaterial({
    color: avatar.skinTone || '#e2b494',
    roughness: 0.65,
    metalness: 0.02,
  });
  const primaryMat = new THREE.MeshStandardMaterial({
    color: avatar.armorPrimary || '#2563eb',
    roughness: 0.36,
    metalness: 0.62,
  });
  const secondaryMat = new THREE.MeshStandardMaterial({
    color: avatar.armorSecondary || '#f59e0b',
    roughness: 0.25,
    metalness: 0.85,
  });
  const cloakMat = new THREE.MeshStandardMaterial({
    color: avatar.cloakColor || '#1e293b',
    roughness: 0.85,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: avatar.hairColor || '#3b2417',
    roughness: 0.72,
    metalness: 0.08,
  });
  const auraColor = avatar.auraColor || '#38bdf8';

  // Contact shadow remains grounded
  group.add(createContactShadow(0.75));

  // Aura ring at feet
  const auraGeo = new THREE.RingGeometry(0.45, 0.56, 24);
  auraGeo.rotateX(-Math.PI / 2);
  const auraMat = new THREE.MeshBasicMaterial({
    color: auraColor,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const auraRing = new THREE.Mesh(auraGeo, auraMat);
  auraRing.position.y = 0.04;
  group.add(auraRing);

  // Legs
  const legGeo = new THREE.BoxGeometry(0.24 * bodyScale.w, 0.68 * bodyScale.h, 0.24 * bodyScale.w);
  legGeo.translate(0, -0.34 * bodyScale.h, 0);
  const bootMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.7, metalness: 0.25 });

  const leftLeg = new THREE.Mesh(legGeo, bootMat);
  leftLeg.position.set(-0.18 * bodyScale.w, 0.68 * bodyScale.h, 0);
  leftLeg.castShadow = true;
  bodyGroup.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, bootMat);
  rightLeg.position.set(0.18 * bodyScale.w, 0.68 * bodyScale.h, 0);
  rightLeg.castShadow = true;
  bodyGroup.add(rightLeg);

  // Torso Armor + Trim Belt
  const torso = new THREE.Mesh(
    new THREE.BoxGeometry(0.64 * bodyScale.w, 0.74 * bodyScale.h, 0.36 * bodyScale.w),
    primaryMat
  );
  torso.position.y = 1.06 * bodyScale.h;
  torso.castShadow = true;
  bodyGroup.add(torso);

  const belt = new THREE.Mesh(
    new THREE.BoxGeometry(0.68 * bodyScale.w, 0.14, 0.4 * bodyScale.w),
    secondaryMat
  );
  belt.position.y = -0.3 * bodyScale.h;
  torso.add(belt);

  // Pauldrons attached to torso so chest twists move shoulders naturally
  for (const side of [-1, 1]) {
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.18 * bodyScale.w, 10, 8), secondaryMat);
    pauldron.position.set(side * 0.41 * bodyScale.w, 0.32 * bodyScale.h, 0);
    torso.add(pauldron);
  }

  // Cloak
  const cloak = new THREE.Mesh(new THREE.PlaneGeometry(0.58 * bodyScale.w, 0.92 * bodyScale.h), cloakMat);
  cloak.position.set(0, 0.92 * bodyScale.h, -0.22 * bodyScale.w);
  cloak.rotation.x = 0.12;
  bodyGroup.add(cloak);

  // Head & Hair
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), skinMat);
  head.position.y = 1.66 * bodyScale.h;
  head.castShadow = true;
  bodyGroup.add(head);

  if (avatar.hairStyle === 'crest') {
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.32, 6), hairMat);
    crest.position.set(0, 0.24, -0.02);
    crest.rotation.x = -0.25;
    head.add(crest);
  } else if (avatar.hairStyle === 'flowing') {
    const flow = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, 0.24), hairMat);
    flow.position.set(0, -0.1, -0.14);
    head.add(flow);
  } else if (avatar.hairStyle === 'braided') {
    const braid = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.05, 0.54, 6), hairMat);
    braid.position.set(0, -0.18, -0.22);
    braid.rotation.x = 0.2;
    head.add(braid);
  } else {
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.42, 8), cloakMat);
    hood.position.set(0, 0.12, -0.04);
    head.add(hood);
  }

  // Arms & Weapon
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.42 * bodyScale.w, 1.34 * bodyScale.h, 0);
  const leftArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.56, 0.18), primaryMat);
  leftArmMesh.position.y = -0.24;
  leftArm.add(leftArmMesh);
  bodyGroup.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.42 * bodyScale.w, 1.34 * bodyScale.h, 0);
  const rightArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.56, 0.18), primaryMat);
  rightArmMesh.position.y = -0.24;
  rightArm.add(rightArmMesh);

  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(0, -0.48, 0.14);
  weaponGroup.rotation.x = Math.PI / 2.2;

  const bladeMat = new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    roughness: 0.2,
    metalness: 0.9,
  });
  const energyMat = new THREE.MeshStandardMaterial({
    color: auraColor,
    emissive: auraColor,
    emissiveIntensity: 0.75,
    roughness: 0.2,
  });

  if (avatar.weaponStyle === 'aetherstaff') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.65, 8), secondaryMat);
    shaft.position.y = 0.45;
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), energyMat);
    orb.position.y = 1.32;
    weaponGroup.add(shaft, orb);
  } else if (avatar.weaponStyle === 'warhammer') {
    const haft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.3, 8), secondaryMat);
    haft.position.y = 0.45;
    const headBlock = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.26, 0.52), bladeMat);
    headBlock.position.y = 1.08;
    weaponGroup.add(haft, headBlock);
  } else if (avatar.weaponStyle === 'twinblades') {
    const dagger = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.85, 0.14), energyMat);
    dagger.position.y = 0.42;
    weaponGroup.add(dagger);
    const offDagger = dagger.clone();
    offDagger.position.set(0, -0.45, 0.2);
    offDagger.rotation.x = Math.PI / 2.2;
    leftArm.add(offDagger);
  } else {
    // greatsword
    const hilt = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.08), secondaryMat);
    hilt.position.y = 0.12;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.25, 0.16), bladeMat);
    blade.position.y = 0.76;
    weaponGroup.add(hilt, blade);
  }

  rightArm.add(weaponGroup);
  bodyGroup.add(rightArm);

  let badgeSprite: THREE.Sprite | undefined;
  let updateHpBar: CharacterRig['updateHpBar'];

  if (label) {
    badgeSprite = createBillboardBadge(label.name, label.subtitle, label.accent || '#38bdf8');
    badgeSprite.position.y = 2.52 * bodyScale.h;
    bodyGroup.add(badgeSprite);

    if (label.showHpBar) {
      updateHpBar = (hp: number, maxHp: number, title: string, subtitle?: string) => {
        const mat = badgeSprite!.material as THREE.SpriteMaterial;
        const tex = mat.map;
        if (!tex || !(tex.image instanceof HTMLCanvasElement)) return;
        const canvas = tex.image;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const accentHex = label.accent || '#38bdf8';
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = 'rgba(11, 17, 26, 0.88)';
        ctx.strokeStyle = accentHex;
        ctx.lineWidth = 2.5;
        roundRect(ctx, 8, 8, 304, 72, 12);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(title.slice(0, 20), 160, 32);

        const ratio = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(36, 40, 248, 11);
        ctx.fillStyle = ratio > 0.35 ? '#22c55e' : '#ef4444';
        ctx.fillRect(36, 40, Math.round(248 * ratio), 11);

        ctx.fillStyle = '#cbd5e1';
        ctx.font = '600 12px "JetBrains Mono", monospace';
        const subText = subtitle ? `${subtitle} · ${Math.ceil(hp)}/${maxHp}` : `${Math.ceil(hp)}/${maxHp} HP`;
        ctx.fillText(subText.slice(0, 32), 160, 68);
        tex.needsUpdate = true;
      };
    }
  }

  return {
    group,
    bodyGroup,
    torso,
    head,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    cloak,
    weaponGroup,
    auraRing,
    badgeSprite,
    updateHpBar,
  };
}

export function buildNpcMesh(npc: NpcDef): THREE.Group {
  const rig = buildAvatarMesh(
    {
      bodyType: npc.hasShop ? 'artisan' : 'mystic',
      armorPrimary: npc.cloakColor,
      armorSecondary: npc.accentColor,
      cloakColor: npc.cloakColor,
      hairStyle: npc.hasShop ? 'braided' : 'hooded',
      weaponStyle: npc.hasShop ? 'warhammer' : 'aetherstaff',
      auraColor: npc.accentColor,
    },
    {
      name: npc.name,
      subtitle: npc.hasShop ? `${npc.role} · Shop` : npc.role,
      accent: npc.hasShop ? '#f59e0b' : '#34d399',
    }
  );
  const y = groundHeightAt(npc.x, npc.z);
  rig.group.position.set(npc.x, y, npc.z);
  return rig.group;
}

export function buildResourceNodeMesh(node: ResourceNodeDef): THREE.Group {
  const group = new THREE.Group();
  const y = groundHeightAt(node.x, node.z);
  group.position.set(node.x, y, node.z);

  const ringMat = new THREE.MeshBasicMaterial({
    color: node.color,
    transparent: true,
    opacity: 0.35,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.65, 0.8, 20), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  group.add(ring);

  const mat = new THREE.MeshStandardMaterial({
    color: node.color,
    emissive: node.color,
    emissiveIntensity: node.kind === 'crystal' ? 0.55 : 0.15,
    roughness: node.kind === 'ore' ? 0.35 : 0.65,
    metalness: node.kind === 'ore' ? 0.6 : 0.1,
  });

  if (node.kind === 'herb') {
    for (let i = 0; i < 4; i++) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.72, 5), mat);
      const a = (i * Math.PI) / 2;
      leaf.position.set(Math.cos(a) * 0.22, 0.32, Math.sin(a) * 0.22);
      leaf.rotation.z = Math.cos(a) * 0.35;
      group.add(leaf);
    }
  } else if (node.kind === 'timber') {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.4, 1.7, 7),
      new THREE.MeshStandardMaterial({ color: '#713f12', roughness: 0.9 })
    );
    trunk.position.y = 0.85;
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 0), mat);
    crown.position.y = 1.9;
    group.add(trunk, crown);
  } else {
    for (let i = 0; i < 3; i++) {
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.38 - i * 0.06, 0), mat);
      shard.position.set((i - 1) * 0.26, 0.45 + (i === 1 ? 0.25 : 0), (i % 2) * 0.15);
      shard.scale.set(0.75, 1.5, 0.75);
      group.add(shard);
    }
  }

  const badge = createBillboardBadge(node.name, `E · ${node.skillId}`, node.color);
  badge.position.y = 2.15;
  badge.scale.set(2.3, 0.62, 1);
  group.add(badge);

  return group;
}

export function buildMonsterMesh(tpl: MonsterTemplate): {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  core: THREE.Mesh;
  limbs: THREE.Mesh[];
  hpBadge: THREE.Sprite;
  updateHpLabel: (hp: number, maxHp: number) => void;
} {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const s = tpl.scale;

  group.add(createContactShadow(0.9 * s));

  const bodyMat = new THREE.MeshStandardMaterial({
    color: tpl.bodyColor,
    roughness: 0.62,
    metalness: 0.22,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: tpl.accentColor,
    emissive: tpl.accentColor,
    emissiveIntensity: tpl.isBoss ? 0.7 : 0.35,
    roughness: 0.28,
    metalness: 0.5,
  });

  const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68 * s, 0), bodyMat);
  torso.position.y = 0.95 * s;
  torso.castShadow = true;
  bodyGroup.add(torso);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.55 * s, 0.45 * s, 0.62 * s), bodyMat);
  head.position.set(0, 1.38 * s, 0.48 * s);
  head.castShadow = true;
  bodyGroup.add(head);

  const limbs: THREE.Mesh[] = [];
  // Horns / Crest & Limbs
  for (const side of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.12 * s, 0.56 * s, 5), accentMat);
    horn.position.set(side * 0.24 * s, 1.72 * s, 0.44 * s);
    horn.rotation.z = -side * 0.35;
    bodyGroup.add(horn);

    const limb = new THREE.Mesh(new THREE.BoxGeometry(0.24 * s, 0.7 * s, 0.24 * s), bodyMat);
    limb.position.set(side * 0.48 * s, 0.38 * s, 0);
    bodyGroup.add(limb);
    limbs.push(limb);
  }

  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.24 * s, 0), accentMat);
  core.position.set(0, 1.05 * s, 0.58 * s);
  bodyGroup.add(core);

  const hpBadge = createBillboardBadge(
    tpl.isBoss ? `★ ${tpl.name}` : tpl.name,
    `Lv ${tpl.level} · ${tpl.maxHp} HP`,
    tpl.isBoss ? '#f59e0b' : '#f87171'
  );
  hpBadge.position.y = 2.25 * s + 0.55;
  group.add(hpBadge);

  const updateHpLabel = (hp: number, maxHp: number) => {
    const mat = hpBadge.material as THREE.SpriteMaterial;
    const tex = mat.map;
    if (!tex || !(tex.image instanceof HTMLCanvasElement)) return;
    const canvas = tex.image;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const ratio = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
    const bindable = ratio > 0 && ratio <= 0.65;
    const accentHex = bindable ? '#38bdf8' : tpl.isBoss ? '#f59e0b' : '#f87171';

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(11, 17, 26, 0.90)';
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = bindable ? 3.5 : 2.5;
    roundRect(ctx, 8, 8, 304, 70, 12);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 19px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(tpl.isBoss ? `★ ${tpl.name}` : tpl.name, 160, 32);

    // HP bar inside sprite
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(34, 42, 252, 12);
    ctx.fillStyle = bindable ? '#38bdf8' : tpl.isBoss ? '#f59e0b' : '#ef4444';
    ctx.fillRect(34, 42, Math.round(252 * ratio), 12);

    ctx.fillStyle = bindable ? '#7dd3fc' : '#cbd5e1';
    ctx.font = '700 12px "JetBrains Mono", monospace';
    const labelText = bindable
      ? `Lv ${tpl.level} · ${Math.ceil(hp)}/${maxHp} [BIND (F)]`
      : `Lv ${tpl.level} · ${Math.ceil(hp)}/${maxHp}`;
    ctx.fillText(labelText, 160, 70);

    tex.needsUpdate = true;
  };

  updateHpLabel(tpl.maxHp, tpl.maxHp);

  return { group, bodyGroup, core, limbs, hpBadge, updateHpLabel };
}

export interface SpiritKinRig {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  haloRing: THREE.Mesh;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  updateHpLabel: (hp: number, maxHp: number, level: number, name: string) => void;
}

export function buildSpiritKinMesh(kin: CompanionKinState): SpiritKinRig {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const s = kin.scale || 0.72;
  group.add(createContactShadow(0.65 * s));

  const bodyMat = new THREE.MeshStandardMaterial({
    color: kin.bodyColor,
    roughness: 0.45,
    metalness: 0.18,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: kin.accentColor,
    emissive: kin.accentColor,
    emissiveIntensity: 0.65,
    roughness: 0.25,
    metalness: 0.45,
  });

  // Companion plump creature torso
  const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55 * s, 1), bodyMat);
  torso.position.y = 0.78 * s;
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Expressive head + twin eyes
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42 * s, 12, 10), bodyMat);
  head.position.set(0, 1.24 * s, 0.26 * s);
  head.castShadow = true;
  bodyGroup.add(head);

  const eyeMat = new THREE.MeshBasicMaterial({ color: '#fef08a' });
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.14 * s, 0.45 * s, 6), accentMat);
    ear.position.set(side * 0.26 * s, 1.62 * s, 0.22 * s);
    ear.rotation.z = -side * 0.42;
    bodyGroup.add(ear);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.065 * s, 8, 8), eyeMat);
    eye.position.set(side * 0.15 * s, 1.28 * s, 0.62 * s);
    bodyGroup.add(eye);
  }

  // Animated Side Wings / Fins
  const wingGeo = new THREE.BoxGeometry(0.52 * s, 0.14 * s, 0.34 * s);
  const leftWing = new THREE.Mesh(wingGeo, accentMat);
  leftWing.position.set(-0.62 * s, 0.96 * s, -0.08 * s);
  bodyGroup.add(leftWing);

  const rightWing = new THREE.Mesh(wingGeo, accentMat);
  rightWing.position.set(0.62 * s, 0.96 * s, -0.08 * s);
  bodyGroup.add(rightWing);

  // Orbiting Aether Bond Halo
  const haloRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.62 * s, 0.045, 8, 28),
    accentMat
  );
  haloRing.rotation.x = Math.PI / 2;
  haloRing.position.y = 0.9 * s;
  bodyGroup.add(haloRing);

  const badge = createBillboardBadge(
    `✦ ${kin.name}`,
    `Kin Lv ${kin.level} · ${kin.role.toUpperCase()}`,
    '#10b981'
  );
  badge.position.y = 2.1 * s + 0.4;
  badge.scale.set(2.55, 0.7, 1);
  group.add(badge);

  const updateHpLabel = (hp: number, maxHp: number, level: number, name: string) => {
    const mat = badge.material as THREE.SpriteMaterial;
    const tex = mat.map;
    if (!tex || !(tex.image instanceof HTMLCanvasElement)) return;
    const canvas = tex.image;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(6, 24, 20, 0.90)';
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2.5;
    roundRect(ctx, 8, 8, 304, 70, 12);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ecfdf5';
    ctx.font = '700 19px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`✦ ${name}`, 160, 32);

    const ratio = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
    ctx.fillStyle = '#064e3b';
    ctx.fillRect(36, 42, 248, 11);
    ctx.fillStyle = '#34d399';
    ctx.fillRect(36, 42, Math.round(248 * ratio), 11);

    ctx.fillStyle = '#a7f3d0';
    ctx.font = '600 12px "JetBrains Mono", monospace';
    ctx.fillText(`Kin Lv ${level} · ${Math.ceil(hp)}/${maxHp} · ${kin.role.toUpperCase()}`, 160, 69);

    tex.needsUpdate = true;
  };

  updateHpLabel(kin.hp, kin.maxHp, kin.level, kin.name);

  return { group, bodyGroup, haloRing, leftWing, rightWing, updateHpLabel };
}
