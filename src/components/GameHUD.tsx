import React, { useRef, useState } from 'react';
import {
  Backpack,
  Globe,
  Home,
  MessageSquare,
  Send,
  Sparkles,
  Sword,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import { xpForLevel } from '../data/worldData';
import type {
  ChatMessage,
  PlayerState,
  WorldHudSnapshot,
  ZoneId,
} from '../types/game';

interface GameHUDProps {
  player: PlayerState;
  hud: WorldHudSnapshot;
  isOnlineConnected: boolean;
  peerCount: number;
  roomId: string;
  pingMs: number | null;
  chatMessages: ChatMessage[];
  notifications: Array<{ id: string; text: string; tone: string }>;
  onAttack: () => void;
  onSkillBurst: () => void;
  onJump: () => void;
  onDodge: () => void;
  onInteract: () => void;
  onJoystickMove: (x: number, y: number) => void;
  onOpenCodex: (tab?: string) => void;
  onUseConsumable: (itemId: string) => void;
  onToggleMute: () => void;
  onSendChat: (text: string) => void;
  onTeleportZone: (zone: ZoneId) => void;
  onExitToWebsite?: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  player,
  hud,
  isOnlineConnected,
  peerCount,
  roomId,
  pingMs,
  chatMessages,
  notifications,
  onAttack,
  onSkillBurst,
  onJump,
  onDodge,
  onInteract,
  onJoystickMove,
  onOpenCodex,
  onUseConsumable,
  onToggleMute,
  onSendChat,
  onTeleportZone,
  onExitToWebsite,
}) => {
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const joyOriginRef = useRef<{ x: number; y: number } | null>(null);

  const xpNeeded = xpForLevel(player.level);
  const hpPct = Math.max(0, Math.min(100, Math.round((player.hp / Math.max(1, player.maxHp)) * 100)));
  const stamPct = Math.max(
    0,
    Math.min(100, Math.round((player.stamina / Math.max(1, player.maxStamina)) * 100))
  );
  const xpPct = Math.max(0, Math.min(100, Math.round((player.xp / Math.max(1, xpNeeded)) * 100)));

  const mendQty = player.inventory.find((e) => e.itemId === 'pot-mend')?.quantity || 0;
  const stewQty = player.inventory.find((e) => e.itemId === 'food-stew')?.quantity || 0;

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    onSendChat(chatInput.trim());
    setChatInput('');
  };

  const handleJoyStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    joyOriginRef.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!joyOriginRef.current) return;
    const dx = e.clientX - joyOriginRef.current.x;
    const dy = e.clientY - joyOriginRef.current.y;
    const maxR = 36;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const angle = Math.atan2(dy, dx);
    const kx = Math.cos(angle) * clamped;
    const ky = Math.sin(angle) * clamped;
    setJoyKnob({ x: kx, y: ky });
    onJoystickMove(kx / maxR, ky / maxR);
  };

  const handleJoyEnd = () => {
    joyOriginRef.current = null;
    setJoyKnob({ x: 0, y: 0 });
    onJoystickMove(0, 0);
  };

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-3 md:p-5">
      {/* Top Bar: Left Character Vitals | Center Boss Bar | Right Online Realm & Radar */}
      <div className="flex items-start justify-between gap-4">
        {/* Top-Left Vitals */}
        <div className="pointer-events-auto rounded-xl bg-[#0b111a]/90 border border-slate-800 px-4 py-3 w-64 shadow-lg">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-white truncate">{player.avatar.name}</span>
            <span className="text-xs font-mono-num text-amber-400 shrink-0">
              Lv {player.level} · {player.gold}g
            </span>
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5 truncate">
            {hud.zoneName}
          </div>

          <div className="mt-2.5 space-y-1.5">
            <div>
              <div className="flex justify-between text-[10px] font-mono-num text-slate-300">
                <span>HP</span>
                <span>
                  {Math.ceil(player.hp)}/{player.maxHp}
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                <div className="h-full bg-rose-500 transition-all" style={{ width: `${hpPct}%` }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[10px] font-mono-num text-slate-300">
                <span>Stamina</span>
                <span>
                  {Math.ceil(player.stamina)}/{player.maxStamina}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div className="h-full bg-emerald-400 transition-all" style={{ width: `${stamPct}%` }} />
              </div>
            </div>

            <div className="h-1 rounded-full bg-slate-800 overflow-hidden">
              <div className="h-full bg-amber-400 transition-all" style={{ width: `${xpPct}%` }} />
            </div>
          </div>
        </div>

        {/* Center-Top Active World Boss Health Bar */}
        {hud.activeBoss && (
          <div className="pointer-events-auto hidden md:block rounded-xl bg-[#0b111a]/92 border border-amber-700/60 px-5 py-3 w-96 shadow-xl">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-amber-300">{hud.activeBoss.name}</span>
              <span className="font-mono-num text-slate-300">
                Lv {hud.activeBoss.level} · {Math.ceil(hud.activeBoss.hp)}/{hud.activeBoss.maxHp}
              </span>
            </div>
            <div className="mt-1.5 h-2.5 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-amber-500 transition-all"
                style={{
                  width: `${Math.max(
                    0,
                    Math.min(100, (hud.activeBoss.hp / Math.max(1, hud.activeBoss.maxHp)) * 100)
                  )}%`,
                }}
              />
            </div>
          </div>
        )}

        {/* Top-Right Online World Controls & Radar */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <div className="rounded-xl bg-[#0b111a]/90 border border-slate-800 px-3.5 py-2.5 flex items-center gap-3 shadow-lg">
            <button
              type="button"
              onClick={() => onOpenCodex('realms')}
              className="text-left cursor-pointer hover:text-sky-300 transition-colors"
            >
              <div className="flex items-center gap-1.5 text-xs font-medium text-white">
                <Globe className={`w-3.5 h-3.5 ${isOnlineConnected ? 'text-emerald-400' : 'text-amber-400'}`} />
                <span>{roomId}</span>
              </div>
              <div className="text-[11px] font-mono-num text-slate-400">
                {isOnlineConnected ? 'Online' : 'Offline Solo'} · {peerCount} peers
                {pingMs !== null ? ` · ${pingMs}ms` : ''}
              </div>
            </button>

            <button
              type="button"
              onClick={() => onOpenCodex('inventory')}
              className="min-h-[38px] px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Backpack className="w-3.5 h-3.5" />
              Codex (C)
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
              aria-label="Toggle Audio"
            >
              {player.settings.audioMuted ? (
                <VolumeX className="w-4 h-4 text-slate-400" />
              ) : (
                <Volume2 className="w-4 h-4 text-sky-400" />
              )}
            </button>

            {onExitToWebsite && (
              <button
                type="button"
                onClick={onExitToWebsite}
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-400 hover:text-amber-300 cursor-pointer"
                title="Return to Game Portal Website"
                aria-label="Exit to Portal Website"
              >
                <Home className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Mini Radar */}
          <div className="hidden sm:block relative w-28 h-28 rounded-full bg-[#0b111a]/88 border border-slate-800 overflow-hidden shadow-lg">
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-2 h-2 rounded-full bg-white" />
            </div>
            {hud.entitiesForRadar.map((ent) => {
              const dx = (ent.x - hud.playerPos.x) * 0.9;
              const dz = (ent.z - hud.playerPos.z) * 0.9;
              if (Math.hypot(dx, dz) > 48) return null;
              const color =
                ent.kind === 'peer'
                  ? 'bg-sky-400'
                  : ent.kind === 'boss'
                    ? 'bg-amber-400'
                    : ent.kind === 'monster'
                      ? 'bg-rose-400'
                      : 'bg-emerald-400';
              return (
                <div
                  key={ent.id}
                  title={ent.label}
                  className={`absolute w-1.5 h-1.5 rounded-full ${color}`}
                  style={{
                    left: `${56 + dx - 3}px`,
                    top: `${56 + dz - 3}px`,
                  }}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Notices */}
      <div className="fixed top-24 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 pointer-events-none">
        {notifications.map((n) => (
          <div
            key={n.id}
            className="rounded-lg bg-[#0b111a]/92 border border-slate-700 px-4 py-1.5 text-xs font-medium text-slate-100 shadow-lg"
          >
            {n.text}
          </div>
        ))}
      </div>

      {/* Nearby Interact Prompt */}
      {(hud.nearbyNpcName || hud.nearbyResourceName) && (
        <div className="fixed bottom-28 left-1/2 -translate-x-1/2 pointer-events-auto">
          <button
            type="button"
            onClick={onInteract}
            className="min-h-[42px] px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold shadow-xl cursor-pointer whitespace-nowrap"
          >
            {hud.nearbyNpcName
              ? `E · Talk to ${hud.nearbyNpcName}`
              : `E · Gather ${hud.nearbyResourceName}`}
          </button>
        </div>
      )}

      {/* Bottom Row: Left Realm Chat + Touch Stick | Right Combat & Consumable Controls */}
      <div className="flex items-end justify-between gap-4">
        <div className="flex items-end gap-3 pointer-events-auto">
          {/* Touch Joystick for mobile/tablet or pointer testing */}
          <div
            onPointerDown={handleJoyStart}
            onPointerMove={handleJoyMove}
            onPointerUp={handleJoyEnd}
            onPointerCancel={handleJoyEnd}
            className="md:hidden relative w-24 h-24 rounded-full bg-slate-900/80 border border-slate-700 flex items-center justify-center touch-none"
          >
            <div
              className="w-10 h-10 rounded-full bg-amber-400/90 border border-white/40"
              style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }}
            />
          </div>

          {/* Realm Chat Drawer */}
          <div className="w-72">
            {chatOpen && (
              <div className="mb-2 rounded-xl bg-[#0b111a]/92 border border-slate-800 p-3 shadow-xl">
                <div className="max-h-32 overflow-y-auto space-y-1 text-xs mb-2">
                  {chatMessages.length === 0 ? (
                    <div className="text-slate-500">Realm chat is quiet. Say hello!</div>
                  ) : (
                    chatMessages.map((m) => (
                      <div key={m.id} className="text-slate-200">
                        <span className="font-semibold text-sky-300">{m.name}: </span>
                        <span>{m.text}</span>
                      </div>
                    ))
                  )}
                </div>
                <form onSubmit={handleChatSubmit} className="flex gap-1.5">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Realm message..."
                    className="flex-1 rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-sky-400"
                  />
                  <button
                    type="submit"
                    className="px-2.5 py-1.5 rounded-lg bg-sky-500 text-slate-950 cursor-pointer"
                    aria-label="Send Chat"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            )}
            <button
              type="button"
              onClick={() => setChatOpen((o) => !o)}
              className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#0b111a]/90 hover:bg-slate-800 border border-slate-800 text-xs font-medium text-slate-200 flex items-center gap-2 cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5 text-sky-400" />
              Realm Chat
            </button>
          </div>
        </div>

        {/* Bottom-Right Action Dock */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            disabled={mendQty <= 0}
            onClick={() => onUseConsumable('pot-mend')}
            className="min-h-[44px] px-3 py-2 rounded-lg bg-[#0b111a]/90 hover:bg-slate-800 border border-slate-800 text-xs font-medium text-rose-300 disabled:opacity-40 cursor-pointer whitespace-nowrap"
          >
            Tonic ({mendQty})
          </button>
          <button
            type="button"
            disabled={stewQty <= 0}
            onClick={() => onUseConsumable('food-stew')}
            className="min-h-[44px] px-3 py-2 rounded-lg bg-[#0b111a]/90 hover:bg-slate-800 border border-slate-800 text-xs font-medium text-amber-300 disabled:opacity-40 cursor-pointer whitespace-nowrap"
          >
            Ration ({stewQty})
          </button>
          <button
            type="button"
            onClick={onDodge}
            className="min-h-[44px] px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Wind className="w-3.5 h-3.5 text-emerald-400" />
            Dodge
          </button>
          <button
            type="button"
            onClick={onJump}
            className="min-h-[44px] px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            Jump
          </button>
          <button
            type="button"
            onClick={onSkillBurst}
            className="min-h-[44px] px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Surge (K)
          </button>
          <button
            type="button"
            onClick={onAttack}
            className="min-h-[44px] px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Sword className="w-3.5 h-3.5" />
            Strike (J)
          </button>
        </div>
      </div>
    </div>
  );
};
