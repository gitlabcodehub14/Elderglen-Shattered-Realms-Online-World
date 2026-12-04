import React, { useMemo, useRef, useState } from 'react';
import {
  Play,
  Swords,
  Zap,
  Sparkles,
  RotateCcw,
  MessageSquare,
  Wifi,
  WifiOff,
  Send,
  CheckCircle2,
  Smile,
} from 'lucide-react';
import { MONSTERS, NPCS, ZONES, createStarterPlayerState } from '../../data/worldData';
import {
  SPIRIT_KIN_NAMES,
  computeCaptureChance,
  createCompanionFromMonster,
} from '../../engine/companionSystem';
import { generateNpcDialogue, type DialogueTurn } from '../../engine/localStoryWeaver';
import type { CompanionKinState, MonsterTemplate } from '../../types/game';

interface InteractiveTrialShowcaseProps {
  onPlayNow: () => void;
  onPlayWithCompanion: (companion: CompanionKinState) => void;
}

type ShowcaseMode = 'combat' | 'dialogue';
type PreviewEmoteType = 'wave' | 'cheer' | 'salute' | 'meditate' | null;

interface FloatingHitSplat {
  id: string;
  label: string;
  amount: string;
  toneClass: string;
  xOffset: number;
  yOffset: number;
}

const TRIAL_MONSTER_IDS = ['mon-mossback', 'mon-sandclaw', 'mon-glacier-wolf'];
const PREVIEW_NPC_IDS = ['npc-rowan', 'npc-brom', 'npc-lyra', 'npc-kaelen-sage'];

const QUICK_PROMPTS = [
  'What dangers stir beyond Sunhaven?',
  'Any crafting or gear advice?',
  'Tell me about the Shattered Realms.',
];

const EMOTE_OPTIONS: Array<{ id: Exclude<PreviewEmoteType, null>; label: string; caption: string }> = [
  { id: 'wave', label: 'Wave', caption: 'Hail, Explorer!' },
  { id: 'cheer', label: 'Cheer', caption: 'Victory Rally!' },
  { id: 'salute', label: 'Salute', caption: 'Concord Honor!' },
  { id: 'meditate', label: 'Meditate', caption: 'Focusing Aether...' },
];

export const InteractiveTrialShowcase: React.FC<InteractiveTrialShowcaseProps> = ({
  onPlayNow,
  onPlayWithCompanion,
}) => {
  const [mode, setMode] = useState<ShowcaseMode>('combat');

  // --- Combat & Spirit-Kin Binding Trial State ---
  const trialMonsters = useMemo(
    () =>
      TRIAL_MONSTER_IDS.map((id) => MONSTERS.find((m) => m.id === id)).filter(
        (m): m is MonsterTemplate => Boolean(m)
      ),
    []
  );

  const [selectedMonsterId, setSelectedMonsterId] = useState<string>(trialMonsters[0]?.id || 'mon-mossback');
  const activeMonster = useMemo(
    () => trialMonsters.find((m) => m.id === selectedMonsterId) || trialMonsters[0],
    [trialMonsters, selectedMonsterId]
  );

  const [monsterHp, setMonsterHp] = useState<number>(activeMonster.maxHp);
  const [comboStep, setComboStep] = useState<number>(0);
  const [hitSplats, setHitSplats] = useState<FloatingHitSplat[]>([]);
  const [heroLunging, setHeroLunging] = useState<boolean>(false);
  const [beastRecoil, setBeastRecoil] = useState<boolean>(false);
  const [activeEmote, setActiveEmote] = useState<PreviewEmoteType>(null);
  const [emoteCaption, setEmoteCaption] = useState<string | null>(null);
  const [tamedCompanion, setTamedCompanion] = useState<CompanionKinState | null>(null);
  const [combatFeedback, setCombatFeedback] = useState<string>(
    'Weaken the wild beast below 65% HP, then throw a Meridian Binding Prism.'
  );

  const splatCounter = useRef(0);
  const emoteTimerRef = useRef<number | null>(null);

  const pushSplat = (label: string, amount: string, toneClass: string, xSpread = 0, ySpread = 0) => {
    splatCounter.current += 1;
    const id = `splat-${Date.now()}-${splatCounter.current}`;
    const next: FloatingHitSplat = {
      id,
      label,
      amount,
      toneClass,
      xOffset: xSpread,
      yOffset: ySpread,
    };
    setHitSplats((prev) => [...prev.slice(-5), next]);
    window.setTimeout(() => {
      setHitSplats((prev) => prev.filter((s) => s.id !== id));
    }, 1150);
  };

  const triggerHeroLunge = () => {
    setActiveEmote(null);
    setEmoteCaption(null);
    setHeroLunging(true);
    setBeastRecoil(true);
    window.setTimeout(() => {
      setHeroLunging(false);
      setBeastRecoil(false);
    }, 260);
  };

  const resetEncounter = (nextMonsterId?: string) => {
    const target =
      (nextMonsterId && trialMonsters.find((m) => m.id === nextMonsterId)) || activeMonster;
    if (nextMonsterId) {
      setSelectedMonsterId(nextMonsterId);
    }
    setMonsterHp(target.maxHp);
    setComboStep(0);
    setHitSplats([]);
    setTamedCompanion(null);
    setActiveEmote(null);
    setEmoteCaption(null);
    setCombatFeedback(
      `Facing ${target.name} (Lv ${target.level}). Strike to weaken below 65% HP before binding.`
    );
  };

  const handleQuickStrike = () => {
    if (tamedCompanion || monsterHp <= 0) {
      resetEncounter();
      return;
    }
    const nextCombo = (comboStep % 3) + 1;
    setComboStep(nextCombo);
    triggerHeroLunge();

    const baseDmg = Math.max(12, Math.round(activeMonster.maxHp * 0.16));
    const isCrit = nextCombo === 3;
    const dmg = isCrit ? Math.round(baseDmg * 1.65) : baseDmg;
    const kinAssist = Math.max(5, Math.round(activeMonster.maxHp * 0.06));
    const total = dmg + kinAssist;
    const nextHp = Math.max(1, monsterHp - total);
    setMonsterHp(nextHp);

    pushSplat(
      isCrit ? 'CRIT' : `Combo ${nextCombo}`,
      `-${dmg}`,
      isCrit
        ? 'bg-amber-500/95 text-slate-950 border-amber-300'
        : 'bg-slate-900/95 text-white border-slate-400/50',
      -12,
      0
    );
    window.setTimeout(() => {
      pushSplat(
        'Emberkin',
        `-${kinAssist}`,
        'bg-emerald-950/95 text-emerald-300 border-emerald-400/60',
        26,
        14
      );
    }, 110);

    const pct = Math.round((nextHp / activeMonster.maxHp) * 100);
    setCombatFeedback(
      pct <= 65
        ? `${activeMonster.name} weakened to ${pct}% HP — Meridian Binding Prism ready!`
        : `${activeMonster.name} is at ${pct}% HP. Land another strike to unlock peak bind odds.`
    );
  };

  const handleArcaneSurge = () => {
    if (tamedCompanion || monsterHp <= 0) {
      resetEncounter();
      return;
    }
    setComboStep(0);
    triggerHeroLunge();

    const surgeDmg = Math.max(22, Math.round(activeMonster.maxHp * 0.28));
    const nextHp = Math.max(1, monsterHp - surgeDmg);
    setMonsterHp(nextHp);

    pushSplat(
      'Arcane',
      `-${surgeDmg}`,
      'bg-sky-950/95 text-sky-300 border-sky-400/70',
      4,
      -8
    );

    const pct = Math.round((nextHp / activeMonster.maxHp) * 100);
    setCombatFeedback(
      pct <= 65
        ? `Arcane Surge dropped HP to ${pct}% — throw your Binding Prism now!`
        : `Arcane Surge struck for ${surgeDmg} damage (${pct}% HP left).`
    );
  };

  const handleThrowPrism = () => {
    if (tamedCompanion) return;
    const ratio = monsterHp / activeMonster.maxHp;
    const chance = computeCaptureChance(monsterHp, activeMonster.maxHp, false);
    const pctOdds = Math.round(chance * 100);

    if (ratio > 0.65) {
      pushSplat(
        'Resisted',
        `${pctOdds}% Odds`,
        'bg-rose-950/95 text-rose-200 border-rose-400/60',
        0,
        -6
      );
      setCombatFeedback(
        `${activeMonster.name} is still strong (${Math.round(ratio * 100)}% HP). Weaken below 65% HP first!`
      );
      return;
    }

    const boundKin = createCompanionFromMonster(activeMonster);
    setTamedCompanion(boundKin);
    pushSplat(
      'Bound!',
      boundKin.name,
      'bg-purple-950/95 text-purple-200 border-purple-400',
      0,
      -10
    );
    setCombatFeedback(
      `${boundKin.name} bonded with you! Launch directly into Elderglen with this Spirit-Kin at your side.`
    );
  };

  const handleTriggerEmote = (emote: (typeof EMOTE_OPTIONS)[number]) => {
    if (emoteTimerRef.current) {
      window.clearTimeout(emoteTimerRef.current);
    }
    setHeroLunging(false);
    setActiveEmote(emote.id);
    setEmoteCaption(emote.caption);
    emoteTimerRef.current = window.setTimeout(() => {
      setActiveEmote(null);
      setEmoteCaption(null);
    }, 1750);
  };

  // --- NPC Dual-Mode Dialogue Preview State ---
  const previewNpcs = useMemo(
    () => NPCS.filter((n) => PREVIEW_NPC_IDS.includes(n.id)),
    []
  );
  const [selectedNpcId, setSelectedNpcId] = useState<string>(previewNpcs[0]?.id || 'npc-rowan');
  const [previewOnlineMode, setPreviewOnlineMode] = useState<boolean>(true);
  const [promptInput, setPromptInput] = useState<string>('');
  const [isLoadingDialogue, setIsLoadingDialogue] = useState<boolean>(false);
  const [dialogueTurn, setDialogueTurn] = useState<DialogueTurn | null>(null);

  const selectedNpc = useMemo(
    () => previewNpcs.find((n) => n.id === selectedNpcId) || previewNpcs[0],
    [previewNpcs, selectedNpcId]
  );

  const runDialoguePreview = async (message: string) => {
    setIsLoadingDialogue(true);
    const previewPlayer = createStarterPlayerState({
      name: 'Traveler',
      title: 'Frontier Scout',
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
    previewPlayer.level = 5;
    previewPlayer.settings.onlineMode = previewOnlineMode;

    const turn = await generateNpcDialogue(previewPlayer, selectedNpc, message);
    setDialogueTurn(turn);
    setIsLoadingDialogue(false);
  };

  const hpPercent = Math.round((monsterHp / activeMonster.maxHp) * 100);
  const bindOddsPercent = Math.round(
    computeCaptureChance(monsterHp, activeMonster.maxHp, false) * 100
  );
  const activeZone = ZONES.find((z) => z.id === activeMonster.zoneId);
  const spiritKinPreviewMeta = SPIRIT_KIN_NAMES[activeMonster.id];

  return (
    <section
      aria-label="Interactive Frontier Preview"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
    >
      <div className="pro-surface rounded-xl overflow-hidden">
        {/* Top Bar inside Showcase */}
        <div className="px-6 py-5 border-b border-white/[0.08] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-mono-num uppercase tracking-[0.2em] text-amber-400">
              Interactive World Preview
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-white font-display">
              Test Combat, Binding &amp; Story Weaver Live
            </h2>
          </div>

          {/* Mode Segmented Toggle */}
          <div
            role="tablist"
            aria-label="Preview mode selector"
            className="inline-flex items-center p-1 rounded-lg bg-slate-950/90 border border-white/10 self-start lg:self-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'combat'}
              onClick={() => setMode('combat')}
              className={`min-h-[40px] px-4 py-1.5 rounded-md text-xs font-semibold uppercase tracking-wider flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'combat'
                  ? 'bg-amber-500 text-slate-950 font-bold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Swords className="w-3.5 h-3.5 shrink-0" />
              <span>Combat &amp; Binding</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'dialogue'}
              onClick={() => {
                setMode('dialogue');
                if (!dialogueTurn) {
                  void runDialoguePreview('');
                }
              }}
              className={`min-h-[40px] px-4 py-1.5 rounded-md text-xs font-semibold uppercase tracking-wider flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'dialogue'
                  ? 'bg-sky-500 text-slate-950 font-bold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5 shrink-0" />
              <span>NPC Dialogue &amp; Story</span>
            </button>
          </div>
        </div>

        {/* Mode 1: Playable Combat & Binding Trial */}
        {mode === 'combat' && (
          <div className="p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
            {/* Left Stage: Interactive High-Art Battle Clearing */}
            <div className="lg:col-span-7 flex flex-col justify-between rounded-xl bg-[#070a0f] border border-white/10 overflow-hidden">
              {/* Target Select Bar */}
              <div className="px-4 py-3 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3 bg-slate-950/85">
                <div className="flex flex-wrap items-center gap-1.5">
                  {trialMonsters.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => resetEncounter(m.id)}
                      className={`min-h-[34px] px-3 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        m.id === activeMonster.id
                          ? 'bg-slate-800 text-amber-300 border border-amber-400/40'
                          : 'text-slate-400 hover:text-white hover:bg-slate-900'
                      }`}
                    >
                      {m.name} · Lv {m.level}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => resetEncounter()}
                  className="min-h-[34px] px-2.5 py-1 rounded-md text-xs text-slate-400 hover:text-white hover:bg-slate-900 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              </div>

              {/* Painterly Key Art Arena Stage */}
              <div className="relative h-72 sm:h-80 px-5 sm:px-8 py-5 flex items-end justify-between overflow-hidden bg-slate-950">
                <img
                  src="/src/assets/images/frontier_trial_arena_1796407796785.jpg"
                  alt="Meridian Woodland Battle Arena"
                  className="absolute inset-0 w-full h-full object-cover opacity-80"
                  referrerPolicy="no-referrer"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#070a0f] via-[#070a0f]/40 to-[#070a0f]/55"
                />

                {/* Left: Articulated Player Rig + Emberkin Companion */}
                <div
                  className={`relative z-10 flex items-end gap-3 mb-2 transition-transform ${
                    heroLunging
                      ? 'animate-lunge-right'
                      : activeEmote === 'cheer'
                        ? 'animate-emote-cheer'
                        : activeEmote === 'meditate'
                          ? 'animate-emote-meditate'
                          : ''
                  }`}
                >
                  {emoteCaption && (
                    <div className="absolute -top-11 left-1 px-3 py-1 rounded-md bg-slate-950/95 border border-amber-400/60 text-[11px] font-bold text-amber-300 whitespace-nowrap shadow-xl">
                      {emoteCaption}
                    </div>
                  )}

                  {/* Articulated Shaded Adventurer SVG */}
                  <svg
                    width="96"
                    height="122"
                    viewBox="0 0 96 124"
                    className="overflow-visible drop-shadow-[0_12px_14px_rgba(0,0,0,0.85)]"
                    aria-label="Wayfarer Hero"
                  >
                    <defs>
                      <linearGradient id="heroTunic" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#3b82f6" />
                        <stop offset="100%" stopColor="#1e3a8a" />
                      </linearGradient>
                      <linearGradient id="bladeSteel" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#f8fafc" />
                        <stop offset="50%" stopColor="#94a3b8" />
                        <stop offset="100%" stopColor="#38bdf8" />
                      </linearGradient>
                    </defs>

                    {/* Meditate Aura Ring */}
                    {activeEmote === 'meditate' && (
                      <ellipse
                        cx="44"
                        cy="112"
                        rx="34"
                        ry="10"
                        fill="none"
                        stroke="#38bdf8"
                        strokeWidth="2.5"
                        className="animate-emote-aura"
                      />
                    )}
                    {/* Ground Shadow */}
                    <ellipse cx="44" cy="114" rx="25" ry="6" fill="rgba(0,0,0,0.55)" />

                    {/* Cloak & Boots */}
                    <path d="M26 50 L62 50 L68 102 L20 102 Z" fill="#0f172a" />
                    <rect x="30" y="88" width="11" height="22" rx="3" fill="#334155" />
                    <rect x="47" y="88" width="11" height="22" rx="3" fill="#334155" />

                    {/* Left Articulated Arm (Waves or Cheers) */}
                    <g
                      className={
                        activeEmote === 'wave'
                          ? 'animate-emote-wave-arm'
                          : activeEmote === 'cheer'
                            ? 'animate-emote-cheer-arm-l'
                            : ''
                      }
                    >
                      <rect x="19" y="45" width="11" height="30" rx="5" fill="#1d4ed8" />
                      <circle cx="24" cy="76" r="5" fill="#e2b494" />
                    </g>

                    {/* Torso & Pauldrons */}
                    <rect x="28" y="42" width="32" height="46" rx="8" fill="url(#heroTunic)" />
                    <path d="M28 52 L60 52" stroke="#f59e0b" strokeWidth="4" />
                    <ellipse cx="28" cy="46" rx="8" ry="6" fill="#f59e0b" />
                    <ellipse cx="60" cy="46" rx="8" ry="6" fill="#f59e0b" />

                    {/* Head & Hair Crest */}
                    <circle cx="44" cy="27" r="14" fill="#e2b494" />
                    <path d="M30 24 Q44 6 58 24 L56 17 Q44 10 32 17 Z" fill="#451a03" />
                    <circle cx="40" cy="26" r="1.8" fill="#0f172a" />
                    <circle cx="49" cy="26" r="1.8" fill="#0f172a" />

                    {/* Right Articulated Sword Arm (Cheers, Salutes, or Strikes) */}
                    <g
                      className={
                        activeEmote === 'cheer'
                          ? 'animate-emote-cheer-arm-r'
                          : activeEmote === 'salute'
                            ? 'animate-emote-salute-arm'
                            : ''
                      }
                    >
                      <rect x="57" y="45" width="11" height="28" rx="5" fill="#1d4ed8" />
                      <circle cx="63" cy="74" r="5" fill="#e2b494" />
                      <g transform="translate(65, 22) rotate(14)">
                        <polygon points="0,0 7,0 9,52 3.5,60 -2,52" fill="url(#bladeSteel)" />
                        <rect x="-5" y="48" width="17" height="5" rx="2" fill="#f59e0b" />
                        <rect x="1.5" y="53" width="4" height="10" rx="1.5" fill="#78350f" />
                      </g>
                    </g>
                  </svg>

                  {/* Shaded Spirit-Kin Companion */}
                  <svg
                    width="54"
                    height="64"
                    viewBox="0 0 60 70"
                    className="drop-shadow-[0_10px_12px_rgba(0,0,0,0.85)]"
                    aria-label="Emberkin Companion"
                  >
                    <defs>
                      <radialGradient id="kinOrb" cx="40%" cy="35%" r="65%">
                        <stop offset="0%" stopColor="#7dd3fc" />
                        <stop offset="100%" stopColor="#0284c7" />
                      </radialGradient>
                    </defs>
                    <ellipse cx="30" cy="62" rx="16" ry="5" fill="rgba(0,0,0,0.45)" />
                    <path d="M16 40 Q8 28 14 16 Q24 24 22 36 Z" fill="#f59e0b" />
                    <path d="M44 40 Q52 28 46 16 Q36 24 38 36 Z" fill="#f59e0b" />
                    <circle cx="30" cy="40" r="16" fill="url(#kinOrb)" stroke="#bae6fd" strokeWidth="1.5" />
                    <circle cx="24" cy="38" r="2.8" fill="#ffffff" />
                    <circle cx="36" cy="38" r="2.8" fill="#ffffff" />
                    <circle cx="24.6" cy="38" r="1.2" fill="#0f172a" />
                    <circle cx="36.6" cy="38" r="1.2" fill="#0f172a" />
                    <polygon points="30,10 34,18 30,22 26,18" fill="#fde047" />
                  </svg>
                </div>

                {/* Right: Detailed Beast + Overhead Health Bar + Hit Splats */}
                <div className="relative z-10 flex flex-col items-center mb-2">
                  {/* Floating Hit Splats */}
                  <div className="pointer-events-none absolute -top-6 inset-x-0 h-28">
                    {hitSplats.map((splat) => (
                      <div
                        key={splat.id}
                        style={{
                          left: `calc(50% + ${splat.xOffset}px)`,
                          top: `${splat.yOffset}px`,
                        }}
                        className={`animate-hit-splat absolute px-2.5 py-1 rounded-md border text-xs font-bold font-mono-num whitespace-nowrap shadow-lg flex items-center gap-1.5 ${splat.toneClass}`}
                      >
                        <span className="opacity-80 text-[10px] uppercase">{splat.label}</span>
                        <span>{splat.amount}</span>
                      </div>
                    ))}
                  </div>

                  {/* Overhead Health & Bind Threshold Gauge */}
                  <div className="w-44 sm:w-52 mb-3 rounded-lg bg-slate-950/92 border border-white/15 p-2.5 shadow-xl backdrop-blur-sm">
                    <div className="flex items-center justify-between text-[11px] font-semibold mb-1.5">
                      <span className="text-white truncate">{activeMonster.name}</span>
                      <span className="font-mono-num text-slate-300 shrink-0">
                        {tamedCompanion ? 'BOUND' : `${monsterHp}/${activeMonster.maxHp}`}
                      </span>
                    </div>
                    <div className="relative h-2.5 w-full rounded bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-200 ${
                          tamedCompanion
                            ? 'bg-purple-400'
                            : hpPercent <= 65
                              ? 'bg-emerald-400'
                              : 'bg-rose-500'
                        }`}
                        style={{ width: `${tamedCompanion ? 100 : hpPercent}%` }}
                      />
                      {!tamedCompanion && (
                        <div
                          title="65% Bind Threshold"
                          className="absolute top-0 bottom-0 w-0.5 bg-amber-300"
                          style={{ left: '65%' }}
                        />
                      )}
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[10px] font-mono-num text-slate-400">
                      <span>{activeZone?.name}</span>
                      <span className={hpPercent <= 65 ? 'text-emerald-300 font-semibold' : ''}>
                        {tamedCompanion ? 'Spirit-Kin Ally' : `Bind Odds: ${bindOddsPercent}%`}
                      </span>
                    </div>
                  </div>

                  {/* Multi-Layered Frontier Beast SVG */}
                  <div className={beastRecoil ? 'animate-recoil-shake' : ''}>
                    <svg
                      width="132"
                      height="118"
                      viewBox="0 0 132 118"
                      className="drop-shadow-[0_14px_16px_rgba(0,0,0,0.85)]"
                      aria-label={activeMonster.name}
                    >
                      <defs>
                        <radialGradient id="beastShell" cx="42%" cy="35%" r="65%">
                          <stop offset="0%" stopColor={activeMonster.accentColor} stopOpacity="0.85" />
                          <stop offset="45%" stopColor={activeMonster.bodyColor} />
                          <stop offset="100%" stopColor="#090d14" />
                        </radialGradient>
                      </defs>
                      <ellipse cx="66" cy="108" rx="40" ry="8" fill="rgba(0,0,0,0.55)" />
                      {tamedCompanion && (
                        <circle
                          cx="66"
                          cy="64"
                          r="48"
                          fill="none"
                          stroke="#c084fc"
                          strokeWidth="2.5"
                          strokeDasharray="7 4"
                        />
                      )}
                      {/* Back Spines / Wings */}
                      <polygon points="44,34 66,8 88,34" fill={activeMonster.accentColor} opacity="0.85" />
                      {/* Legs */}
                      <rect x="38" y="80" width="14" height="24" rx="5" fill={activeMonster.bodyColor} />
                      <rect x="80" y="80" width="14" height="24" rx="5" fill={activeMonster.bodyColor} />
                      {/* Armored Body */}
                      <ellipse
                        cx="66"
                        cy="66"
                        rx="38"
                        ry="30"
                        fill="url(#beastShell)"
                        stroke={activeMonster.accentColor}
                        strokeWidth="1.5"
                      />
                      {/* Horns */}
                      <path d="M40 46 Q24 22 36 14 Q46 28 52 40 Z" fill={activeMonster.accentColor} />
                      <path d="M92 46 Q108 22 96 14 Q86 28 80 40 Z" fill={activeMonster.accentColor} />
                      {/* Brow Plates & Glowing Eyes */}
                      <polygon points="44,54 58,60 44,64" fill="#fef08a" />
                      <polygon points="88,54 74,60 88,64" fill="#fef08a" />
                      <path
                        d="M46 78 Q66 86 86 78"
                        fill="none"
                        stroke={activeMonster.accentColor}
                        strokeWidth="3.5"
                        strokeLinecap="round"
                      />
                    </svg>
                  </div>
                </div>
              </div>

              {/* Combat Status Strip */}
              <div className="px-4 py-3 border-t border-white/[0.08] bg-slate-950/95 text-xs text-slate-300 flex items-center justify-between gap-3">
                <span>{combatFeedback}</span>
                {comboStep > 0 && !tamedCompanion && (
                  <span className="font-mono-num text-amber-400 font-semibold whitespace-nowrap shrink-0">
                    {comboStep}x Combo
                  </span>
                )}
              </div>
            </div>

            {/* Right Controls & Spirit-Kin Unlock Panel */}
            <div className="lg:col-span-5 flex flex-col justify-between space-y-5">
              <div className="space-y-4">
                <div className="space-y-1">
                  <div className="text-xs font-mono-num uppercase tracking-wider text-emerald-400">
                    {activeMonster.rarityTier} Wild Beast · Transforms into{' '}
                    {spiritKinPreviewMeta?.name || `${activeMonster.name} Kin`}
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Every strike fires color-coded hit splats and your Emberkin automatically assists. Once weakened below 65% HP, throw a Meridian Binding Prism to recruit the beast as your permanent ally.
                  </p>
                </div>

                {/* Primary Combat Buttons */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
                  <button
                    type="button"
                    onClick={handleQuickStrike}
                    className="min-h-[46px] px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white border border-white/15 text-xs font-semibold uppercase tracking-wider flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Swords className="w-4 h-4 text-amber-400" />
                      <span>Quick Strike (3-Hit Combo)</span>
                    </span>
                    <span className="font-mono-num text-slate-400">J</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleArcaneSurge}
                    className="min-h-[46px] px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white border border-sky-400/30 text-xs font-semibold uppercase tracking-wider flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Zap className="w-4 h-4 text-sky-400" />
                      <span>Arcane Surge Burst</span>
                    </span>
                    <span className="font-mono-num text-sky-400">K</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleThrowPrism}
                    disabled={Boolean(tamedCompanion)}
                    className={`min-h-[46px] px-4 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center justify-between transition-colors cursor-pointer ${
                      tamedCompanion
                        ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-500/40 cursor-default'
                        : hpPercent <= 65
                          ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/20'
                          : 'bg-slate-900 hover:bg-slate-800 text-slate-200 border border-white/15'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4" />
                      <span>
                        {tamedCompanion
                          ? `${tamedCompanion.name} Bound`
                          : 'Throw Binding Prism'}
                      </span>
                    </span>
                    <span className="font-mono-num">{bindOddsPercent}%</span>
                  </button>
                </div>

                {/* Emote Trigger Strip */}
                <div className="pt-2 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-slate-400 flex items-center gap-1.5">
                    <Smile className="w-3.5 h-3.5 text-purple-400" />
                    <span>Character Emotes</span>
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {EMOTE_OPTIONS.map((em) => (
                      <button
                        key={em.id}
                        type="button"
                        onClick={() => handleTriggerEmote(em)}
                        className={`min-h-[34px] px-3 py-1 rounded-md border text-xs font-semibold transition-colors cursor-pointer ${
                          activeEmote === em.id
                            ? 'bg-amber-500 text-slate-950 border-amber-400'
                            : 'bg-slate-900 hover:bg-slate-800 text-slate-200 border-white/10'
                        }`}
                      >
                        {em.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Claim & Enter Full World CTA */}
              {tamedCompanion ? (
                <button
                  type="button"
                  onClick={() => onPlayWithCompanion(tamedCompanion)}
                  className="w-full min-h-[52px] px-5 py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-lg shadow-amber-500/20"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Enter Realms with {tamedCompanion.name}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onPlayNow}
                  className="w-full min-h-[52px] px-5 py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Launch Full 3D Adventure</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Mode 2: Dual-Engine NPC Dialogue Preview (Online vs Offline Story Weaver) */}
        {mode === 'dialogue' && (
          <div className="p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
            <div className="lg:col-span-5 space-y-5">
              <div className="space-y-2">
                <div className="text-xs font-mono-num uppercase tracking-wider text-sky-400">
                  1. Choose Frontier NPC
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {previewNpcs.map((npc) => (
                    <button
                      key={npc.id}
                      type="button"
                      onClick={() => {
                        setSelectedNpcId(npc.id);
                        setDialogueTurn(null);
                      }}
                      className={`p-3 rounded-lg text-left border transition-colors cursor-pointer ${
                        npc.id === selectedNpc.id
                          ? 'bg-slate-800/90 border-sky-400/50 text-white'
                          : 'bg-slate-950/70 border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <div className="text-xs font-bold truncate">{npc.name}</div>
                      <div className="text-[11px] text-slate-400 truncate">{npc.role}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-mono-num uppercase tracking-wider text-amber-400">
                  2. Toggle Online AI or Offline Story Weaver
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewOnlineMode(true)}
                    className={`min-h-[42px] px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 border cursor-pointer ${
                      previewOnlineMode
                        ? 'bg-emerald-950/70 border-emerald-400/50 text-emerald-300'
                        : 'bg-slate-950/70 border-white/10 text-slate-400'
                    }`}
                  >
                    <Wifi className="w-3.5 h-3.5" />
                    <span>Online Mode</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewOnlineMode(false)}
                    className={`min-h-[42px] px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 border cursor-pointer ${
                      !previewOnlineMode
                        ? 'bg-amber-950/70 border-amber-400/50 text-amber-300'
                        : 'bg-slate-950/70 border-white/10 text-slate-400'
                    }`}
                  >
                    <WifiOff className="w-3.5 h-3.5" />
                    <span>Offline Story Weaver</span>
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-mono-num uppercase tracking-wider text-slate-400">
                  3. Ask a Question
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_PROMPTS.map((qp) => (
                    <button
                      key={qp}
                      type="button"
                      onClick={() => {
                        setPromptInput(qp);
                        void runDialoguePreview(qp);
                      }}
                      className="px-3 py-1.5 rounded-md bg-slate-900 hover:bg-slate-800 border border-white/10 text-xs text-slate-200 cursor-pointer"
                    >
                      {qp}
                    </button>
                  ))}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void runDialoguePreview(promptInput);
                  }}
                  className="flex gap-2 pt-1"
                >
                  <input
                    type="text"
                    value={promptInput}
                    onChange={(e) => setPromptInput(e.target.value)}
                    placeholder={`Speak to ${selectedNpc.name}...`}
                    className="flex-1 min-h-[42px] rounded-lg bg-slate-950 border border-white/15 px-3 text-xs text-white focus:outline-none focus:border-sky-400"
                  />
                  <button
                    type="submit"
                    disabled={isLoadingDialogue}
                    className="min-h-[42px] px-4 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Ask</span>
                  </button>
                </form>
              </div>
            </div>

            {/* Right Live Output Panel */}
            <div className="lg:col-span-7 rounded-xl bg-[#070a0f] border border-white/10 p-6 flex flex-col justify-between space-y-5">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
                  <div>
                    <div className="text-base font-bold text-white">{selectedNpc.name}</div>
                    <div className="text-xs text-slate-400">
                      {selectedNpc.role} · {selectedNpc.faction}
                    </div>
                  </div>
                  <div className="text-xs font-mono-num text-amber-400">
                    {isLoadingDialogue
                      ? 'Generating...'
                      : dialogueTurn?.engineLabel || (previewOnlineMode ? 'Online Mode Ready' : 'Offline Story Weaver')}
                  </div>
                </div>

                <div className="text-sm sm:text-base text-slate-200 leading-relaxed min-h-[84px]">
                  {isLoadingDialogue
                    ? 'Consulting the Meridian Chronicle...'
                    : dialogueTurn?.npcReply || selectedNpc.greetingSeed}
                </div>

                {dialogueTurn?.offeredQuest && (
                  <div className="rounded-lg bg-slate-900/90 border border-amber-500/30 p-4 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-mono-num">
                      <span className="text-amber-400 font-semibold uppercase tracking-wider">
                        Dynamic Story Weaver Quest
                      </span>
                      <span className="text-emerald-300">
                        +{dialogueTurn.offeredQuest.rewardXp} XP · +{dialogueTurn.offeredQuest.rewardGold}g
                      </span>
                    </div>
                    <div className="text-sm font-bold text-white">
                      {dialogueTurn.offeredQuest.title}
                    </div>
                    <div className="text-xs text-slate-300">
                      Objective: {dialogueTurn.offeredQuest.objective.targetLabel}
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08]">
                <span className="text-xs text-slate-400">
                  Every quest chapter &amp; companion carries directly into full gameplay.
                </span>
                <button
                  type="button"
                  onClick={onPlayNow}
                  className="min-h-[44px] px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Play Full Adventure</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
