import { ITEM_BY_ID } from '../data/worldData';

export const DAILY_REWARD_LAST_DATE_KEY = 'elderglen_daily_reward_last_date';
export const DAILY_REWARD_STREAK_KEY = 'elderglen_daily_reward_streak';

export interface DailyRewardGrant {
  dateKey: string;
  streak: number;
  rewardKind: 'gold' | 'item';
  goldAmount: number;
  itemId?: string;
  itemName?: string;
  itemQty?: number;
  headline: string;
}

export function getLocalDateKey(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getPreviousDateKey(now: Date = new Date()): string {
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  return getLocalDateKey(yesterday);
}

export function getLastDailyRewardDate(): string | null {
  try {
    return localStorage.getItem(DAILY_REWARD_LAST_DATE_KEY);
  } catch {
    return null;
  }
}

export function canClaimDailyReward(now: Date = new Date()): boolean {
  const lastDate = getLastDailyRewardDate();
  return lastDate !== getLocalDateKey(now);
}

export function claimDailyLoginReward(
  now: Date = new Date(),
  randomFn: () => number = Math.random
): DailyRewardGrant | null {
  const todayKey = getLocalDateKey(now);
  try {
    const lastDate = localStorage.getItem(DAILY_REWARD_LAST_DATE_KEY);
    if (lastDate === todayKey) {
      return null;
    }

    const prevStreakRaw = Number(localStorage.getItem(DAILY_REWARD_STREAK_KEY) || '0');
    const prevStreak = Number.isFinite(prevStreakRaw) && prevStreakRaw > 0 ? prevStreakRaw : 0;
    const yesterdayKey = getPreviousDateKey(now);
    const nextStreak = lastDate === yesterdayKey ? prevStreak + 1 : 1;

    localStorage.setItem(DAILY_REWARD_LAST_DATE_KEY, todayKey);
    localStorage.setItem(DAILY_REWARD_STREAK_KEY, String(nextStreak));

    // Grant either a modest pouch of gold or a useful consumable item
    const grantGold = randomFn() < 0.5;
    if (grantGold) {
      const goldAmount = 30 + Math.min(40, (nextStreak - 1) * 5);
      return {
        dateKey: todayKey,
        streak: nextStreak,
        rewardKind: 'gold',
        goldAmount,
        headline: `+${goldAmount} Gold Pouch`,
      };
    }

    const roll = randomFn();
    const itemId =
      nextStreak >= 5 || roll > 0.85
        ? 'pot-greater-mend'
        : roll > 0.42
          ? 'pot-mend'
          : 'food-stew';
    const itemQty = itemId === 'pot-greater-mend' ? 1 : 2;
    const itemName = ITEM_BY_ID[itemId]?.name || 'Provision';

    return {
      dateKey: todayKey,
      streak: nextStreak,
      rewardKind: 'item',
      goldAmount: 0,
      itemId,
      itemName,
      itemQty,
      headline: `${itemQty}× ${itemName}`,
    };
  } catch {
    return null;
  }
}
