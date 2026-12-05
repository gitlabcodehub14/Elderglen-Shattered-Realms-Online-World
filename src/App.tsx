import { useCallback, useEffect, useRef, useState } from 'react';
import { AvatarStudio } from './components/AvatarStudio';
import { CharacterCodexModal } from './components/CharacterCodexModal';
import { DialogueModal } from './components/DialogueModal';
import { GameHUD } from './components/GameHUD';
import { DailyRewardModal } from './components/DailyRewardModal';
import { ShopModal } from './components/ShopModal';
import { TitleScreen } from './components/TitleScreen';
import { WebsiteNavbar, type WebsiteTab } from './components/website/WebsiteNavbar';
import { HomePage } from './components/website/HomePage';
import { DownloadsPage } from './components/website/DownloadsPage';
import { BiomesPage } from './components/website/BiomesPage';
import { RealmsPage } from './components/website/RealmsPage';
import { WebsiteFooter } from './components/website/WebsiteFooter';
import { BrowserSwipeCautionModal } from './components/BrowserSwipeCautionModal';
import { GameLoadingOverlay } from './components/GameLoadingOverlay';
import { RotateDeviceOverlay, isScreenClippedOrCutOff } from './components/RotateDeviceOverlay';
import { OfflineIndicator } from './components/PWAInstallBanner';
import {
  ITEM_BY_ID,
  NPCS,
  RECIPES,
  SHOP_BY_ID,
  createStarterPlayerState,
  xpForLevel,
  xpForSubSkill,
} from './data/worldData';
import { audioSynth } from './engine/audioSynth';
import {
  loadLocalPlayerState,
  saveLocalPlayerState,
} from './engine/cryptoSave';
import {
  claimDailyLoginReward,
  type DailyRewardGrant,
} from './engine/dailyReward';
import {
  createCompanionFromMonster,
  grantCompanionBondXp,
} from './engine/companionSystem';
import {
  createGuildInvite,
  createGuildRecord,
  removeGuildMember,
  storeItemInGuildVault,
  updateGuildMemberRole,
  withdrawItemFromGuildVault,
} from './engine/guildSystem';
import { getSkillBonusSummary } from './engine/localStoryWeaver';
import { WorldEngine } from './engine/WorldEngine';
import { OnlineWorldPlugin } from './plugins/onlineWorld/onlineWorldPlugin';
import type {
  AvatarConfig,
  ChatMessage,
  CompanionKinState,
  EmoteId,
  GuildInvite,
  GuildRole,
  GuildState,
  LocalAiSettings,
  MonsterTemplate,
  MultiplayerPeer,
  PlayerState,
  QuestDef,
  SubSkillId,
  WorldHudSnapshot,
  ZoneId,
} from './types/game';

type ScreenPhase = 'title' | 'avatar' | 'playing';

const INITIAL_HUD: WorldHudSnapshot = {
  hp: 166,
  maxHp: 166,
  stamina: 100,
  maxStamina: 100,
  zoneId: 'sunhaven',
  zoneName: 'Sunhaven Bastion',
  weather: 'Clear',
  weatherEffect: null,
  fps: 60,
  nearbyNpcId: null,
  nearbyNpcName: null,
  nearbyResourceId: null,
  nearbyResourceName: null,
  activeEmote: null,
  bindingPrisms: 6,
  nearbyBindableMonster: null,
  activeCompanion: null,
  activeBoss: null,
  playerPos: { x: 0, z: 4, ry: Math.PI },
  entitiesForRadar: [],
};

function computeMaxHp(p: PlayerState): number {
  const armHp = ITEM_BY_ID[p.equipped.armorId]?.stats?.maxHp || 0;
  const wpnHp = ITEM_BY_ID[p.equipped.weaponId]?.stats?.maxHp || 0;
  const gearHp = ITEM_BY_ID[p.equipped.gearId]?.stats?.maxHp || 0;
  const bonuses = getSkillBonusSummary(p);
  return 110 + p.level * 22 + armHp + wpnHp + gearHp + bonuses.maxHpBonus;
}

function computeMaxStamina(p: PlayerState): number {
  const bonuses = getSkillBonusSummary(p);
  return 96 + bonuses.maxStaminaBonus;
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<WorldEngine | null>(null);

  const [savedState] = useState<PlayerState | null>(() => loadLocalPlayerState());
  const [phase, setPhase] = useState<ScreenPhase>('title');
  const [player, setPlayer] = useState<PlayerState>(() =>
    savedState ||
    createStarterPlayerState({
      name: 'Kaelen Vance',
      title: 'Horizon Explorer',
      bodyType: 'vanguard',
      skinTone: '#e2b494',
      hairStyle: 'crest',
      hairColor: '#3b2417',
      armorPrimary: '#2563eb',
      armorSecondary: '#f59e0b',
      cloakColor: '#1e293b',
      weaponStyle: 'greatsword',
      auraColor: '#38bdf8',
    })
  );

  const playerRef = useRef(player);
  playerRef.current = player;

  const [hud, setHud] = useState<WorldHudSnapshot>(INITIAL_HUD);
  const hudRef = useRef(hud);
  hudRef.current = hud;
  const [dailyReward, setDailyReward] = useState<DailyRewardGrant | null>(null);
  const sessionDailyGrantRef = useRef<DailyRewardGrant | null>(null);
  const dailyCheckDoneRef = useRef(false);
  const [activeNpcId, setActiveNpcId] = useState<string | null>(null);
  const [activeShopId, setActiveShopId] = useState<string | null>(null);
  const [codexTab, setCodexTab] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<
    Array<{ id: string; text: string; tone: string }>
  >([]);

  // Elderglen: Shattered Realms —— Online World Add-on State
  const [roomId, setRoomId] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('room') || 'expanse-alpha';
  });
  const [isOnlineConnected, setIsOnlineConnected] = useState(false);
  const [peers, setPeers] = useState<MultiplayerPeer[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [pingMs, setPingMs] = useState<number | null>(null);
  const onlinePluginRef = useRef<OnlineWorldPlugin | null>(null);

  // Portal Website & Play Mode State
  const [appMode, setAppMode] = useState<'website' | 'game'>(() => {
    const hash = typeof window !== 'undefined' ? window.location.hash.toLowerCase() : '';
    const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    if (hash === '#play' || params?.get('play') === 'true') {
      return 'game';
    }
    return 'website';
  });

  const [websiteTab, setWebsiteTab] = useState<WebsiteTab>(() => {
    const hash = typeof window !== 'undefined' ? window.location.hash.toLowerCase() : '';
    if (hash === '#downloads') return 'downloads';
    if (hash === '#biomes') return 'biomes';
    if (hash === '#realms') return 'realms';
    return 'home';
  });

  const [showCautionModal, setShowCautionModal] = useState<boolean>(() => {
    const hash = typeof window !== 'undefined' ? window.location.hash.toLowerCase() : '';
    const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    return hash === '#play' || params?.get('play') === 'true';
  });

  const [isBootstrapping, setIsBootstrapping] = useState<boolean>(() => {
    const hash = typeof window !== 'undefined' ? window.location.hash.toLowerCase() : '';
    const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    return hash === '#play' || params?.get('play') === 'true';
  });
  const [bootstrapStage, setBootstrapStage] = useState<string>('Initializing WebGL Engine...');
  const [bootstrapProgress, setBootstrapProgress] = useState<number>(20);

  const [screenClipped, setScreenClipped] = useState<boolean>(() => isScreenClippedOrCutOff());
  const [rotationOverride, setRotationOverride] = useState<boolean>(false);
  const isRotationBlocked = screenClipped && !rotationOverride;

  // Monitor orientation and viewport size to detect screen clipping in real time
  useEffect(() => {
    const handleOrientationOrResize = () => {
      const clipped = isScreenClippedOrCutOff();
      setScreenClipped(clipped);
      if (!clipped) {
        setRotationOverride(false);
        if (engineRef.current && appMode === 'game') {
          engineRef.current.resize();
        }
      }
    };

    window.addEventListener('resize', handleOrientationOrResize, { passive: true });
    window.addEventListener('orientationchange', handleOrientationOrResize, { passive: true });
    const screenOrientation = window.screen?.orientation;
    if (screenOrientation && typeof screenOrientation.addEventListener === 'function') {
      screenOrientation.addEventListener('change', handleOrientationOrResize);
    }

    return () => {
      window.removeEventListener('resize', handleOrientationOrResize);
      window.removeEventListener('orientationchange', handleOrientationOrResize);
      if (screenOrientation && typeof screenOrientation.removeEventListener === 'function') {
        screenOrientation.removeEventListener('change', handleOrientationOrResize);
      }
    };
  }, [appMode]);

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.toLowerCase();
      if (hash === '#play') {
        setAppMode('game');
        setShowCautionModal(true);
        if (!engineRef.current) {
          setIsBootstrapping(true);
          setBootstrapStage('Initializing WebGL Engine...');
          setBootstrapProgress(20);
        }
      } else if (hash === '#downloads') {
        setAppMode('website');
        setWebsiteTab('downloads');
      } else if (hash === '#biomes') {
        setAppMode('website');
        setWebsiteTab('biomes');
      } else if (hash === '#realms') {
        setAppMode('website');
        setWebsiteTab('realms');
      } else if (hash === '#home' || hash === '' || hash === '#overview') {
        setAppMode('website');
        setWebsiteTab('home');
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handlePlayNow = useCallback((specificRoom?: string) => {
    if (specificRoom) {
      setRoomId(specificRoom);
      onlinePluginRef.current?.setRoom(specificRoom);
    }
    setAppMode('game');
    setShowCautionModal(true);
    if (!engineRef.current) {
      setIsBootstrapping(true);
      setBootstrapStage('Initializing WebGL Engine...');
      setBootstrapProgress(20);
    }
    window.location.hash = 'play';
  }, []);

  const handleExitToWebsite = useCallback((targetTab: WebsiteTab = 'home') => {
    setAppMode('website');
    setWebsiteTab(targetTab);
    window.location.hash = targetTab;
  }, []);

  const pushNotice = useCallback((text: string, tone: 'info' | 'loot' | 'warn' | 'epic' = 'info') => {
    const id = `${Date.now()}-${Math.random()}`;
    setNotifications((prev) => [...prev.slice(-4), { id, text, tone }]);
    window.setTimeout(() => {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    }, 3200);
  }, []);

  const handlePlayWithCompanion = useCallback(
    (companion: CompanionKinState) => {
      setPlayer((prev) => {
        const existing = prev.companions.find((c) => c.templateId === companion.templateId);
        const nextCompanions = existing ? prev.companions : [...prev.companions, companion];
        const updated: PlayerState = {
          ...prev,
          companions: nextCompanions,
          activeCompanionUid: existing ? existing.uid : companion.uid,
        };
        saveLocalPlayerState(updated);
        return updated;
      });
      pushNotice(`Spirit-Kin ready: ${companion.name}!`, 'epic');
      handlePlayNow();
    },
    [handlePlayNow, pushNotice]
  );

  const addItemToInventory = useCallback(
    (inv: PlayerState['inventory'], itemId: string, qty: number) => {
      const next = inv.map((e) => ({ ...e }));
      const found = next.find((e) => e.itemId === itemId);
      if (found) found.quantity += qty;
      else next.push({ itemId, quantity: qty });
      return next;
    },
    []
  );

  const applyGainXp = useCallback(
    (amount: number, skillId?: SubSkillId, skillXp = 0) => {
      setPlayer((prev) => {
        let level = prev.level;
        let xp = prev.xp + amount;
        let leveledUp = false;
        while (xp >= xpForLevel(level)) {
          xp -= xpForLevel(level);
          level++;
          leveledUp = true;
        }

        const skills = { ...prev.skills };
        if (skillId && skillXp > 0) {
          const cur = { ...(skills[skillId] || { level: 1, xp: 0 }) };
          cur.xp += skillXp;
          while (cur.xp >= xpForSubSkill(cur.level)) {
            cur.xp -= xpForSubSkill(cur.level);
            cur.level++;
          }
          skills[skillId] = cur;
        }

        const updated: PlayerState = { ...prev, level, xp, skills };
        updated.maxHp = computeMaxHp(updated);
        updated.maxStamina = computeMaxStamina(updated);
        if (leveledUp) {
          updated.hp = updated.maxHp;
          updated.stamina = updated.maxStamina;
          audioSynth.playLevelUp();
          pushNotice(`Level Up! Reached Explorer Level ${level}`, 'epic');
          onlinePluginRef.current?.sendAvatarUpdate(updated.avatar, updated.avatar.name, updated.level);
        }
        return updated;
      });
    },
    [pushNotice]
  );

  const applyLootItem = useCallback(
    (itemId: string, qty: number) => {
      setPlayer((prev) => {
        const inventory = addItemToInventory(prev.inventory, itemId, qty);
        const quests = prev.quests.map((q) => {
          if (
            q.status === 'active' &&
            q.objective.kind === 'gather' &&
            q.objective.targetId === itemId
          ) {
            const nextCount = Math.min(q.objective.requiredCount, q.objective.currentCount + qty);
            return {
              ...q,
              status: nextCount >= q.objective.requiredCount ? ('ready' as const) : ('active' as const),
              objective: { ...q.objective, currentCount: nextCount },
            };
          }
          return q;
        });
        return { ...prev, inventory, quests };
      });
    },
    [addItemToInventory]
  );

  const handleMonsterKilled = useCallback(
    (tpl: MonsterTemplate) => {
      setPlayer((prev) => {
        const bossesDefeated = { ...prev.story.bossesDefeated };
        if (tpl.isBoss) {
          bossesDefeated[tpl.id] = (bossesDefeated[tpl.id] || 0) + 1;
          pushNotice(`World Boss Vanquished: ${tpl.name}!`, 'epic');
        }
        const quests = prev.quests.map((q) => {
          if (
            q.status === 'active' &&
            (q.objective.kind === 'hunt' || q.objective.kind === 'boss') &&
            q.objective.targetId === tpl.id
          ) {
            const nextCount = Math.min(q.objective.requiredCount, q.objective.currentCount + 1);
            return {
              ...q,
              status: nextCount >= q.objective.requiredCount ? ('ready' as const) : ('active' as const),
              objective: { ...q.objective, currentCount: nextCount },
            };
          }
          return q;
        });
        return {
          ...prev,
          quests,
          story: { ...prev.story, bossesDefeated },
        };
      });
    },
    [pushNotice]
  );

  const handleDamagePlayer = useCallback(
    (hpDelta: number) => {
      setPlayer((prev) => {
        const nextHp = prev.hp + hpDelta;
        if (nextHp <= 0) {
          pushNotice('Defeated! Returned safely to Sunhaven Bastion wards.', 'warn');
          engineRef.current?.teleportToZone('sunhaven');
          return {
            ...prev,
            hp: Math.round(prev.maxHp * 0.8),
            stamina: prev.maxStamina,
            currentZone: 'sunhaven',
          };
        }
        return { ...prev, hp: Math.min(prev.maxHp, nextHp) };
      });
    },
    [pushNotice]
  );

  const handleConsumePrism = useCallback(() => {
    const qty = playerRef.current.inventory.find((e) => e.itemId === 'item-binding-prism')?.quantity || 0;
    if (qty <= 0) return false;
    setPlayer((prev) => ({
      ...prev,
      inventory: prev.inventory
        .map((e) => (e.itemId === 'item-binding-prism' ? { ...e, quantity: e.quantity - 1 } : e))
        .filter((e) => e.quantity > 0),
    }));
    return true;
  }, []);

  const handleCaptureCompanion = useCallback(
    (tpl: MonsterTemplate) => {
      const captured = createCompanionFromMonster(tpl);
      setPlayer((prev) => ({
        ...prev,
        companions: [...(prev.companions || []), captured],
        activeCompanionUid: captured.uid,
      }));
      pushNotice(`Tamed ${captured.name}! Deployed to fight beside you!`, 'epic');
    },
    [pushNotice]
  );

  const handleCompanionAssist = useCallback(
    (uid: string, bondXpGain: number, healAmount?: number) => {
      setPlayer((prev) => {
        let leveledName: string | null = null;
        let nextLevel = 1;
        const companions = (prev.companions || []).map((c) => {
          if (c.uid !== uid) return c;
          const res = grantCompanionBondXp(c, bondXpGain);
          if (res.leveledUp) {
            leveledName = res.updated.name;
            nextLevel = res.updated.level;
          }
          return res.updated;
        });
        if (leveledName) {
          pushNotice(`${leveledName} bonded to Kin Lv ${nextLevel}!`, 'epic');
        }
        return {
          ...prev,
          hp: healAmount ? Math.min(prev.maxHp, prev.hp + healAmount) : prev.hp,
          companions,
        };
      });
    },
    [pushNotice]
  );

  // Mount Three.js 3D/2.5D WorldEngine with progressive bootstrapping visual feedback
  useEffect(() => {
    if (appMode !== 'game') {
      if (engineRef.current) {
        engineRef.current.setPaused(true);
      }
      return;
    }

    // Automatically pause the loading process if the screen is clipped or cut off in portrait
    if (isRotationBlocked) {
      if (engineRef.current) {
        engineRef.current.setPaused(true);
      }
      setBootstrapStage('Loading Paused — Rotate Device to Landscape');
      return;
    }

    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    if (engineRef.current) {
      engineRef.current.setPaused(false);
      engineRef.current.resize();
      return;
    }

    let isCancelled = false;
    setIsBootstrapping(true);
    setBootstrapStage('Initializing WebGL Engine...');
    setBootstrapProgress(20);

    const t1 = window.setTimeout(() => {
      if (isCancelled) return;
      setBootstrapStage('Generating 3D Terrain & Shaders...');
      setBootstrapProgress(45);
    }, 90);

    const t2 = window.setTimeout(() => {
      if (isCancelled) return;
      const currentMount = canvasMountRef.current;
      if (!currentMount || engineRef.current) return;

      setBootstrapStage('Populating Biomes, Wildlife & NPCs...');
      setBootstrapProgress(70);

      const engine = new WorldEngine(currentMount, playerRef.current, {
        onHudUpdate: (snap) => setHud(snap),
        onGainXp: (amt, sk, sxp) => applyGainXp(amt, sk, sxp),
        onGainGold: (g) => setPlayer((p) => ({ ...p, gold: p.gold + g })),
        onLootItem: (id, qty) => applyLootItem(id, qty),
        onDamagePlayer: (d) => handleDamagePlayer(d),
        onMonsterKilled: (tpl) => handleMonsterKilled(tpl),
        onConsumePrism: handleConsumePrism,
        onCaptureCompanion: handleCaptureCompanion,
        onCompanionAssist: handleCompanionAssist,
        onZoneChanged: (zoneId, zoneName) => {
          setPlayer((prev) => {
            const discoveredZones = prev.story.discoveredZones.includes(zoneId)
              ? prev.story.discoveredZones
              : [...prev.story.discoveredZones, zoneId];
            return {
              ...prev,
              currentZone: zoneId,
              story: { ...prev.story, discoveredZones },
            };
          });
          pushNotice(`Entered ${zoneName}`, 'info');
        },
        onNotify: (msg, tone) => pushNotice(msg, tone),
        onBossDamageNetwork: (bossId, damage) => {
          onlinePluginRef.current?.sendBossDamage(bossId, damage);
        },
        onPositionBroadcast: (x, y, z, ry, anim, zone) => {
          playerRef.current.position = { x, y, z, ry };
          onlinePluginRef.current?.sendPosition(x, y, z, ry, anim, zone);
        },
      });

      engineRef.current = engine;
      engine.resize();

      setBootstrapStage('Synchronizing Realm Services...');
      setBootstrapProgress(92);

      const t3 = window.setTimeout(() => {
        if (isCancelled) return;
        setBootstrapStage('Realm Ready!');
        setBootstrapProgress(100);
        window.setTimeout(() => {
          if (!isCancelled) {
            setIsBootstrapping(false);
          }
        }, 280);
      }, 140);

      pendingT3 = t3;
    }, 200);

    let pendingT3: number | undefined;

    return () => {
      isCancelled = true;
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      if (pendingT3) window.clearTimeout(pendingT3);
      if (engineRef.current) {
        engineRef.current.dispose();
        engineRef.current = null;
      }
    };
  }, [
    appMode,
    isRotationBlocked,
    applyGainXp,
    applyLootItem,
    handleCaptureCompanion,
    handleCompanionAssist,
    handleConsumePrism,
    handleDamagePlayer,
    handleMonsterKilled,
    pushNotice,
  ]);

  useEffect(() => {
    engineRef.current?.syncPlayerState(player);
    onlinePluginRef.current?.updatePlayerState(player);
    if (phase === 'playing') {
      saveLocalPlayerState(player);
    }
  }, [player, phase]);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (appMode === 'website' || isRotationBlocked) {
      engine.setPaused(true);
      return;
    }
    engine.setPaused(false);
    engine.resize();
    engine.setTitlePanorama(phase === 'title');
    engine.setPaused(Boolean(activeNpcId || activeShopId || codexTab));
  }, [appMode, isRotationBlocked, phase, activeNpcId, activeShopId, codexTab]);

  useEffect(() => {
    if (phase !== 'playing') return;
    const timer = window.setInterval(() => {
      setPlayer((prev) => {
        const bonuses = getSkillBonusSummary(prev);
        const weatherStamMult = hudRef.current.weatherEffect?.staminaRegenMultiplier ?? 1;
        const stamGain = 5 * bonuses.speedMultiplier * weatherStamMult;
        const hpGain = prev.currentZone === 'sunhaven' ? 6 : 1;
        if (prev.hp >= prev.maxHp && prev.stamina >= prev.maxStamina) return prev;
        return {
          ...prev,
          hp: Math.min(prev.maxHp, prev.hp + hpGain),
          stamina: Math.min(prev.maxStamina, prev.stamina + stamGain),
        };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  // Daily login reward check (grants once per local calendar day on game open)
  useEffect(() => {
    if (appMode !== 'game' || showCautionModal || dailyCheckDoneRef.current) return;
    dailyCheckDoneRef.current = true;
    const grant = claimDailyLoginReward();
    if (!grant) return;

    sessionDailyGrantRef.current = grant;
    setDailyReward(grant);
    setPlayer((prev) => {
      const next: PlayerState = {
        ...prev,
        gold: prev.gold + grant.goldAmount,
        inventory:
          grant.rewardKind === 'item' && grant.itemId && grant.itemQty
            ? addItemToInventory(prev.inventory, grant.itemId, grant.itemQty)
            : prev.inventory,
      };
      if (savedState) {
        saveLocalPlayerState(next);
      }
      return next;
    });
    if (grant.rewardKind === 'gold') {
      audioSynth.playCoin();
    } else {
      audioSynth.playGather();
    }
    pushNotice(`Daily Login Reward: ${grant.headline}!`, 'loot');
  }, [appMode, showCautionModal, savedState, addItemToInventory, pushNotice]);

  const isOnlineEnabled = player.settings.onlineMode !== false;

  // Mount Elderglen: Shattered Realms —— Online World Plugin
  useEffect(() => {
    if (phase !== 'playing' || !isOnlineEnabled) {
      setIsOnlineConnected(false);
      setPeers([]);
      setPingMs(null);
      engineRef.current?.syncRemotePeers([], playerRef.current.id);
      return;
    }

    const plugin = new OnlineWorldPlugin(roomId, playerRef.current, {
      onConnectionChange: (connected) => {
        setIsOnlineConnected(connected);
        if (!connected) setPingMs(null);
      },
      onPeersUpdated: (updatedPeers) => {
        setPeers(updatedPeers);
        engineRef.current?.syncRemotePeers(updatedPeers, playerRef.current.id);
      },
      onBossStateUpdated: (bossId, hp, maxHp) => {
        engineRef.current?.syncBossStateFromNetwork(bossId, hp, maxHp);
      },
      onChatMessage: (chatMsg) => {
        setChatMessages((prev) => [...prev.slice(-35), chatMsg]);
      },
      onPingUpdate: (latency) => {
        setPingMs(latency);
      },
      onGuildUpdated: (guild: GuildState | null) => {
        setPlayer((prev) => {
          const updated: PlayerState = { ...prev, guild };
          saveLocalPlayerState(updated);
          return updated;
        });
      },
      onGuildInviteReceived: (invite: GuildInvite) => {
        setPlayer((prev) => {
          const existing = prev.pendingGuildInvites || [];
          if (existing.some((i) => i.id === invite.id || i.guildId === invite.guildId)) {
            return prev;
          }
          const updated: PlayerState = {
            ...prev,
            pendingGuildInvites: [invite, ...existing],
          };
          saveLocalPlayerState(updated);
          return updated;
        });
        pushNotice(`Guild Invite from [${invite.guildTag}] ${invite.guildName}!`, 'epic');
      },
      onGuildError: (errMsg: string) => {
        pushNotice(errMsg, 'warn');
      },
      onGuildVaultAck: ({ action, itemId, itemName, quantity }) => {
        setPlayer((prev) => {
          let inventory = prev.inventory;
          if (action === 'stored') {
            inventory = prev.inventory
              .map((i) => (i.itemId === itemId ? { ...i, quantity: i.quantity - quantity } : i))
              .filter((i) => i.quantity > 0);
          } else {
            inventory = addItemToInventory(prev.inventory, itemId, quantity);
          }
          const updated: PlayerState = { ...prev, inventory };
          saveLocalPlayerState(updated);
          return updated;
        });
        audioSynth.playGather();
        pushNotice(
          `${action === 'stored' ? 'Stored' : 'Withdrew'} ${quantity}× ${itemName} ${action === 'stored' ? 'into' : 'from'} Guild Vault.`,
          'loot'
        );
      },
    });

    onlinePluginRef.current = plugin;
    plugin.connect();

    return () => {
      plugin.dispose();
      onlinePluginRef.current = null;
    };
  }, [phase, roomId, isOnlineEnabled, addItemToInventory, pushNotice]);

  const handleInteract = useCallback(() => {
    const npcId = engineRef.current?.triggerInteract();
    if (npcId) {
      setActiveNpcId(npcId);
    }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase !== 'playing') return;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName || '')) {
        return;
      }
      if (e.code === 'KeyE') {
        if (!activeNpcId && !activeShopId && !codexTab) {
          handleInteract();
        }
      } else if (e.code === 'KeyF') {
        if (!activeNpcId && !activeShopId && !codexTab) {
          engineRef.current?.triggerThrowCapturePrism();
        }
      } else if (
        ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].includes(e.code) &&
        !activeNpcId &&
        !activeShopId &&
        !codexTab
      ) {
        const map: Record<string, EmoteId> = {
          Digit1: 'cheer',
          Digit2: 'salute',
          Digit3: 'meditate',
          Digit4: 'beckon',
          Digit5: 'warstance',
        };
        const emoteId = map[e.code];
        if (emoteId) {
          engineRef.current?.triggerEmote(emoteId);
        }
      } else if (e.code === 'Escape') {
        setActiveNpcId(null);
        setActiveShopId(null);
        setCodexTab(null);
      } else if (e.code === 'KeyC') {
        setCodexTab((prev) => (prev ? null : 'inventory'));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, activeNpcId, activeShopId, codexTab, handleInteract]);

  const handleUseConsumable = (itemId: string) => {
    const item = ITEM_BY_ID[itemId];
    if (!item?.stats) return;
    setPlayer((prev) => {
      const entry = prev.inventory.find((i) => i.itemId === itemId);
      if (!entry || entry.quantity <= 0) return prev;
      const inventory = prev.inventory
        .map((i) => (i.itemId === itemId ? { ...i, quantity: i.quantity - 1 } : i))
        .filter((i) => i.quantity > 0);
      const hp = Math.min(prev.maxHp, prev.hp + (item.stats?.healHp || 0));
      const stamina = Math.min(prev.maxStamina, prev.stamina + (item.stats?.healStamina || 0));
      return { ...prev, inventory, hp, stamina };
    });
    if (item.stats?.healHp) {
      engineRef.current?.spawnPlayerHealSplat(item.stats.healHp);
    }
    audioSynth.playGather();
    pushNotice(`Used ${item.name}`, 'loot');
  };

  const handleEquipItem = (itemId: string) => {
    const item = ITEM_BY_ID[itemId];
    if (!item) return;
    setPlayer((prev) => {
      const equipped = { ...prev.equipped };
      if (item.type === 'weapon') equipped.weaponId = itemId;
      else if (item.type === 'armor') equipped.armorId = itemId;
      else equipped.gearId = itemId;

      const updated = { ...prev, equipped };
      updated.maxHp = computeMaxHp(updated);
      updated.hp = Math.min(updated.maxHp, updated.hp);
      return updated;
    });
    audioSynth.playCoin();
    pushNotice(`Equipped ${item.name}`, 'info');
  };

  const handleCraftRecipe = (recipeId: string) => {
    const rec = RECIPES.find((r) => r.id === recipeId);
    if (!rec) return;
    const resItem = ITEM_BY_ID[rec.resultItemId];
    setPlayer((prev) => {
      let inv = prev.inventory.map((e) => ({ ...e }));
      for (const ing of rec.ingredients) {
        const entry = inv.find((e) => e.itemId === ing.itemId);
        if (!entry || entry.quantity < ing.quantity) return prev;
        entry.quantity -= ing.quantity;
      }
      inv = inv.filter((e) => e.quantity > 0);
      inv = addItemToInventory(inv, rec.resultItemId, rec.resultQty);

      const quests = prev.quests.map((q) => {
        if (
          q.status === 'active' &&
          q.objective.kind === 'craft' &&
          q.objective.targetId === rec.resultItemId
        ) {
          const nextCount = Math.min(q.objective.requiredCount, q.objective.currentCount + 1);
          return {
            ...q,
            status: nextCount >= q.objective.requiredCount ? ('ready' as const) : ('active' as const),
            objective: { ...q.objective, currentCount: nextCount },
          };
        }
        return q;
      });

      return { ...prev, inventory: inv, quests };
    });

    applyGainXp(Math.round(rec.xpReward * 0.5), rec.skillId, rec.xpReward);
    audioSynth.playSkillCast();
    pushNotice(`Crafted ${rec.resultQty}× ${resItem?.name || 'Item'}`, 'loot');
  };

  const handleAcceptQuest = (quest: QuestDef) => {
    setPlayer((prev) => ({
      ...prev,
      quests: [...prev.quests, quest],
    }));
    audioSynth.playGather();
    pushNotice(`Quest Accepted: ${quest.title}`, 'info');
  };

  const handleTurnInQuest = (questId: string) => {
    const q = player.quests.find((x) => x.id === questId);
    if (!q) return;
    setPlayer((prev) => {
      let inventory = prev.inventory;
      if (q.rewardItemId) {
        inventory = addItemToInventory(inventory, q.rewardItemId, 1);
      }
      const quests = prev.quests.map((item) =>
        item.id === questId ? { ...item, status: 'completed' as const } : item
      );
      const totalQuestsCompleted = prev.story.totalQuestsCompleted + 1;
      const sagaChapter = Math.max(prev.story.sagaChapter, Math.floor(totalQuestsCompleted / 2) + 1);
      return {
        ...prev,
        gold: prev.gold + q.rewardGold,
        inventory,
        quests,
        story: {
          ...prev.story,
          totalQuestsCompleted,
          sagaChapter,
          loreEntries: [
            ...prev.story.loreEntries,
            {
              id: `lore-${Date.now()}`,
              chapter: sagaChapter,
              title: q.title,
              summary: `Completed for ${q.giverName}. Earned ${q.rewardXp} XP and ${q.rewardGold}g.`,
              npcName: q.giverName,
              timestamp: Date.now(),
            },
          ],
        },
      };
    });
    applyGainXp(q.rewardXp, q.rewardSkillId, Math.round(q.rewardXp * 0.65));
    audioSynth.playLevelUp();
    pushNotice(`Quest Complete: +${q.rewardXp} XP · +${q.rewardGold}g`, 'epic');
  };

  const handleRecordNpcTalk = useCallback(
    (npcId: string, thread: string, loreSummary?: string) => {
      setPlayer((prev) => {
        const uniqueNpcsMet = prev.story.uniqueNpcsMet.includes(npcId)
          ? prev.story.uniqueNpcsMet
          : [...prev.story.uniqueNpcsMet, npcId];
        const npcTalkCounts = {
          ...prev.story.npcTalkCounts,
          [npcId]: (prev.story.npcTalkCounts[npcId] || 0) + 1,
        };
        const quests = prev.quests.map((q) => {
          if (q.status === 'active' && q.objective.kind === 'talk' && q.objective.targetId === npcId) {
            return {
              ...q,
              status: 'ready' as const,
              objective: { ...q.objective, currentCount: 1 },
            };
          }
          return q;
        });

        const loreEntries = loreSummary
          ? [
              ...prev.story.loreEntries,
              {
                id: `lore-npc-${npcId}`,
                chapter: prev.story.sagaChapter,
                title: loreSummary,
                summary: `Conversed in ${prev.currentZone} during "${thread}".`,
                npcName: NPCS.find((n) => n.id === npcId)?.name || npcId,
                timestamp: Date.now(),
              },
            ]
          : prev.story.loreEntries;

        return {
          ...prev,
          quests,
          story: {
            ...prev.story,
            uniqueNpcsMet,
            npcTalkCounts,
            activeNarrativeThread: thread,
            loreEntries,
          },
        };
      });
    },
    []
  );

  const handleUpdateSettings = (partial: Partial<LocalAiSettings>) => {
    setPlayer((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...partial },
    }));
  };

  const handleAvatarPreview = useCallback((av: AvatarConfig) => {
    engineRef.current?.updateAvatarPreview(av);
  }, []);

  const activeNpc = activeNpcId ? NPCS.find((n) => n.id === activeNpcId) || null : null;
  const activeShop = activeShopId ? SHOP_BY_ID[activeShopId] || null : null;

  return (
    <>
      {/* Official Game Portal Website */}
      {appMode === 'website' && (
        <div className="min-h-screen bg-[#070a0f] text-slate-100 flex flex-col font-sans selection:bg-amber-500 selection:text-slate-950">
          <WebsiteNavbar
            activeTab={websiteTab}
            onSelectTab={(tab) => {
              setWebsiteTab(tab);
              window.location.hash = tab;
            }}
            onPlayNow={() => handlePlayNow()}
          />

          <main className="flex-1">
            {websiteTab === 'home' && (
              <HomePage
                onPlayNow={() => handlePlayNow()}
                onPlayWithCompanion={handlePlayWithCompanion}
                onSelectTab={(tab) => {
                  setWebsiteTab(tab);
                  window.location.hash = tab;
                }}
              />
            )}
            {websiteTab === 'downloads' && (
              <DownloadsPage onPlayNow={() => handlePlayNow()} />
            )}
            {websiteTab === 'biomes' && (
              <BiomesPage onPlayNow={() => handlePlayNow()} />
            )}
            {websiteTab === 'realms' && (
              <RealmsPage onPlayInRoom={(room) => handlePlayNow(room)} />
            )}
          </main>

          <WebsiteFooter
            onSelectTab={(tab) => {
              setWebsiteTab(tab);
              window.location.hash = tab;
            }}
            onPlayNow={() => handlePlayNow()}
          />
        </div>
      )}

      {/* Interactive 3D & 2.5D Play Now Game Mode */}
      <div
        className={
          appMode === 'game'
            ? 'fixed inset-0 w-full h-[100dvh] overflow-hidden bg-[#0b111a] game-viewport-lock select-none'
            : 'hidden'
        }
      >
        <div ref={canvasMountRef} className="fixed inset-0 w-full h-full" />

        {/* Loading State Visual Indicator */}
        <GameLoadingOverlay
          isBootstrapping={isBootstrapping}
          stage={bootstrapStage}
          progress={bootstrapProgress}
          isOnlineMode={player.settings.onlineMode !== false}
          onForceContinue={() => setIsBootstrapping(false)}
        />

        {/* Screen Clipping / Rotation Pause Overlay */}
        {appMode === 'game' && isRotationBlocked && (
          <RotateDeviceOverlay
            isLoadingPhase={isBootstrapping}
            onDismissOverride={() => setRotationOverride(true)}
          />
        )}

        {/* Browser Top Swipe Caution Popup Modal */}
        {!isBootstrapping && !isRotationBlocked && showCautionModal && (
          <BrowserSwipeCautionModal
            onDismiss={() => setShowCautionModal(false)}
            onExitToWebsite={() => handleExitToWebsite('downloads')}
          />
        )}

        {/* Daily Login Reward Modal */}
        {!isBootstrapping && !isRotationBlocked && !showCautionModal && dailyReward && (
          <DailyRewardModal
            reward={dailyReward}
            onClose={() => setDailyReward(null)}
          />
        )}

        {phase === 'title' && (
          <TitleScreen
            hasSavedCharacter={Boolean(savedState)}
            savedName={savedState?.avatar.name}
            savedLevel={savedState?.level}
            onContinue={() => {
              audioSynth.unlock();
              setPhase('playing');
            }}
            onCreateNew={() => {
              audioSynth.unlock();
              setPhase('avatar');
            }}
            onImportSave={(imported) => {
              setPlayer(imported);
              saveLocalPlayerState(imported);
              engineRef.current?.teleportToZone(imported.currentZone || 'sunhaven');
              setPhase('playing');
              pushNotice(`Imported ${imported.avatar.name} into Elderglen: Shattered Realms —— Online World`, 'epic');
            }}
            onExitToWebsite={() => handleExitToWebsite('home')}
          />
        )}

      {phase === 'avatar' && (
        <AvatarStudio
          initialAvatar={player.avatar}
          onPreviewChange={handleAvatarPreview}
          onCancel={() => {
            engineRef.current?.updateAvatarPreview(player.avatar);
            setPhase(savedState ? 'playing' : 'title');
          }}
          onConfirm={(newAvatar) => {
            if (savedState && player.level > 1) {
              setPlayer((prev) => ({ ...prev, avatar: newAvatar }));
              onlinePluginRef.current?.sendAvatarUpdate(newAvatar, newAvatar.name, player.level);
            } else {
              let fresh = createStarterPlayerState(newAvatar);
              const granted = sessionDailyGrantRef.current;
              if (granted) {
                fresh = {
                  ...fresh,
                  gold: fresh.gold + granted.goldAmount,
                  inventory:
                    granted.rewardKind === 'item' && granted.itemId && granted.itemQty
                      ? addItemToInventory(fresh.inventory, granted.itemId, granted.itemQty)
                      : fresh.inventory,
                };
              }
              setPlayer(fresh);
              saveLocalPlayerState(fresh);
              engineRef.current?.teleportToZone('sunhaven');
            }
            setPhase('playing');
          }}
        />
      )}

      {phase === 'playing' && (
        <GameHUD
          player={player}
          hud={hud}
          isOnlineConnected={isOnlineConnected}
          peerCount={peers.length}
          roomId={roomId}
          pingMs={pingMs}
          chatMessages={chatMessages}
          notifications={notifications}
          onAttack={() => engineRef.current?.triggerPrimaryAttack()}
          onSkillBurst={() => engineRef.current?.triggerSkillBurst()}
          onThrowPrism={() => engineRef.current?.triggerThrowCapturePrism()}
          onTriggerEmote={(emote) => engineRef.current?.triggerEmote(emote)}
          onJump={() => engineRef.current?.triggerJump()}
          onDodge={() => engineRef.current?.triggerDodge()}
          onInteract={handleInteract}
          onJoystickMove={(x, y) => engineRef.current?.setJoystickVector(x, y)}
          onOpenCodex={(t) => setCodexTab(t || 'inventory')}
          onUseConsumable={handleUseConsumable}
          onToggleMute={() => handleUpdateSettings({ audioMuted: !player.settings.audioMuted })}
          onToggleOnlineMode={() => {
            const next = !(player.settings.onlineMode !== false);
            handleUpdateSettings({ onlineMode: next });
            pushNotice(
              next
                ? `Reconnecting to Online Realm (${roomId})...`
                : 'Switched to Offline Solo Mode (Local AI & Single-Player)',
              'info'
            );
          }}
          onSendChat={(text) => {
            if (isOnlineConnected && isOnlineEnabled) {
              onlinePluginRef.current?.sendChat(text);
            } else {
              setChatMessages((prev) => [
                ...prev,
                {
                  id: `${Date.now()}`,
                  name: player.avatar.name,
                  text: `${text} (Offline Solo)`,
                  timestamp: Date.now(),
                },
              ]);
            }
          }}
          onTeleportZone={(z: ZoneId) => engineRef.current?.teleportToZone(z)}
          onCycleWeather={() => engineRef.current?.cycleWeather()}
          onExitToWebsite={() => handleExitToWebsite('home')}
        />
      )}

      {activeNpc && (
        <DialogueModal
          npc={activeNpc}
          player={player}
          onAcceptQuest={handleAcceptQuest}
          onTurnInQuest={handleTurnInQuest}
          onOpenShop={(shopId) => {
            setActiveNpcId(null);
            setActiveShopId(shopId);
          }}
          onRecordNpcTalk={handleRecordNpcTalk}
          onClose={() => setActiveNpcId(null)}
        />
      )}

      {activeShop && (
        <ShopModal
          shop={activeShop}
          player={player}
          onBuy={(itemId, price) => {
            setPlayer((prev) => {
              if (prev.gold < price) return prev;
              return {
                ...prev,
                gold: prev.gold - price,
                inventory: addItemToInventory(prev.inventory, itemId, 1),
              };
            });
            audioSynth.playCoin();
            pushNotice(`Purchased ${ITEM_BY_ID[itemId]?.name}`, 'loot');
          }}
          onSell={(itemId, price) => {
            setPlayer((prev) => {
              const inv = prev.inventory
                .map((e) => (e.itemId === itemId ? { ...e, quantity: e.quantity - 1 } : e))
                .filter((e) => e.quantity > 0);
              return { ...prev, gold: prev.gold + price, inventory: inv };
            });
            audioSynth.playCoin();
            pushNotice(`Sold ${ITEM_BY_ID[itemId]?.name} for ${price}g`, 'info');
          }}
          onClose={() => setActiveShopId(null)}
        />
      )}

      {codexTab && (
        <CharacterCodexModal
          initialTab={codexTab}
          player={player}
          roomId={roomId}
          isOnlineConnected={isOnlineConnected}
          peers={peers}
          onEquipItem={handleEquipItem}
          onUseConsumable={handleUseConsumable}
          onCraftRecipe={handleCraftRecipe}
          onSelectCompanion={(uid) => {
            setPlayer((prev) => ({ ...prev, activeCompanionUid: uid }));
            pushNotice(uid ? 'Spirit-Kin deployed beside you!' : 'Spirit-Kin recalled to Sanctuary.', 'info');
          }}
          onFeedCompanion={(uid) => {
            const hasStew = (player.inventory.find((i) => i.itemId === 'food-stew')?.quantity || 0) > 0;
            const feedItemId = hasStew ? 'food-stew' : 'mat-sunleaf';
            setPlayer((prev) => {
              const entry = prev.inventory.find((i) => i.itemId === feedItemId);
              if (!entry || entry.quantity <= 0) return prev;
              const inventory = prev.inventory
                .map((i) => (i.itemId === feedItemId ? { ...i, quantity: i.quantity - 1 } : i))
                .filter((i) => i.quantity > 0);
              const companions = prev.companions.map((c) => {
                if (c.uid !== uid) return c;
                const res = grantCompanionBondXp({ ...c, hp: c.maxHp }, 25);
                return res.updated;
              });
              return { ...prev, inventory, companions };
            });
            audioSynth.playGather();
            pushNotice('Fed Spirit-Kin (+25 Bond XP & Full HP)!', 'loot');
          }}
          onUpdateSettings={handleUpdateSettings}
          onImportSave={(imported) => {
            setPlayer(imported);
            saveLocalPlayerState(imported);
            engineRef.current?.teleportToZone(imported.currentZone || 'sunhaven');
          }}
          onChangeRoom={(newRoom) => {
            if (player.settings.onlineMode === false) {
              handleUpdateSettings({ onlineMode: true });
            }
            setRoomId(newRoom);
            onlinePluginRef.current?.setRoom(newRoom);
            setPeers([]);
            pushNotice(`Switched realm room to ${newRoom}`, 'info');
          }}
          onTeleportZone={(z) => engineRef.current?.teleportToZone(z)}
          onEditAvatar={() => {
            setCodexTab(null);
            setPhase('avatar');
          }}
          onCreateGuild={(name, tag, description) => {
            if (isOnlineConnected && onlinePluginRef.current) {
              onlinePluginRef.current.createGuild(name, tag, description);
              return;
            }
            const res = createGuildRecord({
              name,
              tag,
              description,
              leaderId: player.id,
              leaderName: player.avatar.name,
              leaderLevel: player.level,
            });
            if (!res.ok) {
              pushNotice(res.error, 'warn');
              return;
            }
            setPlayer((prev) => {
              const updated: PlayerState = { ...prev, guild: res.guild };
              saveLocalPlayerState(updated);
              return updated;
            });
            pushNotice(`Founded guild [${res.guild.tag}] ${res.guild.name}!`, 'epic');
          }}
          onInviteGuildPlayer={(targetId, targetName) => {
            if (isOnlineConnected && onlinePluginRef.current) {
              onlinePluginRef.current.inviteToGuild(targetId, targetName);
              pushNotice(`Sent guild invite to ${targetName}.`, 'info');
              return;
            }
            if (!player.guild) return;
            const res = createGuildInvite(player.guild, player.id, targetId, targetName);
            if (!res.ok) {
              pushNotice(res.error, 'warn');
              return;
            }
            setPlayer((prev) => {
              const updated: PlayerState = { ...prev, guild: res.guild };
              saveLocalPlayerState(updated);
              return updated;
            });
            pushNotice(`Recorded guild invite for ${targetName}.`, 'info');
          }}
          onRespondGuildInvite={(inviteId, accept) => {
            setPlayer((prev) => {
              const updated: PlayerState = {
                ...prev,
                pendingGuildInvites: (prev.pendingGuildInvites || []).filter((i) => i.id !== inviteId),
              };
              saveLocalPlayerState(updated);
              return updated;
            });
            if (isOnlineConnected && onlinePluginRef.current) {
              onlinePluginRef.current.respondGuildInvite(inviteId, accept);
            }
          }}
          onSetGuildRole={(targetId, role: GuildRole) => {
            if (isOnlineConnected && onlinePluginRef.current) {
              onlinePluginRef.current.setGuildMemberRole(targetId, role);
              return;
            }
            if (!player.guild) return;
            const res = updateGuildMemberRole(player.guild, player.id, targetId, role);
            if (!res.ok) {
              pushNotice(res.error, 'warn');
              return;
            }
            setPlayer((prev) => {
              const updated: PlayerState = { ...prev, guild: res.guild };
              saveLocalPlayerState(updated);
              return updated;
            });
          }}
          onKickGuildMember={(targetId) => {
            if (isOnlineConnected && onlinePluginRef.current) {
              onlinePluginRef.current.kickGuildMember(targetId);
              return;
            }
            if (!player.guild) return;
            const res = removeGuildMember(player.guild, player.id, targetId);
            if (!res.ok) {
              pushNotice(res.error, 'warn');
              return;
            }
            setPlayer((prev) => {
              const updated: PlayerState = { ...prev, guild: res.guild };
              saveLocalPlayerState(updated);
              return updated;
            });
          }}
          onLeaveGuild={() => {
            if (isOnlineConnected && onlinePluginRef.current) {
              onlinePluginRef.current.leaveGuild();
              return;
            }
            if (!player.guild) return;
            const res = removeGuildMember(player.guild, player.id, player.id);
            if (!res.ok) {
              pushNotice(res.error, 'warn');
              return;
            }
            setPlayer((prev) => {
              const updated: PlayerState = { ...prev, guild: null };
              saveLocalPlayerState(updated);
              return updated;
            });
            pushNotice('Left guild.', 'info');
          }}
          onStoreGuildItem={(itemId, itemName, quantity) => {
            const owned = player.inventory.find((i) => i.itemId === itemId)?.quantity || 0;
            if (owned < quantity) {
              pushNotice(`Not enough ${itemName} in your pack.`, 'warn');
              return;
            }
            if (isOnlineConnected && onlinePluginRef.current) {
              onlinePluginRef.current.depositToGuildVault(itemId, itemName, quantity);
              return;
            }
            if (!player.guild) return;
            const res = storeItemInGuildVault(player.guild, player.id, itemId, itemName, quantity);
            if (!res.ok) {
              pushNotice(res.error, 'warn');
              return;
            }
            setPlayer((prev) => {
              const inventory = prev.inventory
                .map((i) => (i.itemId === itemId ? { ...i, quantity: i.quantity - quantity } : i))
                .filter((i) => i.quantity > 0);
              const updated: PlayerState = { ...prev, inventory, guild: res.guild };
              saveLocalPlayerState(updated);
              return updated;
            });
            audioSynth.playGather();
            pushNotice(`Stored ${quantity}× ${itemName} into Guild Vault.`, 'loot');
          }}
          onWithdrawGuildItem={(itemId, itemName, quantity) => {
            if (isOnlineConnected && onlinePluginRef.current) {
              onlinePluginRef.current.withdrawFromGuildVault(itemId, itemName, quantity);
              return;
            }
            if (!player.guild) return;
            const res = withdrawItemFromGuildVault(player.guild, player.id, itemId, itemName, quantity);
            if (!res.ok) {
              pushNotice(res.error, 'warn');
              return;
            }
            setPlayer((prev) => {
              const inventory = addItemToInventory(prev.inventory, itemId, res.withdrawnQty);
              const updated: PlayerState = { ...prev, inventory, guild: res.guild };
              saveLocalPlayerState(updated);
              return updated;
            });
            audioSynth.playGather();
            pushNotice(`Withdrew ${res.withdrawnQty}× ${itemName} from Guild Vault.`, 'loot');
          }}
          onClose={() => setCodexTab(null)}
        />
      )}
      </div>
      <OfflineIndicator />
    </>
  );
}
