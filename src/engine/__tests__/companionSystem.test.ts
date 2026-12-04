import { MONSTERS } from '../../data/worldData';
import {
  bondXpForNextLevel,
  computeCaptureChance,
  createCompanionFromMonster,
  createStarterCompanion,
  grantCompanionBondXp,
} from '../companionSystem';

describe('companionSystem (100% original Spirit-Kin mechanics)', () => {
  test('creates a starter Spirit-Kin companion with valid vitals', () => {
    const starter = createStarterCompanion();
    expect(starter.name).toBe('Sunhaven Emberkin');
    expect(starter.level).toBe(2);
    expect(starter.maxHp).toBeGreaterThan(100);
    expect(starter.role).toBe('vanguard');
  });

  test('computeCaptureChance scales upward as target monster HP weakens', () => {
    const fullHpChance = computeCaptureChance(100, 100, false);
    const lowHpChance = computeCaptureChance(20, 100, false);
    expect(lowHpChance).toBeGreaterThan(fullHpChance);
    expect(lowHpChance).toBe(1);

    const bossLowHp = computeCaptureChance(20, 100, true);
    expect(bossLowHp).toBeLessThanOrEqual(0.72);
    expect(bossLowHp).toBeGreaterThan(0.4);
  });

  test('createCompanionFromMonster transforms monsters into custom Spirit-Kin companions', () => {
    const mossback = MONSTERS.find((m) => m.id === 'mon-mossback')!;
    const kin = createCompanionFromMonster(mossback);
    expect(kin.name).toBe('Canopy Mosskin');
    expect(kin.role).toBe('gatherer');
    expect(kin.templateId).toBe(mossback.id);
    expect(kin.hp).toBe(kin.maxHp);
  });

  test('grantCompanionBondXp advances level, maxHp, and attack when threshold is reached', () => {
    const kin = createStarterCompanion();
    const threshold = bondXpForNextLevel(kin.level);
    const { updated, leveledUp } = grantCompanionBondXp(kin, threshold + 5);
    expect(leveledUp).toBe(true);
    expect(updated.level).toBe(kin.level + 1);
    expect(updated.maxHp).toBeGreaterThan(kin.maxHp);
    expect(updated.attack).toBeGreaterThan(kin.attack);
  });
});
