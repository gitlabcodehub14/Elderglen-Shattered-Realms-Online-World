import {
  WEATHER_ATMOSPHERE,
  WEATHER_STATES,
  rollNextWeather,
  rollWeatherStatusEffect,
} from '../weatherSystem';
import {
  DAILY_REWARD_LAST_DATE_KEY,
  DAILY_REWARD_STREAK_KEY,
  canClaimDailyReward,
  claimDailyLoginReward,
  getLocalDateKey,
} from '../dailyReward';

describe('weatherSystem', () => {
  it('cycles to a different valid weather state', () => {
    for (const current of WEATHER_STATES) {
      const next = rollNextWeather(current, () => 0.5);
      expect(WEATHER_STATES).toContain(next);
      expect(next).not.toBe(current);
    }
  });

  it('provides distinct atmospheric presets for Clear, Rain, and Fog', () => {
    expect(WEATHER_ATMOSPHERE.Clear.fogDensity).toBeLessThan(WEATHER_ATMOSPHERE.Rain.fogDensity);
    expect(WEATHER_ATMOSPHERE.Rain.fogDensity).toBeLessThan(WEATHER_ATMOSPHERE.Fog.fogDensity);
  });

  it('triggers minor status effects for Clear, Rain, and Fog when rolled', () => {
    const clearBuff = rollWeatherStatusEffect('Clear', () => 0.2);
    expect(clearBuff?.id).toBe('sunlit-vigor');
    expect(clearBuff?.staminaRegenMultiplier).toBeGreaterThan(1);

    const rainDebuff = rollWeatherStatusEffect('Rain', () => 0.2);
    expect(rainDebuff?.id).toBe('rain-chill');
    expect(rainDebuff?.moveSpeedMultiplier).toBeLessThan(1);

    const fogEffect = rollWeatherStatusEffect('Fog', () => 0.2);
    expect(fogEffect?.id).toBe('mist-shroud');
    expect(fogEffect?.defenseDelta).toBeGreaterThan(0);

    expect(rollWeatherStatusEffect('Clear', () => 0.95)).toBeNull();
  });
});

describe('dailyReward', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('grants gold or a consumable item once per day using localStorage', () => {
    const day1 = new Date(2026, 11, 3, 10, 0, 0);
    expect(canClaimDailyReward(day1)).toBe(true);

    const grantGold = claimDailyLoginReward(day1, () => 0.1);
    expect(grantGold).not.toBeNull();
    expect(grantGold?.rewardKind).toBe('gold');
    expect(grantGold?.goldAmount).toBeGreaterThan(0);
    expect(grantGold?.streak).toBe(1);
    expect(localStorage.getItem(DAILY_REWARD_LAST_DATE_KEY)).toBe(getLocalDateKey(day1));

    // Re-opening on the same calendar day should not grant again
    expect(canClaimDailyReward(day1)).toBe(false);
    expect(claimDailyLoginReward(day1, () => 0.1)).toBeNull();

    // Next consecutive day increments streak and can grant a consumable item
    const day2 = new Date(2026, 11, 4, 9, 0, 0);
    expect(canClaimDailyReward(day2)).toBe(true);
    const grantItem = claimDailyLoginReward(day2, () => 0.6);
    expect(grantItem).not.toBeNull();
    expect(grantItem?.rewardKind).toBe('item');
    expect(grantItem?.itemId).toBeTruthy();
    expect(grantItem?.itemQty).toBeGreaterThan(0);
    expect(grantItem?.streak).toBe(2);
    expect(localStorage.getItem(DAILY_REWARD_STREAK_KEY)).toBe('2');
  });
});
