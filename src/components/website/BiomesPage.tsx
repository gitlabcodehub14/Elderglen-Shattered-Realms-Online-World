import React, { useState } from 'react';
import { ZONES, NPCS } from '../../data/worldData';
import { Compass, Shield, Skull, Sparkles, MapPin, Play } from 'lucide-react';

interface BiomesPageProps {
  onPlayNow: () => void;
}

export const BiomesPage: React.FC<BiomesPageProps> = ({ onPlayNow }) => {
  const [selectedZoneId, setSelectedZoneId] = useState<string>('sunhaven');
  const activeZone = ZONES.find((z) => z.id === selectedZoneId) || ZONES[0];
  const zoneNpcs = NPCS.filter((n) => n.zoneId === selectedZoneId);

  return (
    <div className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-12">
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <div className="flex items-center justify-center gap-2 text-xs text-slate-400 font-mono">
          <span className="text-amber-400">Open World Geography</span>
          <span aria-hidden="true">·</span>
          <span>5 Interconnected Regions</span>
          <span aria-hidden="true">·</span>
          <span>Zero Loading Screens</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white font-display tracking-tight">
          The Five Realms of Elderglen
        </h1>
        <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
          Each biome hosts distinct harvesting nodes, craft materials, faction wardens, and dangerous world bosses synchronized across online players.
        </p>
      </div>

      {/* Region Selector Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-slate-800">
        {ZONES.map((zone) => {
          const isSelected = zone.id === selectedZoneId;
          return (
            <button
              key={zone.id}
              type="button"
              onClick={() => setSelectedZoneId(zone.id)}
              className={`min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                isSelected
                  ? 'bg-amber-500 text-slate-950 shadow-md'
                  : 'bg-slate-900/60 text-slate-300 hover:bg-slate-800 hover:text-white border border-slate-800'
              }`}
            >
              {zone.name}
            </button>
          );
        })}
      </div>

      {/* Detailed Biome Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 rounded-2xl border border-slate-800 bg-[#0e1624] p-6 sm:p-8 space-y-6 shadow-xl">
          <div>
            <div className="flex items-center justify-between gap-3 mb-2">
              <span className="text-xs uppercase tracking-wider font-semibold text-amber-400 font-mono">
                {activeZone.subtitle}
              </span>
              <span className="px-3 py-1 rounded-full text-xs font-mono font-semibold bg-slate-800 text-sky-300 border border-slate-700">
                Recommended: Lv {activeZone.recommendedLevel[0]}–{activeZone.recommendedLevel[1]}
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white font-display">
              {activeZone.name}
            </h2>
          </div>

          <p className="text-sm text-slate-300 leading-relaxed">
            {activeZone.description}
          </p>

          {/* Regional Highlights */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-1">
              <div className="text-xs text-slate-400 font-medium flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                <span>Atmospheric Palette</span>
              </div>
              <div className="text-sm font-semibold text-white">
                Ambient: {activeZone.ambientColor} · Fog: {activeZone.fogColor}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-1">
              <div className="text-xs text-slate-400 font-medium flex items-center gap-1.5">
                <Skull className="w-3.5 h-3.5 text-rose-400" />
                <span>Regional World Boss</span>
              </div>
              <div className="text-sm font-semibold text-white">
                {activeZone.id === 'sunhaven' && 'Bastion Defense Trials'}
                {activeZone.id === 'canopy' && 'Ironbark Colossus (Woodland)'}
                {activeZone.id === 'siltstone' && 'Infernal Wyrm of Caldera'}
                {activeZone.id === 'frostspire' && 'Frostcrown Leviathan'}
                {activeZone.id === 'voidrift' && 'Void Weaver of the Rift'}
              </div>
            </div>
          </div>

          {/* Wardens & Notable NPCs */}
          <div className="space-y-3 pt-2">
            <h3 className="text-sm font-semibold text-white">
              Regional Wardens &amp; Story Characters ({zoneNpcs.length})
            </h3>
            <div className="divide-y divide-slate-800/80 rounded-xl border border-slate-800 bg-slate-900/50">
              {zoneNpcs.map((npc) => (
                <div key={npc.id} className="p-3.5 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-xs sm:text-sm font-semibold text-sky-300">
                      {npc.name} <span className="text-slate-400 font-normal">· {npc.role}</span>
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      Faction: {npc.faction} · {npc.personality}
                    </div>
                  </div>
                  <span className="text-[11px] font-mono text-amber-400/90 shrink-0">
                    {npc.shopId ? 'Merchant' : 'Questgiver'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
            <span className="text-xs text-slate-400">
              Ready to explore {activeZone.name}?
            </span>
            <button
              type="button"
              onClick={onPlayNow}
              className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Launch into {activeZone.name}</span>
            </button>
          </div>
        </div>

        {/* Biomes Side Key Art */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl border border-slate-800 bg-[#0e1624] overflow-hidden shadow-xl">
            <img
              src="/src/assets/images/elderglen_biomes_showcase_1796341562187.jpg"
              alt="Elderglen Biomes Overview"
              className="w-full h-auto object-cover"
              referrerPolicy="no-referrer"
            />
            <div className="p-5 space-y-2">
              <h4 className="text-sm font-bold text-white">Continuous World Grid</h4>
              <p className="text-xs text-slate-300 leading-relaxed">
                Walk across all five zones seamlessly or fast travel using the Meridian Arch waypoints unlocked by increasing your Exploration skill.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
