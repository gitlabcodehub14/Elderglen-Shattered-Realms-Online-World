import { useCallback, useEffect, useRef, useState } from 'react';
import { AvatarStudio } from './components/AvatarStudio';
import { CharacterCodexModal } from './components/CharacterCodexModal';
import { DialogueModal } from './components/DialogueModal';
import { GameHUD } from './components/GameHUD';
import { ShopModal } from './components/ShopModal';
import { TitleScreen } from './components/TitleScreen';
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
import { getSkillBonusSummary } from './engine/localStoryWeaver';
import { WorldEngine } from './engine/WorldEngine';
import { OnlineWorldPlugin } from './plugins/onlineWorld/onlineWorldPlugin';
import type {
  AvatarConfig,
  ChatMessage,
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
  fps: 60,
  nearbyNpcId: null,
  nearbyNpcName: null,
  nearbyResourceId: null,
  nearbyResourceName: null,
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

  const pushNotice = useCallback((text: string, tone: 'info' | 'loot' | 'warn' | 'epic' = 'info') => {
    const id = `${Date.now()}-${Math.random()}`;
    setNotifications((prev) => [...prev.slice(-4), { id, text, tone }]);
    window.setTimeout(() => {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    }, 3200);
  }, []);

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

  // Mount Three.js 3D/2.5D WorldEngine
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl || engineRef.current) return;

    const engine = new WorldEngine(mountEl, playerRef.current, {
      onHudUpdate: (snap) => setHud(snap),
      onGainXp: (amt, sk, sxp) => applyGainXp(amt, sk, sxp),
      onGainGold: (g) => setPlayer((p) => ({ ...p, gold: p.gold + g })),
      onLootItem: (id, qty) => applyLootItem(id, qty),
      onDamagePlayer: (d) => handleDamagePlayer(d),
      onMonsterKilled: (tpl) => handleMonsterKilled(tpl),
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
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [applyGainXp, applyLootItem, handleDamagePlayer, handleMonsterKilled, pushNotice]);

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
    engine.setTitlePanorama(phase === 'title');
    engine.setPaused(Boolean(activeNpcId || activeShopId || codexTab));
  }, [phase, activeNpcId, activeShopId, codexTab]);

  useEffect(() => {
    if (phase !== 'playing') return;
    const timer = window.setInterval(() => {
      setPlayer((prev) => {
        const bonuses = getSkillBonusSummary(prev);
        const stamGain = 5 * bonuses.speedMultiplier;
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

  // Mount Elderglen: Shattered Realms —— Online World Plugin
  useEffect(() => {
    if (phase !== 'playing') return;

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
    });

    onlinePluginRef.current = plugin;
    plugin.connect();

    return () => {
      plugin.dispose();
      onlinePluginRef.current = null;
    };
  }, [phase, roomId]);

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
    <div className="relative w-screen h-screen overflow-hidden bg-[#0b111a]">
      <div ref={canvasMountRef} className="fixed inset-0 w-full h-full" />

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
              const fresh = createStarterPlayerState(newAvatar);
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
          onJump={() => engineRef.current?.triggerJump()}
          onDodge={() => engineRef.current?.triggerDodge()}
          onInteract={handleInteract}
          onJoystickMove={(x, y) => engineRef.current?.setJoystickVector(x, y)}
          onOpenCodex={(t) => setCodexTab(t || 'inventory')}
          onUseConsumable={handleUseConsumable}
          onToggleMute={() => handleUpdateSettings({ audioMuted: !player.settings.audioMuted })}
          onSendChat={(text) => {
            if (isOnlineConnected) {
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
          onUpdateSettings={handleUpdateSettings}
          onImportSave={(imported) => {
            setPlayer(imported);
            saveLocalPlayerState(imported);
            engineRef.current?.teleportToZone(imported.currentZone || 'sunhaven');
          }}
          onChangeRoom={(newRoom) => {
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
          onClose={() => setCodexTab(null)}
        />
      )}
    </div>
  );
}
