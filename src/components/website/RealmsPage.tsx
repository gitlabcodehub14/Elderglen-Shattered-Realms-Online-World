import React, { useEffect, useState } from 'react';
import { Users, Play, Plus, RefreshCw } from 'lucide-react';

interface RealmsPageProps {
  onPlayInRoom: (roomId: string) => void;
}

interface RoomInfo {
  id: string;
  players: number;
}

export const RealmsPage: React.FC<RealmsPageProps> = ({ onPlayInRoom }) => {
  const [rooms, setRooms] = useState<RoomInfo[]>([
    { id: 'expanse-alpha', players: 0 },
    { id: 'citadel-prime', players: 0 },
    { id: 'frontier-outpost', players: 0 },
  ]);
  const [customRoom, setCustomRoom] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const fetchRooms = () => {
    setIsLoading(true);
    fetch('/api/rooms')
      .then((res) => res.json())
      .then((data) => {
        if (data.rooms && Array.isArray(data.rooms)) {
          const existingIds = new Set(data.rooms.map((r: RoomInfo) => r.id));
          const merged = [...data.rooms];
          if (!existingIds.has('expanse-alpha')) merged.push({ id: 'expanse-alpha', players: 0 });
          if (!existingIds.has('citadel-prime')) merged.push({ id: 'citadel-prime', players: 0 });
          if (!existingIds.has('frontier-outpost')) merged.push({ id: 'frontier-outpost', players: 0 });
          setRooms(merged);
        }
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    fetchRooms();
  }, []);

  const handleJoinCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = customRoom.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-');
    if (clean) {
      onPlayInRoom(clean);
    }
  };

  return (
    <div className="py-12 lg:py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="text-xs font-mono-num uppercase tracking-[0.2em] text-sky-400">
            Cross-Platform Server Directory
          </div>
          <h1 className="text-[clamp(2rem,3.5vw,2.75rem)] font-extrabold text-white font-display tracking-tight leading-tight">
            Online Realms
          </h1>
        </div>
        <button
          type="button"
          onClick={fetchRooms}
          disabled={isLoading}
          className="min-h-[42px] px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 border border-white/10 text-xs font-semibold uppercase tracking-wider flex items-center gap-2 transition-colors cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Room Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {rooms.map((room) => (
          <div
            key={room.id}
            className="pro-surface rounded-xl p-6 flex flex-col justify-between gap-5"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-mono-num">
                <span className="uppercase tracking-wider text-slate-400">Live Realm</span>
                <span className="flex items-center gap-1.5 text-emerald-400">
                  <Users className="w-3.5 h-3.5" />
                  <span>{room.players} Online</span>
                </span>
              </div>
              <h2 className="text-xl font-bold text-white font-display">{room.id}</h2>
              <p className="text-sm text-slate-300">
                Shared boss raids, Spirit-Kin combat, emotes, and live realm chat.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onPlayInRoom(room.id)}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Join Realm</span>
            </button>
          </div>
        ))}
      </div>

      {/* Private Realm Launcher */}
      <div className="pro-surface rounded-xl p-6 sm:p-8 max-w-2xl mx-auto text-center space-y-4">
        <h2 className="text-xl font-bold text-white font-display">Create Private Realm</h2>
        <p className="text-sm text-slate-300">
          Enter a custom room code to invite friends across Chrome, Android, and iOS.
        </p>
        <form onSubmit={handleJoinCustom} className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
          <input
            type="text"
            value={customRoom}
            onChange={(e) => setCustomRoom(e.target.value)}
            placeholder="realm-code"
            className="flex-1 min-h-[44px] rounded-lg bg-slate-950 border border-white/15 px-4 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 font-mono-num"
          />
          <button
            type="submit"
            className="min-h-[44px] px-6 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Launch</span>
          </button>
        </form>
      </div>
    </div>
  );
};
