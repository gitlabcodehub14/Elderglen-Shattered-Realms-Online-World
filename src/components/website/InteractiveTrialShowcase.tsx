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
  const [heroAnim, setHeroAnim] = useState<'idle' | 'lunge' | 'emote'>('idle');
  const [beastRecoil, setBeastRecoil] = useState<boolean>(false);
  const [emoteText, setEmoteText] = useState<string | null>(null);
  const [tamedCompanion, setTamedCompanion] = useState<CompanionKinState | null>(null);
  const [combatFeedback, setCombatFeedback] = useState<string>(
    'Weaken the wild beast below 65% HP, then throw a Meridian Binding Prism.'
  );

  const splatCounter = useRef(0);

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
    setHeroAnim('lunge');
    setBeastRecoil(true);
    window.setTimeout(() => {
      setHeroAnim('idle');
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
    setEmoteText(null);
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

  const handleTriggerEmote = (label: string) => {
    setEmoteText(label);
    setHeroAnim('emote');
    window.setTimeout(() => {
      setHeroAnim('idle');
    }, 500);
    window.setTimeout(() => {
      setEmoteText((prev) => (prev === label ? null : prev));
    }, 1800);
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
            {/* Left Stage: Interactive Arena */}
            <div className="lg:col-span-7 flex flex-col justify-between rounded-xl bg-[#070a0f] border border-white/10 overflow-hidden">
              {/* Target Select Bar */}
              <div className="px-4 py-3 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3 bg-slate-950/70">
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

              {/* Arena Canvas */}
              <div className="relative h-64 sm:h-72 px-6 py-5 flex items-end justify-between overflow-hidden bg-[radial-gradient(circle_at_50%_20%,rgba(56,189,248,0.12),transparent_60%),linear-gradient(180deg,#080d16_0%,#0c1322_65%,#070a0f_100%)]">
                {/* Subtle Ground Meridian Rings */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-[linear-gradient(90deg,rgba(148,163,184,0.06)_1px,transparent_1px),linear-gradient(180deg,rgba(148,163,184,0.06)_1px,transparent_1px)] bg-[size:36px_18px] opacity-60"
                />

                {/* Left: Player + Spirit-Kin Companion */}
                <div
                  className={`relative z-10 flex items-end gap-3 mb-2 transition-transform ${
                    heroAnim === 'lunge'
                      ? 'animate-lunge-right'
                      : heroAnim === 'emote'
                        ? 'animate-emote-hop'
                        : ''
                  }`}
                >
                  {emoteText && (
                    <div className="absolute -top-12 left-2 px-2.5 py-1 rounded-md bg-slate-900/95 border border-amber-400/50 text-[11px] font-semibold text-amber-300 whitespace-nowrap shadow-lg">
                      {emoteText}
                    </div>
                  )}

                  {/* Adventurer Figure */}
                  <svg width="78" height="106" viewBox="0 0 80 110" aria-label="Wayfarer Hero">
                    <ellipse cx="40" cy="102" rx="22" ry="5" fill="rgba(0,0,0,0.45)" />
                    <path d="M26 48 L54 48 L58 92 L22 92 Z" fill="#1e293b" />
                    <rect x="28" y="42" width="24" height="36" rx="6" fill="#2563eb" />
                    <path d="M28 48 L52 48" stroke="#f59e0b" strokeWidth="4" />
                    <circle cx="40" cy="26" r="13" fill="#e2b494" />
                    <path d="M27 24 Q40 8 53 24 Z" fill="#3b2417" />
                    {/* Greatsword */}
                    <rect x="55" y="18" width="6" height="54" rx="2" fill="#cbd5e1" transform="rotate(14 58 45)" />
                    <rect x="49" y="64" width="16" height="5" rx="2" fill="#f59e0b" transform="rotate(14 58 66)" />
                  </svg>

                  {/* Companion Sprite */}
                  <svg width="46" height="54" viewBox="0 0 50 60" aria-label="Emberkin Companion">
                    <ellipse cx="25" cy="54" rx="14" ry="4" fill="rgba(0,0,0,0.4)" />
                    <circle cx="25" cy="34" r="14" fill="#0ea5e9" />
                    <polygon points="15,24 12,12 22,20" fill="#fbbf24" />
                    <polygon points="35,24 38,12 28,20" fill="#fbbf24" />
                    <circle cx="20" cy="33" r="2.3" fill="#ffffff" />
                    <circle cx="30" cy="33" r="2.3" fill="#ffffff" />
                  </svg>
                </div>

                {/* Right: Target Beast + Overhead Health Bar + Hit Splats */}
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
                  <div className="w-44 sm:w-52 mb-3 rounded-lg bg-slate-950/90 border border-white/10 p-2.5">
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
                      {/* 65% Binding Threshold Marker */}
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

                  {/* Beast Silhouette */}
                  <div className={beastRecoil ? 'animate-recoil-shake' : ''}>
                    <svg width="112" height="106" viewBox="0 0 120 110" aria-label={activeMonster.name}>
                      <ellipse cx="60" cy="100" rx="34" ry="7" fill="rgba(0,0,0,0.5)" />
                      {tamedCompanion && (
                        <circle
                          cx="60"
                          cy="58"
                          r="42"
                          fill="none"
                          stroke="#c084fc"
                          strokeWidth="2"
                          strokeDasharray="6 4"
                        />
                      )}
                      <ellipse cx="60" cy="64" rx="32" ry="26" fill={activeMonster.bodyColor} />
                      <polygon
                        points="38,44 26,18 50,36"
                        fill={activeMonster.accentColor}
                      />
                      <polygon
                        points="82,44 94,18 70,36"
                        fill={activeMonster.accentColor}
                      />
                      <circle cx="48" cy="58" r="4" fill="#fef08a" />
                      <circle cx="72" cy="58" r="4" fill="#fef08a" />
                      <path
                        d="M44 74 Q60 82 76 74"
                        fill="none"
                        stroke={activeMonster.accentColor}
                        strokeWidth="3"
                        strokeLinecap="round"
                      />
                    </svg>
                  </div>
                </div>
              </div>

              {/* Combat Status Strip */}
              <div className="px-4 py-3 border-t border-white/[0.08] bg-slate-950/90 text-xs text-slate-300 flex items-center justify-between gap-3">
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
                  <div className="flex items-center gap-1.5">
                    {['Wave!', 'Cheer!', 'Salute!'].map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => handleTriggerEmote(em)}
                        className="min-h-[34px] px-3 py-1 rounded-md bg-slate-900 hover:bg-slate-800 text-slate-200 border border-white/10 text-xs font-medium cursor-pointer"
                      >
                        {em.replace('!', '')}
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
