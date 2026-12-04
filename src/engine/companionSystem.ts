import type {
  CompanionKinState,
  CompanionRole,
  MonsterTemplate,
} from '../types/game';

export const SPIRIT_KIN_NAMES: Record<string, { name: string; role: CompanionRole }> = {
  'mon-mossback': { name: 'Canopy Mosskin', role: 'gatherer' },
  'boss-ironbark': { name: 'Elder Ironbark Kin', role: 'vanguard' },
  'mon-sandclaw': { name: 'Ember Jackalkin', role: 'vanguard' },
  'boss-wyrm': { name: 'Siltstone Wyrmkin', role: 'vanguard' },
  'mon-glacier-wolf': { name: 'Frostmane Lynxkin', role: 'vanguard' },
  'boss-frostcrown': { name: 'Frostcrown Guardian', role: 'mender' },
  'mon-rift-wraith': { name: 'Riftweaver Kin', role: 'mender' },
  'boss-vaelkor': { name: 'Vaelkor Echo-Kin', role: 'vanguard' },
};

export function createStarterCompanion(): CompanionKinState {
  return {
    uid: 'kin-starter-emberkin',
    templateId: 'mon-mossback',
    name: 'Sunhaven Emberkin',
    zoneId: 'sunhaven',
    level: 2,
    bondXp: 0,
    hp: 140,
    maxHp: 140,
    attack: 14,
    bodyColor: '#0ea5e9',
    accentColor: '#fbbf24',
    scale: 0.72,
    role: 'vanguard',
    capturedAt: Date.now(),
  };
}

export function computeCaptureChance(hp: number, maxHp: number, isBoss: boolean): number {
  const ratio = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
  // High capture probability when weakened; guaranteed at <= 30% HP for regular beasts
  const base = isBoss ? 0.14 : 0.28;
  const weakenBonus = (1 - ratio) * (isBoss ? 0.56 : 0.92);
  return Math.max(0.08, Math.min(isBoss ? 0.72 : 1, base + weakenBonus));
}

export function createCompanionFromMonster(tpl: MonsterTemplate): CompanionKinState {
  const mapped = SPIRIT_KIN_NAMES[tpl.id];
  const role: CompanionRole = mapped?.role || (tpl.isBoss ? 'vanguard' : 'gatherer');
  const maxHp = Math.round(90 + tpl.level * 18 + (tpl.isBoss ? 120 : 0));
  const attack = Math.max(10, Math.round(tpl.attack * 0.78 + tpl.level * 0.6));

  return {
    uid: `kin-${tpl.id}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    templateId: tpl.id,
    name: mapped?.name || `${tpl.name} Kin`,
    zoneId: tpl.zoneId,
    level: tpl.level,
    bondXp: 0,
    hp: maxHp,
    maxHp,
    attack,
    bodyColor: tpl.bodyColor,
    accentColor: tpl.accentColor,
    scale: Math.min(1.05, Math.max(0.62, tpl.scale * (tpl.isBoss ? 0.36 : 0.66))),
    role,
    capturedAt: Date.now(),
  };
}

export function bondXpForNextLevel(level: number): number {
  return Math.floor(60 * Math.pow(Math.max(1, level), 1.25));
}

export function grantCompanionBondXp(
  kin: CompanionKinState,
  xpGain: number
): { updated: CompanionKinState; leveledUp: boolean } {
  let level = kin.level;
  let bondXp = kin.bondXp + xpGain;
  let leveledUp = false;
  let maxHp = kin.maxHp;
  let attack = kin.attack;

  while (bondXp >= bondXpForNextLevel(level)) {
    bondXp -= bondXpForNextLevel(level);
    level += 1;
    leveledUp = true;
    maxHp += 18;
    attack += 3;
  }

  return {
    leveledUp,
    updated: {
      ...kin,
      level,
      bondXp,
      maxHp,
      hp: leveledUp ? maxHp : Math.min(maxHp, kin.hp),
      attack,
    },
  };
}
