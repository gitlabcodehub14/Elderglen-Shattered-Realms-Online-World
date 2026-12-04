import React, { useEffect, useState } from 'react';
import {
  Play,
  Download,
  Users,
  Compass,
  Sword,
  Sparkles,
  ArrowRight,
  Shield,
  Layers,
  Flame,
} from 'lucide-react';
import { APP_NAME, VERSION_NAME, VERSION_CODE } from '../../version';
import type { WebsiteTab } from './WebsiteNavbar';

interface HomePageProps {
  onPlayNow: () => void;
  onSelectTab: (tab: WebsiteTab) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onPlayNow, onSelectTab }) => {
  const [realmStats, setRealmStats] = useState<{
    players: number;
    rooms: number;
    online: boolean;
  }>({
    players: 0,
    rooms: 1,
    online: true,
  });

  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json())
      .then((data) => {
        if (data.ok) {
          setRealmStats({
            players: Number(data.players || 0),
            rooms: Math.max(1, Number(data.rooms || 1)),
            online: true,
          });
        }
      })
      .catch(() => {
        // Fallback if offline
      });
  }, []);

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-8 pb-16 lg:pt-14 lg:pb-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Column: Value Proposition & CTAs */}
            <div className="lg:col-span-7 space-y-6 text-left">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span className="text-amber-400 font-semibold font-mono">v{VERSION_NAME}</span>
                <span aria-hidden="true">·</span>
                <span>VersionCode {VERSION_CODE}</span>
                <span aria-hidden="true">·</span>
                <span className="text-sky-400 font-semibold">Online World Add-on Integrated</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-extrabold text-white font-display tracking-tight leading-tight">
                Venture Beyond the Veil of{' '}
                <span className="bg-gradient-to-r from-amber-300 via-amber-400 to-sky-400 bg-clip-text text-transparent">
                  Shattered Realms
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
                A hybrid 3D &amp; 2.5D open-world adventure with real-time WebSocket multiplayer,
                synchronized world boss raids, deep crafting webs, and dual PG-13 &amp; 18+ client editions.
                Play directly in Google Chrome or download the mobile package for your platform.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={onPlayNow}
                  className="min-h-[50px] px-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-sm sm:text-base flex items-center gap-2.5 transition-all shadow-lg hover:shadow-amber-500/30 cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-5 h-5 fill-current" />
                  <span>Play in Chrome Browser</span>
                </button>

                <button
                  type="button"
                  onClick={() => onSelectTab('downloads')}
                  className="min-h-[50px] px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 font-semibold text-sm sm:text-base flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-4 h-4 text-emerald-400" />
                  <span>Download APKs &amp; Clients</span>
                </button>
              </div>

              {/* Quiet Proof Adjacency: Live Realm Status */}
              <div className="pt-4 border-t border-slate-800/80 flex items-center gap-4 text-xs text-slate-400 font-mono">
                <span className="flex items-center gap-1.5 text-emerald-400">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  Live Sync Online
                </span>
                <span aria-hidden="true">·</span>
                <span>Active Realms: {realmStats.rooms}</span>
                <span aria-hidden="true">·</span>
                <span>WebGL 60 FPS Engine</span>
              </div>
            </div>

            {/* Right Column: Marquee Hero Key Art */}
            <div className="lg:col-span-5 relative">
              <div className="rounded-2xl overflow-hidden border border-slate-800 shadow-2xl bg-slate-900 group">
                <img
                  src="/src/assets/images/elderglen_hero_realm_1796341561391.jpg"
                  alt="Elderglen Citadel Bastion and Shattered Realms"
                  className="w-full h-auto aspect-video object-cover transition-transform duration-700 group-hover:scale-105"
                  referrerPolicy="no-referrer"
                />
                <div className="p-4 bg-slate-950/80 backdrop-blur-sm border-t border-slate-800 flex items-center justify-between text-xs text-slate-300">
                  <span className="font-semibold text-amber-300">Sunhaven Bastion &amp; Meridian Arch</span>
                  <span className="text-slate-400 font-mono">3D / 2.5D Hybrid WebGL</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Bento Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold text-white font-display">
            Built for Seamless Exploration &amp; Multiplayer
          </h2>
          <p className="text-xs sm:text-sm text-slate-400">
            A continuous open world without loading screens between regions, backed by real-time peer discovery.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1: Multiplayer Boss Raids */}
          <div className="md:col-span-2 rounded-2xl border border-slate-800 bg-[#0e1624] overflow-hidden flex flex-col justify-between hover:border-slate-700 transition-colors shadow-lg">
            <div className="p-6 sm:p-7 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sky-400 font-semibold text-sm">
                  <Users className="w-4 h-4" />
                  <span>Real-Time Realm Synchronization</span>
                </div>
                <span className="text-xs text-slate-400 font-mono">WebSocket Sync</span>
              </div>
              <h3 className="text-xl font-bold text-white">
                Synchronized Boss Encounters &amp; Live Peers
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Raid the Ironbark Colossus in Whisperwood, face the Glacial Wyrm in Frostfall, or challenge the Infernal Dragon in Obsidian Caldera. Damage, respawn timers, and chat are broadcast with sub-second latency across all players.
              </p>
            </div>
            <div className="relative border-t border-slate-800">
              <img
                src="/src/assets/images/elderglen_multiplayer_raid_1796341562647.jpg"
                alt="Adventurers battling a woodland colossus boss"
                className="w-full h-56 sm:h-64 object-cover"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0e1624] via-transparent to-transparent" />
            </div>
          </div>

          {/* Card 2: Dual APK Editions */}
          <div className="rounded-2xl border border-slate-800 bg-[#0e1624] p-6 sm:p-7 flex flex-col justify-between hover:border-slate-700 transition-colors shadow-lg">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-amber-400 font-semibold text-sm">
                <Shield className="w-4 h-4" />
                <span>Dual Client Editions</span>
              </div>
              <h3 className="text-lg font-bold text-white">
                PG-13 Citadel &amp; 18+ Frontier
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Both APK files share 100% identical gameplay, netcode, craft recipes, and multiplayer realms. The only difference is the visual rating: PG-13 delivers heroic Citadel dialogue, while 18+ features dark fantasy shaders and mature frontier lore.
              </p>
              <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1.5 text-xs">
                <div className="flex items-center justify-between text-emerald-300">
                  <span>PG-13 Citadel Edition</span>
                  <span className="font-mono text-[10px]">Universal</span>
                </div>
                <div className="flex items-center justify-between text-rose-300">
                  <span>18+ Frontier Edition</span>
                  <span className="font-mono text-[10px]">Mature 18+</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSelectTab('downloads')}
              className="mt-6 w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-400 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <span>Compare &amp; Download</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Biomes Showcase Strip */}
        <div className="rounded-2xl border border-slate-800 bg-[#0e1624] overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-lg">
          <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-emerald-400 font-semibold text-sm">
                <Compass className="w-4 h-4" />
                <span>Five Seamless Biomes</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-white font-display">
                Sunhaven, Whisperwood, Frostfall, Caldera &amp; Astral Void
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Gather Moonleaf for alchemy, mine Sunstone ores for bladesmithing, barter with regional faction wardens, and explore the ancient ciphers that bind the Shattered Realms together.
              </p>
            </div>

            <div className="pt-4 flex items-center gap-3">
              <button
                type="button"
                onClick={() => onSelectTab('biomes')}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>Explore All Five Biomes</span>
                <ArrowRight className="w-3.5 h-3.5 text-sky-400" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <img
              src="/src/assets/images/elderglen_biomes_showcase_1796341562187.jpg"
              alt="Panoramic view of the five biomes in Elderglen"
              className="w-full h-full min-h-[240px] object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
        </div>
      </section>

      {/* Quick Play Now & Downloads Call to Action */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-amber-500/40 bg-gradient-to-r from-amber-500/10 via-slate-900 to-sky-500/10 p-8 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left">
          <div className="space-y-2">
            <h3 className="text-2xl font-bold text-white font-display">
              Ready to Step Into the Realm?
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 max-w-xl">
              Play immediately on your PC in Google Chrome, or install the Android APK or Apple iOS package on your mobile device.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onPlayNow}
              className="min-h-[48px] px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm flex items-center gap-2 transition-all cursor-pointer shadow-lg hover:shadow-amber-500/20"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Play Now in Chrome</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('downloads')}
              className="min-h-[48px] px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-sm font-semibold transition-colors cursor-pointer"
            >
              <span>Download Center</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
