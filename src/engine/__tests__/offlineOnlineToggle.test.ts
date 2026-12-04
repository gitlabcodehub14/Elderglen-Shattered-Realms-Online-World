import { createStarterPlayerState, NPCS } from '../../data/worldData';
import { generateNpcDialogue } from '../localStoryWeaver';

describe('Offline / Online Toggleable Mechanics', () => {
  it('routes NPC dialogue directly to Offline Story Weaver when onlineMode is false without network calls', async () => {
    const player = createStarterPlayerState({
      name: 'SoloTest',
      title: 'Wanderer',
      bodyType: 'vanguard',
      skinTone: '#e2b494',
      hairStyle: 'crest',
      hairColor: '#3b2417',
      armorPrimary: '#2563eb',
      armorSecondary: '#f59e0b',
      cloakColor: '#1e293b',
      weaponStyle: 'greatsword',
      auraColor: '#38bdf8',
    });

    player.settings.onlineMode = false;

    const originalFetch = global.fetch;
    const mockFetch = jest.fn();
    global.fetch = mockFetch as unknown as typeof fetch;

    try {
      const turn = await generateNpcDialogue(player, NPCS[0], 'Tell me about bosses');
      expect(mockFetch).not.toHaveBeenCalled();
      expect(turn.engineLabel).toContain('Offline Story Weaver');
      expect(turn.npcReply.length).toBeGreaterThan(10);
    } finally {
      global.fetch = originalFetch;
    }
  });

  it('defaults onlineMode to true on new characters', () => {
    const starter = createStarterPlayerState({
      name: 'OnlineTest',
      title: 'Explorer',
      bodyType: 'mystic',
      skinTone: '#e2b494',
      hairStyle: 'flowing',
      hairColor: '#111827',
      armorPrimary: '#10b981',
      armorSecondary: '#f59e0b',
      cloakColor: '#0f172a',
      weaponStyle: 'aetherstaff',
      auraColor: '#38bdf8',
    });

    expect(starter.settings.onlineMode).toBe(true);
  });
});
