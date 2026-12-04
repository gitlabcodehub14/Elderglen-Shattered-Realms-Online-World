import React, { useState } from 'react';
import {
  Backpack,
  BookOpen,
  Compass,
  Download,
  Globe,
  Hammer,
  HeartHandshake,
  Settings,
  Shield,
  Sparkles,
  Upload,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  ITEM_BY_ID,
  RECIPES,
  SUB_SKILLS,
  ZONES,
  xpForSubSkill,
} from '../data/worldData';
import { exportCharacterEnvelope, importCharacterEnvelope } from '../engine/cryptoSave';
import { bondXpForNextLevel } from '../engine/companionSystem';
import { getSkillBonusSummary } from '../engine/localStoryWeaver';
import type {
  GuildInvite,
  GuildRole,
  GuildState,
  LocalAiSettings,
  MultiplayerPeer,
  PlayerState,
  ZoneId,
} from '../types/game';
import { RealmBrowser } from './RealmBrowser';
import { DownloadsModal } from './DownloadsModal';
import { GuildPanel } from './GuildPanel';
import { VERSION_NAME, VERSION_CODE } from '../version';

interface CharacterCodexModalProps {
  initialTab: string;
  player: PlayerState;
  roomId: string;
  isOnlineConnected: boolean;
  peers: MultiplayerPeer[];
  onEquipItem: (itemId: string) => void;
  onUseConsumable: (itemId: string) => void;
  onCraftRecipe: (recipeId: string) => void;
  onSelectCompanion: (uid: string | null) => void;
  onFeedCompanion: (uid: string) => void;
  onUpdateSettings: (partial: Partial<LocalAiSettings>) => void;
  onImportSave: (state: PlayerState) => void;
  onChangeRoom: (newRoomId: string) => void;
  onTeleportZone: (zoneId: ZoneId) => void;
  onEditAvatar: () => void;
  onCreateGuild: (name: string, tag: string, description: string) => void;
  onInviteGuildPlayer: (targetId: string, targetName: string) => void;
  onRespondGuildInvite: (inviteId: string, accept: boolean) => void;
  onSetGuildRole: (targetId: string, role: GuildRole) => void;
  onKickGuildMember: (targetId: string) => void;
  onLeaveGuild: () => void;
  onStoreGuildItem: (itemId: string, itemName: string, quantity: number) => void;
  onWithdrawGuildItem: (itemId: string, itemName: string, quantity: number) => void;
  onClose: () => void;
}

const TABS = [
  { id: 'inventory', label: 'Pack & Gear', icon: Backpack },
  { id: 'kin', label: 'Spirit-Kin Sanctuary', icon: HeartHandshake },
  { id: 'guild', label: 'Guild & Clan', icon: Users },
  { id: 'skills', label: 'Skills', icon: Sparkles },
  { id: 'craft', label: 'Craft Web', icon: Hammer },
  { id: 'quests', label: 'Quests & Lore', icon: BookOpen },
  { id: 'realms', label: 'Online & Realms', icon: Globe },
  { id: 'map', label: 'World Travel', icon: Compass },
  { id: 'settings', label: 'Save & System', icon: Settings },
];

export const CharacterCodexModal: React.FC<CharacterCodexModalProps> = ({
  initialTab,
  player,
  roomId,
  isOnlineConnected,
  peers,
  onEquipItem,
  onUseConsumable,
  onCraftRecipe,
  onSelectCompanion,
  onFeedCompanion,
  onUpdateSettings,
  onImportSave,
  onChangeRoom,
  onTeleportZone,
  onEditAvatar,
  onCreateGuild,
  onInviteGuildPlayer,
  onRespondGuildInvite,
  onSetGuildRole,
  onKickGuildMember,
  onLeaveGuild,
  onStoreGuildItem,
  onWithdrawGuildItem,
  onClose,
}) => {
  const [tab, setTab] = useState(initialTab || 'inventory');
  const [inspectedPeer, setInspectedPeer] = useState<MultiplayerPeer | null>(null);
  const [exportPassphrase, setExportPassphrase] = useState('');
  const [saveMessage, setSaveMessage] = useState('');
  const [showDownloads, setShowDownloads] = useState(false);

  const bonuses = getSkillBonusSummary(player);
  const wpn = ITEM_BY_ID[player.equipped.weaponId];
  const arm = ITEM_BY_ID[player.equipped.armorId];
  const gear = ITEM_BY_ID[player.equipped.gearId];
  const totalAttack = (wpn?.stats?.attack || 10) + (gear?.stats?.attack || 0) + bonuses.attackBonus + player.level * 2;
  const totalDefense = (arm?.stats?.defense || 4) + (gear?.stats?.defense || 0) + bonuses.defenseBonus;

  const getQty = (itemId: string) =>
    player.inventory.find((e) => e.itemId === itemId)?.quantity || 0;

  const handleExport = async () => {
    const { filename, content } = await exportCharacterEnvelope(
      player,
      player.settings.encryptSaves ? exportPassphrase : undefined
    );
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    setSaveMessage(`Exported ${filename}`);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const raw = await file.text();
    try {
      const loaded = await importCharacterEnvelope(raw, exportPassphrase || undefined);
      onImportSave(loaded);
      setSaveMessage(`Loaded ${loaded.avatar.name} successfully.`);
    } catch (err) {
      setSaveMessage(err instanceof Error ? err.message : 'Unable to import save.');
    }
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-4xl max-h-[90vh] rounded-xl bg-[#0b111a] border border-slate-800 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div>
            <h2 className="font-display text-lg md:text-xl font-bold text-amber-400">
              {player.avatar.name} — Chronicle Codex
            </h2>
            <p className="text-xs text-slate-400 mt-0.5 font-mono-num">
              Level {player.level} · {player.gold} Gold · Attack {totalAttack} · Defense {totalDefense} · Realm {roomId}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowDownloads(true)}
              className="min-h-[40px] px-3.5 py-2 rounded-lg bg-emerald-700/80 hover:bg-emerald-600 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Get App (APK/IPA)</span>
            </button>
            <button
              type="button"
              onClick={onEditAvatar}
              className="min-h-[40px] px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 cursor-pointer whitespace-nowrap shrink-0"
            >
              Edit Avatar
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
              aria-label="Close Codex"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1.5 px-6 py-2.5 border-b border-slate-800 overflow-x-auto bg-slate-950/60">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {tab === 'inventory' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {[
                  { slot: 'Weapon', item: wpn },
                  { slot: 'Armor', item: arm },
                  { slot: 'Relic / Charm', item: gear },
                ].map((eq) => (
                  <div
                    key={eq.slot}
                    className="rounded-xl border border-slate-800 bg-slate-900/60 p-4"
                  >
                    <div className="text-xs text-slate-400">{eq.slot}</div>
                    <div className="text-sm font-semibold text-white mt-1">
                      {eq.item?.name || 'None'}
                    </div>
                    <div className="text-xs text-amber-300/90 mt-1">
                      {eq.item?.rarity} · {eq.item?.zoneOrigin}
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <h3 className="text-sm font-semibold text-slate-200 mb-3">Adventurer Pack</h3>
                <div className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900/50">
                  {player.inventory.map((entry) => {
                    const item = ITEM_BY_ID[entry.itemId];
                    if (!item) return null;
                    const isEquipped =
                      player.equipped.weaponId === item.id ||
                      player.equipped.armorId === item.id ||
                      player.equipped.gearId === item.id;
                    const isEquippable =
                      item.type === 'weapon' || item.type === 'armor' || item.type === 'gear';
                    const isConsumable = item.type === 'potion' || item.type === 'food';

                    return (
                      <div
                        key={entry.itemId}
                        className="flex items-center justify-between gap-4 px-4 py-3"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-white truncate">
                            {item.name}
                            <span className="ml-2 text-xs text-slate-400 font-mono-num">
                              ×{entry.quantity}
                            </span>
                          </div>
                          <div className="text-xs text-slate-400 mt-0.5 truncate">
                            {item.rarity} · {item.type} · {item.description}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {isEquippable && (
                            <button
                              type="button"
                              disabled={isEquipped}
                              onClick={() => onEquipItem(item.id)}
                              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                                isEquipped
                                  ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                                  : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                              }`}
                            >
                              {isEquipped ? 'Equipped' : 'Equip'}
                            </button>
                          )}
                          {isConsumable && (
                            <button
                              type="button"
                              onClick={() => onUseConsumable(item.id)}
                              className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold cursor-pointer whitespace-nowrap"
                            >
                              Use
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'kin' && (
            <div className="space-y-5">
              <div className="rounded-xl border border-emerald-700/50 bg-[#071816]/85 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-emerald-300 flex items-center gap-2">
                    <HeartHandshake className="w-4 h-4" />
                    Spirit-Kin Taming &amp; Companion Roster ({player.companions?.length || 0})
                  </h3>
                  <p className="text-xs text-slate-300 mt-1">
                    Weaken wild frontier beasts and throw a Meridian Binding Prism (<span className="font-mono text-sky-300">F</span>) to tame them. Deployed Spirit-Kin fight beside you, heal you, or boost harvests!
                  </p>
                </div>
                <div className="text-xs font-mono-num px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sky-300 shrink-0">
                  Binding Prisms: {getQty('item-binding-prism')}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {(player.companions || []).map((kin) => {
                  const isDeployed = player.activeCompanionUid === kin.uid;
                  const req = bondXpForNextLevel(kin.level);
                  const bondPct = Math.min(100, Math.round((kin.bondXp / Math.max(1, req)) * 100));
                  const canFeed = getQty('food-stew') > 0 || getQty('mat-sunleaf') > 0;
                  const rolePerk =
                    kin.role === 'vanguard'
                      ? 'Vanguard · Rapid companion strikes in battle'
                      : kin.role === 'mender'
                        ? 'Mender · Periodically heals your HP in the field'
                        : 'Gatherer · +35% bonus harvest yield & combat assist';

                  return (
                    <div
                      key={kin.uid}
                      className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                        isDeployed
                          ? 'border-emerald-500/80 bg-emerald-950/25'
                          : 'border-slate-800 bg-slate-900/60'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-white flex items-center gap-2">
                            <span
                              className="inline-block w-3 h-3 rounded-full"
                              style={{ backgroundColor: kin.accentColor }}
                            />
                            {kin.name}
                          </span>
                          <span className="text-xs font-mono-num text-emerald-300">
                            Kin Lv {kin.level}
                          </span>
                        </div>

                        <div className="text-xs text-sky-300 mt-1 font-medium">{rolePerk}</div>

                        <div className="mt-2.5 flex items-center gap-4 text-xs font-mono-num text-slate-300">
                          <span>HP {Math.ceil(kin.hp)}/{kin.maxHp}</span>
                          <span>ATK {kin.attack}</span>
                          <span className="capitalize">Origin: {kin.zoneId}</span>
                        </div>

                        <div className="mt-2">
                          <div className="flex justify-between text-[11px] font-mono-num text-slate-400">
                            <span>Bond XP</span>
                            <span>{kin.bondXp}/{req}</span>
                          </div>
                          <div className="mt-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                            <div className="h-full bg-sky-400" style={{ width: `${bondPct}%` }} />
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => onSelectCompanion(isDeployed ? null : kin.uid)}
                          className={`flex-1 min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                            isDeployed
                              ? 'bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700'
                              : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                          }`}
                        >
                          {isDeployed ? 'Recall to Sanctuary' : 'Deploy Beside You'}
                        </button>
                        <button
                          type="button"
                          disabled={!canFeed}
                          onClick={() => onFeedCompanion(kin.uid)}
                          title="Feed 1× Hearthfire Ration or Sunleaf Herb for +25 Bond XP"
                          className="min-h-[38px] px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          Feed (+Bond)
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'skills' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {SUB_SKILLS.map((sk) => {
                const st = player.skills[sk.id] || { level: 1, xp: 0 };
                const req = xpForSubSkill(st.level);
                const pct = Math.min(100, Math.round((st.xp / Math.max(1, req)) * 100));
                return (
                  <div
                    key={sk.id}
                    className="rounded-xl border border-slate-800 bg-slate-900/60 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-white">{sk.name}</span>
                      <span className="text-xs font-mono-num text-amber-400">
                        Lv {st.level} · {sk.category}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">{sk.description}</p>
                    <div className="mt-2.5 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-sky-400"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-400 mt-1.5 font-mono-num">
                      <span>{sk.bonusPerLevel}</span>
                      <span>
                        {st.xp}/{req} XP
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'craft' && (
            <div className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900/60">
              {RECIPES.map((rec) => {
                const resItem = ITEM_BY_ID[rec.resultItemId];
                const skLevel = player.skills[rec.skillId]?.level || 1;
                const hasSkill = skLevel >= rec.minSkillLevel;
                const hasMaterials = rec.ingredients.every(
                  (ing) => getQty(ing.itemId) >= ing.quantity
                );
                const canCraft = hasSkill && hasMaterials;

                return (
                  <div
                    key={rec.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5"
                  >
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {rec.resultQty}× {resItem?.name || rec.resultItemId}
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        Requires {rec.skillId} Lv {rec.minSkillLevel} (Yours: Lv {skLevel}) ·{' '}
                        {rec.ingredients
                          .map((ing) => {
                            const owned = getQty(ing.itemId);
                            const name = ITEM_BY_ID[ing.itemId]?.name || ing.itemId;
                            return `${name} (${owned}/${ing.quantity})`;
                          })
                          .join(' · ')}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canCraft}
                      onClick={() => onCraftRecipe(rec.id)}
                      className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                        canCraft
                          ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      Craft (+{rec.xpReward} XP)
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'quests' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-semibold text-white mb-2">
                  Active Chronicle ({player.story.activeNarrativeThread})
                </h3>
                {player.quests.filter((q) => q.status !== 'completed').length === 0 ? (
                  <p className="text-xs text-slate-400">
                    Speak with Warden Rowan or other NPCs in Sunhaven Bastion to begin a new chapter.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {player.quests
                      .filter((q) => q.status !== 'completed')
                      .map((q) => (
                        <div
                          key={q.id}
                          className="rounded-xl border border-slate-800 bg-slate-900/60 p-4"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-amber-300">{q.title}</span>
                            <span className="text-xs font-mono-num text-slate-300">
                              {q.status === 'ready'
                                ? 'Ready to Turn In'
                                : `${q.objective.currentCount}/${q.objective.requiredCount}`}
                            </span>
                          </div>
                          <p className="text-xs text-slate-300 mt-1">{q.objective.targetLabel}</p>
                          <p className="text-xs text-slate-400 mt-1">{q.narrativeHook}</p>
                        </div>
                      ))}
                  </div>
                )}
              </div>

              <div>
                <h3 className="text-sm font-semibold text-white mb-2">
                  Lore Journal ({player.story.loreEntries.length} entries)
                </h3>
                <div className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900/50">
                  {player.story.loreEntries
                    .slice()
                    .reverse()
                    .map((entry) => (
                      <div key={entry.id} className="px-4 py-3">
                        <div className="text-xs font-semibold text-sky-300">
                          Chapter {entry.chapter} · {entry.title}
                        </div>
                        <p className="text-xs text-slate-300 mt-0.5">{entry.summary}</p>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'guild' && (
            <GuildPanel
              player={player}
              guild={(player.guild as GuildState | null) ?? null}
              pendingInvites={(player.pendingGuildInvites as GuildInvite[]) ?? []}
              peers={peers}
              isOnlineConnected={isOnlineConnected}
              onCreateGuild={onCreateGuild}
              onInvitePlayer={onInviteGuildPlayer}
              onRespondInvite={onRespondGuildInvite}
              onSetMemberRole={onSetGuildRole}
              onKickMember={onKickGuildMember}
              onLeaveGuild={onLeaveGuild}
              onStoreItem={onStoreGuildItem}
              onWithdrawItem={onWithdrawGuildItem}
            />
          )}

          {tab === 'realms' && (
            <div className="space-y-6">
              <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-white">
                    World Connection Mode:{' '}
                    <span className={player.settings.onlineMode === false ? 'text-amber-400' : 'text-emerald-400'}>
                      {player.settings.onlineMode === false ? 'Offline Solo' : 'Online Multiplayer'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    {player.settings.onlineMode === false
                      ? 'Playing solo offline using Local Story Weaver / local saves with zero WebSocket traffic.'
                      : 'Connected to live WebSocket realms with synced players, bosses, chat, and online AI.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ onlineMode: player.settings.onlineMode === false })}
                  className={`min-h-[38px] px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 border transition-colors ${
                    player.settings.onlineMode === false
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-500'
                      : 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border-amber-500/40'
                  }`}
                >
                  {player.settings.onlineMode === false ? 'Switch to Online Mode' : 'Switch to Offline Solo'}
                </button>
              </div>

              <div className="rounded-xl border border-sky-800/40 bg-gradient-to-r from-sky-950/40 to-slate-900/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-white flex items-center gap-2">
                    <Globe className="w-4 h-4 text-sky-400" />
                    Play on Mobile &amp; PC (App Install, Studio Kits, Chrome)
                  </div>
                  <p className="text-xs text-slate-300 mt-1">
                    Install directly as a standalone app on Android, Apple iOS, or Desktop Chrome, or grab Android Studio and Xcode build kits.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDownloads(true)}
                  className="min-h-[38px] px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  Get Downloads
                </button>
              </div>

              <RealmBrowser
                currentRoomId={roomId}
                isOnlineConnected={isOnlineConnected}
                onSwitchRealm={onChangeRoom}
              />

              <div className="pt-2 border-t border-slate-800">
                <h3 className="text-sm font-semibold text-white mb-3">
                  Explorers in Current Realm ({peers.length})
                </h3>
                {peers.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    No other explorers are currently connected to {roomId}. Open another window or share your realm code to play together.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900/60">
                    {peers.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-4 px-4 py-3"
                      >
                        <div>
                          <div className="text-sm font-medium text-white">{p.name}</div>
                          <div className="text-xs text-slate-400 font-mono-num">
                            Lv {p.level} · {p.platform} · {p.zone}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setInspectedPeer(p)}
                          className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-sky-300 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          Inspect
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {inspectedPeer && (
                  <div className="mt-4 rounded-xl border border-sky-700/50 bg-slate-900 p-4 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-sm font-semibold text-sky-300">
                        {inspectedPeer.name} ({inspectedPeer.avatar?.title || 'Explorer'})
                      </div>
                      <div className="text-xs text-slate-300 mt-1 font-mono-num">
                        Level {inspectedPeer.level} · Build: {inspectedPeer.avatar?.bodyType || 'vanguard'} · Weapon: {inspectedPeer.avatar?.weaponStyle || 'greatsword'} · Platform: {inspectedPeer.platform}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setInspectedPeer(null)}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 text-xs text-slate-300 cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'map' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {ZONES.map((z) => {
                const here = player.currentZone === z.id;
                return (
                  <div
                    key={z.id}
                    className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-white">{z.name}</span>
                        <span className="text-xs font-mono-num text-amber-400">
                          Lv {z.recommendedLevel[0]}–{z.recommendedLevel[1]}
                        </span>
                      </div>
                      <div className="text-xs text-sky-300 mt-0.5">{z.subtitle}</div>
                      <p className="text-xs text-slate-400 mt-2">{z.description}</p>
                    </div>
                    <button
                      type="button"
                      disabled={here}
                      onClick={() => {
                        onTeleportZone(z.id);
                        onClose();
                      }}
                      className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                        here
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-800 cursor-default'
                          : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                      }`}
                    >
                      {here ? 'Current Region' : `Fast Travel to ${z.name}`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'settings' && (
            <div className="space-y-6">
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-4">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Shield className="w-4 h-4 text-emerald-400" />
                  Encrypted Cross-Device Save (.elderglen)
                </h3>

                <label className="flex items-center gap-2.5 text-xs text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={player.settings.encryptSaves}
                    onChange={(e) => onUpdateSettings({ encryptSaves: e.target.checked })}
                  />
                  Encrypt exported saves with AES-256 passphrase
                </label>

                <input
                  type="password"
                  value={exportPassphrase}
                  onChange={(e) => setExportPassphrase(e.target.value)}
                  placeholder="Optional encryption / decryption passphrase"
                  className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
                />

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => void handleExport()}
                    className="min-h-[40px] px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold flex items-center gap-2 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export Save
                  </button>
                  <label className="min-h-[40px] px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium flex items-center gap-2 cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-sky-400" />
                    Import Save
                    <input
                      type="file"
                      accept=".aether,.aetherx,.elderglen,.json"
                      onChange={handleImportFile}
                      className="hidden"
                    />
                  </label>
                </div>
                {saveMessage && <p className="text-xs text-emerald-400">{saveMessage}</p>}
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-3">
                <h3 className="text-sm font-semibold text-white">Online / Offline Mode &amp; Performance</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={player.settings.onlineMode !== false}
                      onChange={(e) => onUpdateSettings({ onlineMode: e.target.checked })}
                    />
                    Online Multiplayer &amp; Live AI Enabled
                  </label>
                  <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={player.settings.batterySaver}
                      onChange={(e) => onUpdateSettings({ batterySaver: e.target.checked })}
                    />
                    Battery Saver Mode (1x Pixel Ratio)
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <label className="block text-xs text-slate-300">
                    Offline Narrative Fallback
                    <select
                      value={player.settings.engineMode}
                      onChange={(e) =>
                        onUpdateSettings({
                          engineMode: e.target.value as LocalAiSettings['engineMode'],
                        })
                      }
                      className="mt-1 w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white"
                    >
                      <option value="local-weaver">Built-in Procedural Story Weaver</option>
                      <option value="local-ollama">Local Ollama Endpoint</option>
                    </select>
                  </label>

                  {player.settings.engineMode === 'local-ollama' && (
                    <label className="block text-xs text-slate-300">
                      Ollama Endpoint URL
                      <input
                        type="text"
                        value={player.settings.ollamaEndpoint}
                        onChange={(e) => onUpdateSettings({ ollamaEndpoint: e.target.value })}
                        placeholder="http://localhost:11434"
                        className="mt-1 w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white"
                      />
                    </label>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-3">
                <h3 className="text-sm font-semibold text-white flex items-center justify-between">
                  <span>Client &amp; Mobile Downloads</span>
                  <span className="text-[10px] text-amber-400 font-mono">v{VERSION_NAME} (Build {VERSION_CODE})</span>
                </h3>
                <p className="text-xs text-slate-400">
                  Install Elderglen directly on mobile or desktop, or download Android Studio (PG-13 / 18+), Xcode iOS, and Chrome launcher kits.
                </p>
                <button
                  type="button"
                  onClick={() => setShowDownloads(true)}
                  className="min-h-[40px] px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold flex items-center gap-2 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  View &amp; Download App Packages
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      {showDownloads && <DownloadsModal onClose={() => setShowDownloads(false)} />}
    </div>
  );
};
