import React, { useEffect, useState } from 'react';
import {
  Play,
  Download,
  Users,
  Compass,
  ArrowRight,
  Shield,
  Sparkles,
  Swords,
  HeartPulse,
  Smile,
} from 'lucide-react';
import { VERSION_NAME } from '../../version';
import type { CompanionKinState } from '../../types/game';
import type { WebsiteTab } from './WebsiteNavbar';
import { InteractiveTrialShowcase } from './InteractiveTrialShowcase';

interface HomePageProps {
  onPlayNow: () => void;
  onPlayWithCompanion: (companion: CompanionKinState) => void;
  onSelectTab: (tab: WebsiteTab) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  onPlayNow,
  onPlayWithCompanion,
  onSelectTab,
}) => {
  const [activeRooms, setActiveRooms] = useState<number>(1);

  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json())
      .then((data) => {
        if (data.ok) {
          setActiveRooms(Math.max(1, Number(data.rooms || 1)));
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-16 lg:space-y-24 pb-20">
      {/* Cinematic Split Hero */}
      <section className="relative overflow-hidden pt-10 pb-12 lg:pt-16 lg:pb-20 border-b border-white/[0.06] bg-[radial-gradient(ellipse_at_top_right,rgba(245,158,11,0.09),transparent_52%),radial-gradient(ellipse_at_bottom_left,rgba(16,185,129,0.08),transparent_48%)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left Column */}
            <div className="lg:col-span-6 space-y-6 text-left">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs uppercase tracking-[0.18em] text-slate-400 font-mono-num">
                <span className="text-amber-400 font-semibold">v{VERSION_NAME}</span>
                <span aria-hidden="true">·</span>
                <span>Cross-Platform 3D Action RPG</span>
              </div>

              <h1 className="text-[clamp(1.75rem,3.6vw,3.15rem)] font-extrabold text-white font-display tracking-tight leading-[1.14] break-words text-balance">
                Elderglen:{' '}
                <span className="bg-gradient-to-r from-amber-300 via-amber-400 to-sky-400 bg-clip-text text-transparent">
                  Shattered Realms
                </span>
                <span className="block text-[clamp(1.1rem,2vw,1.65rem)] font-bold tracking-[0.12em] uppercase text-sky-300 mt-1.5">
                  Online World
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
                Bind wild frontier beasts into <strong className="text-emerald-300">Spirit-Kin Companions</strong>, unleash combo strikes with live hit splats &amp; character emotes, and raid synchronized world bosses across Chrome, Android, and iOS.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <button
                  type="button"
                  onClick={onPlayNow}
                  className="min-h-[52px] px-7 py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm uppercase tracking-wider flex items-center gap-2.5 transition-colors cursor-pointer shadow-lg shadow-amber-500/20 whitespace-nowrap"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Play Now in Browser</span>
                </button>

                <button
                  type="button"
                  onClick={() => onSelectTab('downloads')}
                  className="min-h-[52px] px-6 py-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-100 border border-white/15 font-semibold text-sm uppercase tracking-wider flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-4 h-4 text-emerald-400" />
                  <span>Get Client</span>
                </button>
              </div>

              {/* Clean Telemetry Strip */}
              <div className="pt-4 border-t border-white/[0.08] flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-400 font-mono-num uppercase tracking-wider">
                <span className="text-emerald-400">Online Sync Ready</span>
                <span aria-hidden="true">·</span>
                <span>{activeRooms} Active Realms</span>
                <span aria-hidden="true">·</span>
                <span>5 Seamless Biomes</span>
              </div>
            </div>

            {/* Right Column: Key Art Stage */}
            <div className="lg:col-span-6">
              <div className="pro-surface rounded-xl overflow-hidden group">
                <div className="relative aspect-[16/10] bg-slate-950">
                  <img
                    src="/src/assets/images/elderglen_hero_realm_1796341561391.jpg"
                    alt="Elderglen Citadel Bastion"
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#070a0f] via-[#070a0f]/20 to-transparent" />
                  <div className="absolute bottom-4 left-5 right-5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono-num uppercase tracking-wider">
                    <span className="text-amber-300 font-semibold">Sunhaven Citadel</span>
                    <span className="text-slate-300">WebGL 3D / 2.5D</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Playable Attention Grabber */}
      <InteractiveTrialShowcase
        onPlayNow={onPlayNow}
        onPlayWithCompanion={onPlayWithCompanion}
      />

      {/* Core Combat & Companion Arsenal */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="text-xs font-mono-num uppercase tracking-[0.2em] text-emerald-400">
              Signature Gameplay
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white font-display">
              Spirit-Kin, Emotes &amp; Tactical Combat
            </h2>
          </div>
          <button
            type="button"
            onClick={onPlayNow}
            className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-amber-400 hover:text-amber-300 flex items-center gap-1.5 cursor-pointer self-start md:self-auto"
          >
            <span>Enter the World</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="pro-surface rounded-xl p-5 space-y-2.5">
            <Sparkles className="w-5 h-5 text-emerald-400" />
            <h3 className="text-base font-bold text-white">Spirit-Kin Taming</h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              Weaken wild creatures below 65% HP and bind them with Meridian Binding Prisms to fight beside you.
            </p>
          </div>

          <div className="pro-surface rounded-xl p-5 space-y-2.5">
            <Swords className="w-5 h-5 text-sky-400" />
            <h3 className="text-base font-bold text-white">Color-Coded Hit Splats</h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              Crisp floating damage splats separate melee hits, critical bursts, arcane surges, companion strikes, and heals.
            </p>
          </div>

          <div className="pro-surface rounded-xl p-5 space-y-2.5">
            <HeartPulse className="w-5 h-5 text-amber-400" />
            <h3 className="text-base font-bold text-white">Overhead Health Gauges</h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              Live above-head vitals display HP, taming readiness, and companion bond levels across every encounter.
            </p>
          </div>

          <div className="pro-surface rounded-xl p-5 space-y-2.5">
            <Smile className="w-5 h-5 text-purple-400" />
            <h3 className="text-base font-bold text-white">Synced Animations &amp; Emotes</h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              Execute 3-hit combos, dodge rolls, and 5 multiplayer emotes (<span className="font-mono-num">1–5</span>) visible to all players.
            </p>
          </div>
        </div>
      </section>

      {/* Asymmetric Feature Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Raid Feature */}
        <div className="lg:col-span-2 pro-surface rounded-xl overflow-hidden flex flex-col justify-between">
          <div className="p-6 sm:p-8 space-y-3">
            <div className="flex items-center justify-between text-xs font-mono-num uppercase tracking-wider text-sky-400">
              <span className="flex items-center gap-2">
                <Users className="w-4 h-4" />
                Live Multiplayer Realms
              </span>
              <span className="text-slate-400">Cross-Play</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-bold text-white font-display">
              Synchronized World Boss Raids
            </h3>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
              Challenge Elder Ironbark, Siltstone Wyrm, Frostcrown Sentinel, and Vaelkor the Rift Sovereign with real-time shared HP, respawn timers, and Spirit-Kin support.
            </p>
          </div>
          <div className="relative h-56 sm:h-64 border-t border-white/[0.06]">
            <img
              src="/src/assets/images/elderglen_multiplayer_raid_1796341562647.jpg"
              alt="World Boss Raid"
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#090d14] via-transparent to-transparent" />
          </div>
        </div>

        {/* Dual Editions */}
        <div className="pro-surface-accent rounded-xl p-6 sm:p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-mono-num uppercase tracking-wider text-amber-400">
              <Shield className="w-4 h-4" />
              <span>Platform Editions</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-bold text-white font-display">
              Citadel PG-13 &amp; Frontier 18+
            </h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              Identical gameplay, realms, and mechanics across both Android APKs, Apple iOS, and Chrome PC. Select Citadel (PG-13) or Frontier (18+ dark shaders &amp; uncensored lore).
            </p>
            <div className="border-t border-white/10 pt-4 space-y-2 text-xs font-mono-num">
              <div className="flex items-center justify-between text-emerald-300">
                <span>PG-13 Citadel APK</span>
                <span>All Ages 13+</span>
              </div>
              <div className="flex items-center justify-between text-rose-300">
                <span>18+ Frontier APK</span>
                <span>Verified 18+</span>
              </div>
              <div className="flex items-center justify-between text-sky-300">
                <span>Apple iOS &amp; Chrome</span>
                <span>Universal</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSelectTab('downloads')}
            className="w-full min-h-[48px] px-5 py-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-amber-400 border border-amber-500/30 font-semibold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <span>Open Download Center</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* Biomes Panorama */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="pro-surface rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-center space-y-4">
            <div className="flex items-center gap-2 text-xs font-mono-num uppercase tracking-wider text-emerald-400">
              <Compass className="w-4 h-4" />
              <span>Continuous Open World</span>
            </div>
            <h3 className="text-2xl sm:text-3xl font-bold text-white font-display">
              Five Seamless Realms
            </h3>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Travel without loading screens through Sunhaven Bastion, Whispering Canopy, Siltstone Basin, Frostspire Ridge, and Voidrift Nexus.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onSelectTab('biomes')}
                className="min-h-[46px] px-5 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-100 border border-white/15 text-xs sm:text-sm font-semibold uppercase tracking-wider inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <span>Explore Biomes</span>
                <ArrowRight className="w-4 h-4 text-sky-400" />
              </button>
            </div>
          </div>
          <div className="lg:col-span-6 min-h-[240px]">
            <img
              src="/src/assets/images/elderglen_biomes_showcase_1796341562187.jpg"
              alt="Five Biomes of Elderglen"
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
        </div>
      </section>
    </div>
  );
};
