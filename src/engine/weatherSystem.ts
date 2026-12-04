import type { WeatherState, WeatherStatusEffect } from '../types/game';

export const WEATHER_STATES: WeatherState[] = ['Clear', 'Rain', 'Fog'];

export interface WeatherAtmosphereConfig {
  fogDensity: number;
  fogTintHex: string;
  fogTintMix: number;
  keyLightIntensity: number;
  hemiLightIntensity: number;
}

export const WEATHER_ATMOSPHERE: Record<WeatherState, WeatherAtmosphereConfig> = {
  Clear: {
    fogDensity: 0.0085,
    fogTintHex: '#ffffff',
    fogTintMix: 0,
    keyLightIntensity: 1.45,
    hemiLightIntensity: 0.72,
  },
  Rain: {
    fogDensity: 0.014,
    fogTintHex: '#23354d',
    fogTintMix: 0.45,
    keyLightIntensity: 0.96,
    hemiLightIntensity: 0.58,
  },
  Fog: {
    fogDensity: 0.0245,
    fogTintHex: '#73859c',
    fogTintMix: 0.55,
    keyLightIntensity: 0.88,
    hemiLightIntensity: 0.82,
  },
};

export function rollNextWeather(
  current: WeatherState,
  randomFn: () => number = Math.random
): WeatherState {
  const candidates = WEATHER_STATES.filter((w) => w !== current);
  const idx = Math.min(candidates.length - 1, Math.floor(randomFn() * candidates.length));
  return candidates[idx];
}

export function rollWeatherStatusEffect(
  weather: WeatherState,
  randomFn: () => number = Math.random
): WeatherStatusEffect | null {
  const roll = randomFn();
  if (weather === 'Clear') {
    if (roll < 0.6) {
      return {
        id: 'sunlit-vigor',
        label: 'Sunlit Vigor',
        description: '+25% Stamina recovery and +4% move speed under clear skies.',
        staminaRegenMultiplier: 1.25,
        moveSpeedMultiplier: 1.04,
        defenseDelta: 0,
      };
    }
    return null;
  }

  if (weather === 'Rain') {
    if (roll < 0.75) {
      return {
        id: 'rain-chill',
        label: 'Drenched Steps',
        description: '-6% move speed and -15% Stamina recovery in heavy downpour.',
        staminaRegenMultiplier: 0.85,
        moveSpeedMultiplier: 0.94,
        defenseDelta: 0,
      };
    }
    return null;
  }

  // Fog
  if (roll < 0.8) {
    return {
      id: 'mist-shroud',
      label: 'Mist Shroud',
      description: '+3 Defense from dense concealment, -4% move speed.',
      staminaRegenMultiplier: 1.0,
      moveSpeedMultiplier: 0.96,
      defenseDelta: 3,
    };
  }
  return null;
}
