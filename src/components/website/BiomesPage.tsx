import React, { useState } from 'react';
import { ZONES, NPCS, MONSTERS } from '../../data/worldData';
import { Skull, Play } from 'lucide-react';

interface BiomesPageProps {
  onPlayNow: () => void;
}

export const BiomesPage: React.FC<BiomesPageProps> = ({ onPlayNow }) => {
  const [selectedZoneId, setSelectedZoneId] = useState<string>('sunhaven');
  const activeZone = ZONES.find((z) => z.id === selectedZoneId) || ZONES[0];
  const zoneNpcs = NPCS.filter((n) => n.zoneId === selectedZoneId);
  const zoneBoss = MONSTERS.find((m) => m.zoneId === selectedZoneId && m.isBoss);

  return (
    <div className="py-12 lg:py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-10">
      <div className="max-w-3xl space-y-3">
        <div className="text-xs font-mono-num uppercase tracking-[0.2em] text-amber-400">
          World Atlas · 5 Seamless Regions
        </div>
        <h1 className="text-[clamp(2rem,3.5vw,2.75rem)] font-extrabold text-white font-display tracking-tight leading-tight">
          Biomes &amp; Regional Wardens
        </h1>
        <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
          Explore interconnected zones rich with harvestable resources, Spirit-Kin wildlife, and synchronized World Bosses.
        </p>
      </div>

      {/* Region Tabs */}
      <div className="flex items-center gap-2.5 overflow-x-auto pb-3 border-b border-white/[0.08]">
        {ZONES.map((zone) => {
          const isSelected = zone.id === selectedZoneId;
          return (
            <button
              key={zone.id}
              type="button"
              onClick={() => setSelectedZoneId(zone.id)}
              className={`min-h-[44px] px-5 py-2 rounded-lg text-xs sm:text-sm font-semibold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isSelected
                  ? 'bg-amber-500 text-slate-950 font-bold'
                  : 'bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white border border-white/10'
              }`}
            >
              {zone.name}
            </button>
          );
        })}
      </div>

      {/* Biome Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 pro-surface rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <div className="text-xs font-mono-num uppercase tracking-wider text-amber-400 mb-1">
                {activeZone.subtitle}
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white font-display">
                {activeZone.name}
              </h2>
            </div>
            <span className="text-xs font-mono-num uppercase tracking-wider text-sky-300">
              Lv {activeZone.recommendedLevel[0]}–{activeZone.recommendedLevel[1]}
            </span>
          </div>

          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            {activeZone.description}
          </p>

          {/* Boss Info */}
          <div className="rounded-lg bg-slate-950/70 border border-white/[0.08] p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Skull className="w-5 h-5 text-rose-400 shrink-0" />
              <div>
                <div className="text-xs uppercase tracking-wider text-slate-400 font-mono-num">
                  Regional Boss
                </div>
                <div className="text-sm sm:text-base font-bold text-white">
                  {zoneBoss ? `${zoneBoss.name} (Lv ${zoneBoss.level})` : 'Citadel Training Wards'}
                </div>
              </div>
            </div>
            {zoneBoss && (
              <span className="text-xs font-mono-num text-rose-300">
                {zoneBoss.maxHp.toLocaleString()} HP
              </span>
            )}
          </div>

          {/* NPCs */}
          <div className="space-y-3">
            <h3 className="text-xs font-mono-num uppercase tracking-wider text-slate-400">
              Regional Characters ({zoneNpcs.length})
            </h3>
            <div className="divide-y divide-white/[0.06] rounded-lg border border-white/[0.08] bg-slate-950/60">
              {zoneNpcs.map((npc) => (
                <div key={npc.id} className="p-3.5 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-sky-300">
                      {npc.name} <span className="text-slate-400 font-normal">· {npc.role}</span>
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">{npc.faction}</div>
                  </div>
                  <span className="text-xs font-mono-num uppercase text-amber-400 shrink-0">
                    {npc.shopId ? 'Vendor' : 'Questgiver'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-white/[0.08] flex justify-end">
            <button
              type="button"
              onClick={onPlayNow}
              className="min-h-[46px] px-6 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Enter {activeZone.name}</span>
            </button>
          </div>
        </div>

        {/* Key Art */}
        <div className="lg:col-span-5 pro-surface rounded-xl overflow-hidden">
          <img
            src="/src/assets/images/elderglen_biomes_showcase_1796341562187.jpg"
            alt="Elderglen Biomes"
            className="w-full h-64 object-cover"
            referrerPolicy="no-referrer"
          />
          <div className="p-5 space-y-1.5">
            <h3 className="text-base font-bold text-white font-display">Meridian Fast Travel</h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              Cross all five regions seamlessly on foot or teleport via Meridian Arch waypoints.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
