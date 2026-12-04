export type PlatformKind = 'iOS' | 'Android' | 'Desktop';

export type BodyArchetype = 'vanguard' | 'mystic' | 'strider' | 'artisan';
export type HairStyleKind = 'crest' | 'flowing' | 'braided' | 'hooded';
export type WeaponStyleKind = 'greatsword' | 'aetherstaff' | 'twinblades' | 'warhammer';

export interface AvatarConfig {
  name: string;
  title: string;
  bodyType: BodyArchetype;
  skinTone: string;
  hairStyle: HairStyleKind;
  hairColor: string;
  armorPrimary: string;
  armorSecondary: string;
  cloakColor: string;
  weaponStyle: WeaponStyleKind;
  auraColor: string;
}

export type SkillCategory = 'Gathering' | 'Crafting' | 'Support' | 'Combat' | 'Utility';

export type SubSkillId =
  | 'botany'
  | 'mining'
  | 'timbercraft'
  | 'siphoning'
  | 'bladesmithing'
  | 'armorsmithing'
  | 'alchemy'
  | 'culinary'
  | 'restoration'
  | 'warding'
  | 'inspiration'
  | 'vanguard'
  | 'arcane'
  | 'volley'
  | 'cartography'
  | 'barter'
  | 'logistics'
  | 'chronostride';

export interface SubSkillDef {
  id: SubSkillId;
  name: string;
  category: SkillCategory;
  description: string;
  bonusPerLevel: string;
}

export interface SubSkillState {
  level: number;
  xp: number;
}

export type ItemRarity = 'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Mythic';
export type ItemType = 'weapon' | 'armor' | 'gear' | 'food' | 'potion' | 'material' | 'resource' | 'relic';

export interface ItemStats {
  attack?: number;
  defense?: number;
  maxHp?: number;
  speedBonus?: number;
  healHp?: number;
  healStamina?: number;
  tempAttackBoost?: number;
  tempDefenseBoost?: number;
}

export interface GameItem {
  id: string;
  name: string;
  type: ItemType;
  rarity: ItemRarity;
  value: number;
  description: string;
  zoneOrigin: string;
  stats?: ItemStats;
  color: string;
}

export interface InventoryEntry {
  itemId: string;
  quantity: number;
}

export interface CraftingRecipe {
  id: string;
  resultItemId: string;
  resultQty: number;
  skillId: SubSkillId;
  minSkillLevel: number;
  ingredients: Array<{ itemId: string; quantity: number }>;
  xpReward: number;
}

export interface LootDropEntry {
  itemId: string;
  rarity: ItemRarity;
  weight: number;
  minQty: number;
  maxQty: number;
}

export type ZoneId = 'sunhaven' | 'canopy' | 'siltstone' | 'frostspire' | 'voidrift';

export interface ZoneDef {
  id: ZoneId;
  name: string;
  subtitle: string;
  recommendedLevel: [number, number];
  isSafeZone: boolean;
  center: [number, number];
  radius: number;
  ambientColor: string;
  fogColor: string;
  groundTint: string;
  description: string;
}

export interface BuildingDef {
  id: string;
  name: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  roofColor: string;
  wallColor: string;
  purpose: string;
}

export interface ResourceNodeDef {
  id: string;
  name: string;
  zoneId: ZoneId;
  x: number;
  z: number;
  itemId: string;
  skillId: SubSkillId;
  color: string;
  kind: 'herb' | 'ore' | 'timber' | 'crystal';
}

export interface NpcDef {
  id: string;
  name: string;
  role: string;
  faction: string;
  zoneId: ZoneId;
  x: number;
  z: number;
  personality: string;
  hasShop: boolean;
  shopId?: string;
  cloakColor: string;
  accentColor: string;
  greetingSeed: string;
  referrals: string[];
}

export interface ShopStockEntry {
  itemId: string;
  priceMultiplier: number;
  minPlayerLevel: number;
}

export interface ShopDef {
  id: string;
  name: string;
  keeperName: string;
  zoneId: ZoneId;
  specialty: string;
  stock: ShopStockEntry[];
}

export interface MonsterTemplate {
  id: string;
  name: string;
  zoneId: ZoneId;
  isBoss: boolean;
  level: number;
  maxHp: number;
  attack: number;
  defense: number;
  xpReward: number;
  goldReward: [number, number];
  rarityTier: ItemRarity;
  bodyColor: string;
  accentColor: string;
  scale: number;
  speed: number;
  aggroRadius: number;
  leashRadius: number;
  spawnPoints: Array<[number, number]>;
  lootTable: LootDropEntry[];
}

export type QuestKind = 'talk' | 'gather' | 'hunt' | 'craft' | 'boss' | 'explore';

export interface QuestObjective {
  kind: QuestKind;
  targetId: string;
  targetLabel: string;
  requiredCount: number;
  currentCount: number;
}

export interface QuestDef {
  id: string;
  chapterNumber: number;
  title: string;
  giverNpcId: string;
  giverName: string;
  zoneId: ZoneId;
  narrativeHook: string;
  dialoguePrompt: string;
  objective: QuestObjective;
  rewardXp: number;
  rewardGold: number;
  rewardItemId?: string;
  rewardSkillId: SubSkillId;
  status: 'active' | 'ready' | 'completed';
  createdAt: number;
}

export interface StoryMemoryState {
  sagaChapter: number;
  totalQuestsCompleted: number;
  uniqueNpcsMet: string[];
  npcTalkCounts: Record<string, number>;
  discoveredZones: ZoneId[];
  bossesDefeated: Record<string, number>;
  loreEntries: Array<{
    id: string;
    chapter: number;
    title: string;
    summary: string;
    npcName: string;
    timestamp: number;
  }>;
  activeNarrativeThread: string;
}

export interface LocalAiSettings {
  onlineMode?: boolean;
  engineMode: 'local-weaver' | 'local-ollama';
  ollamaEndpoint: string;
  ollamaModel: string;
  encryptSaves: boolean;
  batterySaver: boolean;
  renderScale: number;
  touchControlsMode: 'auto' | 'always' | 'off';
  audioMuted: boolean;
}

export type CompanionRole = 'vanguard' | 'gatherer' | 'mender';

export type EmoteId = 'cheer' | 'salute' | 'meditate' | 'beckon' | 'warstance';

export type HitSplatKind =
  | 'melee'
  | 'arcane'
  | 'crit'
  | 'companion'
  | 'status'
  | 'heal'
  | 'damage';

export interface CompanionKinState {
  uid: string;
  templateId: string;
  name: string;
  zoneId: ZoneId;
  level: number;
  bondXp: number;
  hp: number;
  maxHp: number;
  attack: number;
  bodyColor: string;
  accentColor: string;
  scale: number;
  role: CompanionRole;
  capturedAt: number;
}

export type GuildRole = 'Leader' | 'Officer' | 'Member';

export interface GuildMember {
  id: string;
  name: string;
  role: GuildRole;
  level: number;
  joinedAt: number;
  online?: boolean;
}

export interface GuildInvite {
  id: string;
  guildId: string;
  guildName: string;
  guildTag: string;
  invitedById: string;
  invitedByName: string;
  targetPlayerId: string;
  targetPlayerName: string;
  createdAt: number;
}

export interface GuildVaultItem {
  itemId: string;
  quantity: number;
}

export type GuildLogAction =
  | 'created'
  | 'invited'
  | 'joined'
  | 'left'
  | 'promoted'
  | 'demoted'
  | 'kicked'
  | 'stored'
  | 'withdrawn';

export interface GuildLogEntry {
  id: string;
  action: GuildLogAction;
  actorId: string;
  actorName: string;
  targetName?: string;
  itemId?: string;
  itemName?: string;
  quantity?: number;
  detail: string;
  timestamp: number;
}

export interface GuildState {
  id: string;
  name: string;
  tag: string;
  description: string;
  createdAt: number;
  leaderId: string;
  members: GuildMember[];
  vault: GuildVaultItem[];
  logs: GuildLogEntry[];
}

export interface PlayerState {
  id: string;
  avatar: AvatarConfig;
  level: number;
  xp: number;
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  gold: number;
  position: { x: number; y: number; z: number; ry: number };
  currentZone: ZoneId;
  equipped: {
    weaponId: string;
    armorId: string;
    gearId: string;
  };
  inventory: InventoryEntry[];
  skills: Record<SubSkillId, SubSkillState>;
  quests: QuestDef[];
  companions: CompanionKinState[];
  activeCompanionUid: string | null;
  guild?: GuildState | null;
  pendingGuildInvites?: GuildInvite[];
  story: StoryMemoryState;
  settings: LocalAiSettings;
  lastSavedAt: number;
}

export interface MultiplayerPeer {
  id: string;
  name: string;
  level: number;
  platform: string;
  zone: string;
  x: number;
  y: number;
  z: number;
  ry: number;
  anim: string;
  avatar: Partial<AvatarConfig>;
}

export interface ChatMessage {
  id: string;
  name: string;
  text: string;
  timestamp: number;
  isSystem?: boolean;
}

export type WeatherState = 'Clear' | 'Rain' | 'Fog';

export interface WeatherStatusEffect {
  id: 'sunlit-vigor' | 'rain-chill' | 'mist-shroud';
  label: string;
  description: string;
  staminaRegenMultiplier: number;
  moveSpeedMultiplier: number;
  defenseDelta: number;
}

export interface WorldHudSnapshot {
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  zoneId: ZoneId;
  zoneName: string;
  weather: WeatherState;
  weatherEffect: WeatherStatusEffect | null;
  fps: number;
  nearbyNpcId: string | null;
  nearbyNpcName: string | null;
  nearbyResourceName: string | null;
  nearbyResourceId: string | null;
  activeEmote: EmoteId | null;
  bindingPrisms: number;
  nearbyBindableMonster: {
    uid: string;
    name: string;
    hpRatio: number;
    level: number;
  } | null;
  activeCompanion: {
    uid: string;
    name: string;
    level: number;
    bondXp: number;
    hp: number;
    maxHp: number;
    role: CompanionRole;
    accentColor: string;
  } | null;
  activeBoss: {
    id: string;
    name: string;
    hp: number;
    maxHp: number;
    level: number;
  } | null;
  playerPos: { x: number; z: number; ry: number };
  entitiesForRadar: Array<{
    id: string;
    kind: 'npc' | 'shop' | 'monster' | 'boss' | 'peer' | 'resource' | 'companion';
    x: number;
    z: number;
    label: string;
  }>;
}
