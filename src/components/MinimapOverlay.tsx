import React, { useState } from 'react';
import { Compass, ZoomIn, ZoomOut, MapPin, X, Users, Sword, Sparkles, Store, Shield } from 'lucide-react';
import type { WorldHudSnapshot } from '../types/game';

interface MinimapOverlayProps {
  hud: WorldHudSnapshot;
  onClose: () => void;
}

export const MinimapOverlay: React.FC<MinimapOverlayProps> = ({ hud, onClose }) => {
  const [zoom, setZoom] = useState<number>(1.2);
  const [filterKind, setFilterKind] = useState<string>('all'); // all, npc, boss, monster, peer, companion

  const filteredEntities = hud.entitiesForRadar.filter((ent) => {
    if (filterKind === 'all') return true;
    if (filterKind === 'npc' && (ent.kind === 'npc' || ent.kind === 'shop')) return true;
    return ent.kind === filterKind;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6 pointer-events-auto backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-2xl max-h-[90vh] rounded-2xl bg-[#070a0f] border border-amber-500/30 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-[#0b1019]">
          <div className="flex items-center gap-3">
            <Compass className="w-6 h-6 text-amber-400 animate-pulse" />
            <div>
              <h2 className="text-lg font-bold text-white font-display">
                Realm Minimap &amp; Landmark Radar
              </h2>
              <div className="text-xs text-amber-300/90 font-mono-num">
                Zone: {hud.zoneName} ({hud.zoneId}) · Coords: X: {Math.round(hud.playerPos.x)}, Z: {Math.round(hud.playerPos.z)}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] min-w-[38px] p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-white/10 flex items-center justify-center cursor-pointer"
            aria-label="Close Minimap"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filters & Zoom */}
        <div className="px-6 py-3 bg-[#090e17] border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {[
              { id: 'all', label: 'All', icon: MapPin },
              { id: 'npc', label: 'NPCs & Shops', icon: Store },
              { id: 'boss', label: 'Bosses', icon: Shield },
              { id: 'monster', label: 'Monsters', icon: Sword },
              { id: 'peer', label: 'Explorers', icon: Users },
              { id: 'companion', label: 'Companion', icon: Sparkles },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = filterKind === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterKind(tab.id)}
                  className={`min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                    active
                      ? 'bg-amber-500 text-slate-950 shadow-md'
                      : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-white/10'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.6, z - 0.2))}
              className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-white/10 cursor-pointer"
              title="Zoom Out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-xs font-mono-num text-amber-400 w-12 text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2.5, z + 0.2))}
              className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-white/10 cursor-pointer"
              title="Zoom In"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Minimap Radar Canvas */}
        <div className="relative flex-1 min-h-[360px] bg-gradient-to-b from-[#060910] via-[#0b121e] to-[#060910] flex items-center justify-center p-6 overflow-hidden">
          {/* Grid Rings */}
          <div className="absolute w-72 h-72 rounded-full border border-amber-500/15 pointer-events-none" />
          <div className="absolute w-48 h-48 rounded-full border border-amber-500/20 pointer-events-none" />
          <div className="absolute w-24 h-24 rounded-full border border-amber-500/30 pointer-events-none" />
          <div className="absolute inset-x-0 h-[1px] bg-amber-500/10 pointer-events-none" />
          <div className="absolute inset-y-0 w-[1px] bg-amber-500/10 pointer-events-none" />

          {/* Center Player Indicator */}
          <div className="absolute z-20 flex flex-col items-center">
            <div className="w-4 h-4 rounded-full bg-amber-400 border-2 border-white shadow-lg animate-pulse flex items-center justify-center">
              <div className="w-1.5 h-1.5 rounded-full bg-slate-950" />
            </div>
            <div className="mt-1 px-2 py-0.5 rounded bg-black/75 border border-amber-500/40 text-[10px] font-mono-num text-amber-300">
              You ({hud.zoneName})
            </div>
          </div>

          {/* Radar Entities */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            {filteredEntities.map((ent) => {
              const dx = (ent.x - hud.playerPos.x) * zoom * 2.2;
              const dz = (ent.z - hud.playerPos.z) * zoom * 2.2;
              const distance = Math.hypot(ent.x - hud.playerPos.x, ent.z - hud.playerPos.z);
              if (Math.hypot(dx, dz) > 220) return null; // out of radar bounds

              const colorClass =
                ent.kind === 'companion'
                  ? 'bg-emerald-300 border-emerald-400 text-emerald-300'
                  : ent.kind === 'peer'
                    ? 'bg-sky-400 border-sky-300 text-sky-300'
                    : ent.kind === 'boss'
                      ? 'bg-amber-400 border-amber-300 text-amber-300 animate-bounce'
                      : ent.kind === 'monster'
                        ? 'bg-rose-500 border-rose-400 text-rose-300'
                        : 'bg-emerald-500 border-emerald-300 text-emerald-200';

              return (
                <div
                  key={ent.id}
                  className="absolute pointer-events-auto group cursor-pointer transition-transform hover:scale-125"
                  style={{
                    transform: `translate(${dx}px, ${dz}px)`,
                  }}
                >
                  <div className={`w-3 h-3 rounded-full border shadow-md ${colorClass}`} />
                  {/* Tooltip on hover */}
                  <div className="absolute left-1/2 -translate-x-1/2 bottom-4 hidden group-hover:flex flex-col items-center z-30 pointer-events-none whitespace-nowrap">
                    <div className="px-2 py-1 rounded bg-[#0b111a]/95 border border-white/20 text-xs font-medium text-white shadow-xl">
                      {ent.label} <span className="text-[10px] text-amber-300 font-mono-num">({Math.round(distance)}m)</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Legend Bottom Bar */}
          <div className="absolute bottom-3 left-4 right-4 rounded-xl bg-[#0b111a]/90 border border-white/10 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <span>NPC / Shop</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                <span>Monster</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                <span>Boss</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-sky-400" />
                <span>Explorer</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-300" />
                <span>Companion</span>
              </div>
            </div>
            <div className="text-[11px] font-mono-num text-slate-400">
              {filteredEntities.length} landmark entities detected
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
