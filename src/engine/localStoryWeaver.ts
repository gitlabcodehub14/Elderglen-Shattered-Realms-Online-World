import {
  ITEM_BY_ID,
  MONSTERS,
  NPCS,
  RECIPES,
  RESOURCE_NODES,
  SUB_SKILLS,
  ZONES,
} from '../data/worldData';
import type { NpcDef, PlayerState, QuestDef, SubSkillId } from '../types/game';

export interface DialogueTurn {
  npcReply: string;
  narrativeThread: string;
  offeredQuest: QuestDef | null;
  readyQuestsToTurnIn: QuestDef[];
  loreUnlocked?: string;
  engineLabel: string;
}

const THREAD_THEMES = [
  'The Fractured Meridian',
  'Roots of Elderglen: Shattered Realms —— Online World',
  'Embers of Siltstone Basin',
  'Oath of Frostspire',
  'Echoes Across the Rift',
  'Covenant of Artisans',
  'The Endless Horizon',
];

function pickDeterministic<T>(arr: T[], seed: number): T {
  return arr[Math.abs(seed) % arr.length];
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function weaveDynamicQuest(player: PlayerState, npc: NpcDef): QuestDef {
  const talkCount = (player.story.npcTalkCounts[npc.id] || 0) + 1;
  const completedCount = player.story.totalQuestsCompleted;
  const chapter = Math.max(1, Math.floor((completedCount + player.story.uniqueNpcsMet.length) / 2) + 1);
  const seed = hashSeed(`${npc.id}:${talkCount}:${completedCount}:${player.level}`);

  const level = player.level;
  const eligibleZones = ZONES.filter((z) => !z.isSafeZone && z.recommendedLevel[0] <= level + 6);
  const npcZone = ZONES.find((z) => z.id === npc.zoneId);
  const targetZone =
    npcZone && !npcZone.isSafeZone
      ? npcZone
      : pickDeterministic(eligibleZones.length > 0 ? eligibleZones : [ZONES[1]], seed);

  const modeRoll = (talkCount + completedCount + seed) % 6;

  if (modeRoll === 0 || player.story.uniqueNpcsMet.length < 3) {
    const referralId =
      npc.referrals.find((rid) => !player.story.uniqueNpcsMet.includes(rid)) ||
      pickDeterministic(NPCS.filter((n) => n.id !== npc.id), seed).id;
    const targetNpc = NPCS.find((n) => n.id === referralId) || NPCS[0];
    const targetZoneName = ZONES.find((z) => z.id === targetNpc.zoneId)?.name || 'the frontier';

    return {
      id: `q-${Date.now()}-${seed % 9999}`,
      chapterNumber: chapter,
      title: `Chapter ${chapter}: Envoy to ${targetNpc.name}`,
      giverNpcId: npc.id,
      giverName: npc.name,
      zoneId: targetNpc.zoneId,
      narrativeHook: `${npc.name} entrusted you with an Elderglen: Shattered Realms —— Online World cipher for ${targetNpc.name} (${targetNpc.role}) in ${targetZoneName}.`,
      dialoguePrompt: `"Seek out ${targetNpc.name} in ${targetZoneName}. Uniting voices across Elderglen: Shattered Realms —— Online World sharpens our path forward."`,
      objective: {
        kind: 'talk',
        targetId: targetNpc.id,
        targetLabel: `Consult ${targetNpc.name} in ${targetZoneName}`,
        requiredCount: 1,
        currentCount: 0,
      },
      rewardXp: Math.floor(110 + level * 32),
      rewardGold: Math.floor(55 + level * 14),
      rewardItemId: level >= 12 ? 'pot-greater-mend' : 'pot-mend',
      rewardSkillId: 'cartography',
      status: 'active',
      createdAt: Date.now(),
    };
  }

  if (modeRoll === 1) {
    const zoneNodes = RESOURCE_NODES.filter((n) => n.zoneId === targetZone.id);
    const node = pickDeterministic(zoneNodes.length > 0 ? zoneNodes : RESOURCE_NODES, seed);
    const item = ITEM_BY_ID[node.itemId];
    const qty = Math.min(6, 2 + Math.floor(level / 8));
    return {
      id: `q-${Date.now()}-${seed % 9999}`,
      chapterNumber: chapter,
      title: `Chapter ${chapter}: Harvest of ${item.name}`,
      giverNpcId: npc.id,
      giverName: npc.name,
      zoneId: node.zoneId,
      narrativeHook: `${npc.name} needs freshly gathered ${item.name} from ${targetZone.name} to sustain guild craftwork.`,
      dialoguePrompt: `"Venture into ${targetZone.name} and gather ${qty}× ${item.name}. Every reagent feeds our craft."`,
      objective: {
        kind: 'gather',
        targetId: node.itemId,
        targetLabel: `Gather ${item.name} (${targetZone.name})`,
        requiredCount: qty,
        currentCount: 0,
      },
      rewardXp: Math.floor(135 + level * 38),
      rewardGold: Math.floor(70 + level * 18),
      rewardItemId: 'food-stew',
      rewardSkillId: node.skillId,
      status: 'active',
      createdAt: Date.now(),
    };
  }

  if (modeRoll === 2 || modeRoll === 4) {
    const zoneMonsters = MONSTERS.filter(
      (m) => !m.isBoss && m.zoneId === targetZone.id && m.level <= level + 8
    );
    const fallbackMonsters = MONSTERS.filter((m) => !m.isBoss);
    const mon = pickDeterministic(zoneMonsters.length > 0 ? zoneMonsters : fallbackMonsters, seed);
    const count = Math.min(6, 2 + Math.floor((talkCount % 4) + 1));
    return {
      id: `q-${Date.now()}-${seed % 9999}`,
      chapterNumber: chapter,
      title: `Chapter ${chapter}: Culling ${mon.name}s`,
      giverNpcId: npc.id,
      giverName: npc.name,
      zoneId: mon.zoneId,
      narrativeHook: `${mon.name} packs have grown restless inside ${targetZone.name}. Thinning their numbers protects trade caravans.`,
      dialoguePrompt: `"Defeat ${count}× ${mon.name} within ${targetZone.name}. Watch their territory bounds and claim their drops."`,
      objective: {
        kind: 'hunt',
        targetId: mon.id,
        targetLabel: `Defeat ${mon.name}`,
        requiredCount: count,
        currentCount: 0,
      },
      rewardXp: Math.floor(165 + mon.level * 42),
      rewardGold: Math.floor(85 + mon.level * 22),
      rewardItemId: mon.lootTable[0]?.itemId,
      rewardSkillId: 'vanguard',
      status: 'active',
      createdAt: Date.now(),
    };
  }

  if (modeRoll === 3) {
    const suitableRecipes = RECIPES.filter((r) => {
      const sk = player.skills[r.skillId]?.level || 1;
      return r.minSkillLevel <= sk + 2;
    });
    const rec = pickDeterministic(suitableRecipes.length > 0 ? suitableRecipes : [RECIPES[0]], seed);
    const resItem = ITEM_BY_ID[rec.resultItemId];
    return {
      id: `q-${Date.now()}-${seed % 9999}`,
      chapterNumber: chapter,
      title: `Chapter ${chapter}: Forging ${resItem.name}`,
      giverNpcId: npc.id,
      giverName: npc.name,
      zoneId: npc.zoneId,
      narrativeHook: `${npc.name} believes your crafting mastery is ready to produce ${resItem.name}.`,
      dialoguePrompt: `"Open your Codex Craft Web and forge ${resItem.name}. True explorers shape Elderglen: Shattered Realms —— Online World with their own hands."`,
      objective: {
        kind: 'craft',
        targetId: rec.resultItemId,
        targetLabel: `Craft ${resItem.name}`,
        requiredCount: 1,
        currentCount: 0,
      },
      rewardXp: Math.floor(180 + level * 45),
      rewardGold: Math.floor(110 + level * 20),
      rewardSkillId: rec.skillId,
      status: 'active',
      createdAt: Date.now(),
    };
  }

  const bosses = MONSTERS.filter((m) => m.isBoss && m.level <= Math.max(12, level + 10));
  const boss = pickDeterministic(bosses.length > 0 ? bosses : [MONSTERS.find((m) => m.isBoss)!], seed);
  const bossZone = ZONES.find((z) => z.id === boss.zoneId)!;
  return {
    id: `q-${Date.now()}-${seed % 9999}`,
    chapterNumber: chapter,
    title: `Chapter ${chapter}: Trial of ${boss.name}`,
    giverNpcId: npc.id,
    giverName: npc.name,
    zoneId: boss.zoneId,
    narrativeHook: `A surge of resonant Aether emanates from ${boss.name} inside ${bossZone.name}.`,
    dialoguePrompt: `"Rally allies or prepare your blade, then challenge ${boss.name} in ${bossZone.name}."`,
    objective: {
      kind: 'boss',
      targetId: boss.id,
      targetLabel: `Vanquish ${boss.name} (${bossZone.name})`,
      requiredCount: 1,
      currentCount: 0,
    },
    rewardXp: Math.floor(380 + boss.level * 65),
    rewardGold: Math.floor(220 + boss.level * 35),
    rewardItemId: boss.lootTable[0]?.itemId,
    rewardSkillId: 'arcane',
    status: 'active',
    createdAt: Date.now(),
  };
}

export async function generateNpcDialogue(
  player: PlayerState,
  npc: NpcDef,
  userMessage?: string
): Promise<DialogueTurn> {
  const readyQuestsToTurnIn = player.quests.filter(
    (q) =>
      q.status === 'ready' ||
      (q.status === 'active' && q.objective.kind === 'talk' && q.objective.targetId === npc.id)
  );

  const alreadyGaveActive = player.quests.some(
    (q) => q.status === 'active' && q.giverNpcId === npc.id
  );
  const activeCount = player.quests.filter((q) => q.status === 'active').length;

  const offeredQuest =
    !alreadyGaveActive && activeCount < 5 ? weaveDynamicQuest(player, npc) : null;

  const totalNpcsMet = player.story.uniqueNpcsMet.length;
  const npcTalkCount = (player.story.npcTalkCounts[npc.id] || 0) + 1;
  const topSkill = Object.entries(player.skills).sort((a, b) => b[1].level - a[1].level)[0];
  const topSkillDef = SUB_SKILLS.find((s) => s.id === topSkill?.[0]);
  const weapon = ITEM_BY_ID[player.equipped.weaponId];
  const thread = pickDeterministic(
    THREAD_THEMES,
    player.story.sagaChapter + npcTalkCount + totalNpcsMet
  );

  // 1. Online World server-side Gemini endpoint when online mode is enabled & network is up
  if (player.settings.onlineMode !== false && typeof navigator !== 'undefined' && navigator.onLine) {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 3800);
    try {
      const res = await fetch('/api/ai/dialogue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          npc: {
            name: npc.name,
            role: npc.role,
            faction: npc.faction,
            zoneId: npc.zoneId,
            personality: npc.personality,
          },
          player: {
            name: player.avatar.name,
            level: player.level,
            bodyType: player.avatar.bodyType,
            weaponStyle: player.avatar.weaponStyle,
          },
          userMessage: userMessage || '',
        }),
        signal: controller.signal,
      });

      if (res.ok) {
        const data = (await res.json()) as { ok: boolean; reply?: string; engine?: string };
        if (data.ok && data.reply && data.reply.trim().length > 4) {
          return {
            npcReply: data.reply.trim(),
            narrativeThread: thread,
            offeredQuest,
            readyQuestsToTurnIn,
            loreUnlocked: npcTalkCount === 1 ? `Met ${npc.name} (${npc.faction}) — ${npc.role}` : undefined,
            engineLabel: data.engine || 'Online World Narrative',
          };
        }
      }
    } catch {
      // Continue to local offline engines
    } finally {
      window.clearTimeout(timeout);
    }
  }

  // 2. Optional Local Ollama
  if (player.settings.engineMode === 'local-ollama' && player.settings.ollamaEndpoint) {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 3200);
    try {
      const sysPrompt = `You are ${npc.name} (${npc.role}, faction ${npc.faction}) in Elderglen: Shattered Realms —— Online World. Personality: ${npc.personality}. Speak concisely in 2-3 atmospheric sentences to ${player.avatar.name} (Level ${player.level}, wielding ${weapon?.name || 'blade'}).`;
      const prompt = userMessage?.trim()
        ? `Traveler asks: "${userMessage}". Respond in character.`
        : `Greet the traveler (${npcTalkCount} visits) and share lore of ${npc.zoneId}.`;

      const res = await fetch(`${player.settings.ollamaEndpoint.replace(/\/$/, '')}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: player.settings.ollamaModel || 'llama3.2:3b',
          prompt: `${sysPrompt}\n\n${prompt}`,
          stream: false,
        }),
        signal: controller.signal,
      });

      if (res.ok) {
        const data = (await res.json()) as { response?: string };
        if (data.response && data.response.trim().length > 4) {
          return {
            npcReply: data.response.trim(),
            narrativeThread: thread,
            offeredQuest,
            readyQuestsToTurnIn,
            loreUnlocked: npcTalkCount === 1 ? `Met ${npc.name} (${npc.faction}) — ${npc.role}` : undefined,
            engineLabel: `Local Open-Source LLM (${player.settings.ollamaModel})`,
          };
        }
      }
    } catch {
      // Fallback to built-in offline story weaver
    } finally {
      window.clearTimeout(timeout);
    }
  }

  // 3. Built-In Procedural Offline Story Weaver
  const metOtherId = player.story.uniqueNpcsMet.find((id) => id !== npc.id);
  const metOtherNpc = metOtherId ? NPCS.find((n) => n.id === metOtherId) : null;

  let reply = '';
  if (userMessage && userMessage.trim().length > 0) {
    const q = userMessage.toLowerCase();
    if (q.includes('boss') || q.includes('monster') || q.includes('danger')) {
      reply = `"Every wild region binds its beasts to strict ancestral territories—they will never cross into Sunhaven Bastion's wards," ${npc.name} explains. "Keep your ${weapon?.name || 'weapon'} honed, ${player.avatar.name}; your ${topSkillDef?.name || 'craft'} mastery will carry you through."`;
    } else if (q.includes('craft') || q.includes('item') || q.includes('shop') || q.includes('skill')) {
      reply = `"Everything in Elderglen: Shattered Realms —— Online World forms a living web," ${npc.name} replies. "Herbs feed Alchemy, ores feed Bladesmithing, and your Barter skill turns guild coin into stronger relics. Open your Codex anytime to trace every recipe."`;
    } else if (q.includes('story') || q.includes('quest') || q.includes('who') || q.includes('lore')) {
      reply = `"Our chronicle has no final page, ${player.avatar.name}. You have already spoken with ${Math.max(1, totalNpcsMet)} souls across the frontier. Every new ally unlocks deeper chapters in ${thread}."`;
    } else {
      reply = `"An intriguing thought, ${player.avatar.name}," ${npc.name} nods thoughtfully. "${npc.greetingSeed} With your Level ${player.level} resolve and ${topSkillDef?.name || 'keen'} talent, new threads are already forming around ${ZONES.find((z) => z.id === npc.zoneId)?.name || 'Sunhaven'}."`;
    }
  } else if (readyQuestsToTurnIn.length > 0) {
    reply = `"Well returned, ${player.avatar.name}! Your deeds resonate through ${thread}. Let us record this milestone in your Chronicle and claim your earned rewards."`;
  } else if (npcTalkCount === 1) {
    const crossRef = metOtherNpc ? ` I heard ${metOtherNpc.name} spoke highly of your arrival.` : '';
    reply = `${npc.greetingSeed}${crossRef} As ${npc.role}, I have watched ${player.avatar.name}'s reputation grow across ${player.story.discoveredZones.length} region(s).`;
  } else {
    const referrals = npc.referrals
      .map((id) => NPCS.find((n) => n.id === id)?.name)
      .filter(Boolean)
      .join(' or ');
    reply = `"Good to cross paths again in Elderglen: Shattered Realms —— Online World, ${player.avatar.name} (Chapter ${player.story.sagaChapter})." ${npc.name} studies your ${weapon?.name || 'gear'}. "Your ${topSkillDef?.name || 'skill'} stands at Lv ${topSkill?.[1]?.level || 1}. Have you traded words with ${referrals || 'the other wardens'} lately? Each voice opens new paths."`;
  }

  return {
    npcReply: reply,
    narrativeThread: thread,
    offeredQuest,
    readyQuestsToTurnIn,
    loreUnlocked: npcTalkCount === 1 ? `Met ${npc.name} (${npc.faction}) — ${npc.role}` : undefined,
    engineLabel: 'Elderglen: Shattered Realms —— Online World Offline Story Weaver',
  };
}

export function getSkillBonusSummary(player: PlayerState) {
  const s = player.skills;
  return {
    attackBonus: (s.vanguard?.level || 1) * 3 + (s.arcane?.level || 1) * 2,
    defenseBonus: (s.warding?.level || 1) * 2 + (s.armorsmithing?.level || 1),
    maxHpBonus: (s.vanguard?.level || 1) * 6 + (s.restoration?.level || 1) * 8,
    maxStaminaBonus: (s.logistics?.level || 1) * 4 + (s.timbercraft?.level || 1) * 2,
    speedMultiplier: 1 + ((s.chronostride?.level || 1) - 1) * 0.025,
    shopDiscount: Math.min(0.35, ((s.barter?.level || 1) - 1) * 0.02),
    xpMultiplier: 1 + ((s.inspiration?.level || 1) - 1) * 0.03,
    gatherBonusChance: Math.min(0.6, ((s.botany?.level || 1) + (s.mining?.level || 1) - 2) * 0.03),
  };
}

export function getSubSkillLabel(id: SubSkillId): string {
  return SUB_SKILLS.find((s) => s.id === id)?.name || id;
}
