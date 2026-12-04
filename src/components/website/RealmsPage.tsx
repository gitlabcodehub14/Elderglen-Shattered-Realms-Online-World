import React, { useEffect, useState } from 'react';
import { Users, Globe, Play, Plus, RefreshCw } from 'lucide-react';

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
          // Merge with default list
          const existingIds = new Set(data.rooms.map((r: RoomInfo) => r.id));
          const merged = [...data.rooms];
          if (!existingIds.has('expanse-alpha')) merged.push({ id: 'expanse-alpha', players: 0 });
          if (!existingIds.has('citadel-prime')) merged.push({ id: 'citadel-prime', players: 0 });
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
    <div className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-10">
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <div className="flex items-center justify-center gap-2 text-xs text-slate-400 font-mono">
          <span className="text-sky-400">WebSocket Netcode</span>
          <span aria-hidden="true">·</span>
          <span>Cross-Platform Multiplayer</span>
          <span aria-hidden="true">·</span>
          <span>Global Realm Discovery</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white font-display tracking-tight">
          Active Multiplayer Realms
        </h1>
        <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
          Join an active realm to explore together with live players, or spin up a private realm room code with friends across Android, iOS, and PC.
        </p>
      </div>

      {/* Action Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-xl border border-slate-800 bg-[#0e1624]">
        <div className="flex items-center gap-2 text-xs text-slate-300">
          <Globe className="w-4 h-4 text-sky-400" />
          <span>Realms update in real time over WebSocket port 3000</span>
        </div>
        <button
          type="button"
          onClick={fetchRooms}
          disabled={isLoading}
          className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh Realms</span>
        </button>
      </div>

      {/* Room Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {rooms.map((room) => (
          <div
            key={room.id}
            className="rounded-2xl border border-slate-800 bg-[#0e1624] p-6 flex flex-col justify-between hover:border-slate-700 transition-colors shadow-lg"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs uppercase tracking-wider font-mono text-slate-400">
                  Realm Room
                </span>
                <span className="flex items-center gap-1 text-xs font-mono font-medium text-emerald-400">
                  <Users className="w-3.5 h-3.5" />
                  <span>{room.players} Connected</span>
                </span>
              </div>
              <h3 className="text-lg font-bold text-white mb-2 font-display">
                {room.id}
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Full synchronized multiplayer with shared boss respawn states, player movement, and chat channel.
              </p>
            </div>

            <div className="pt-5 mt-4 border-t border-slate-800/80">
              <button
                type="button"
                onClick={() => onPlayInRoom(room.id)}
                className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Join Realm ({room.id})</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Create / Join Custom Realm Room */}
      <div className="rounded-2xl border border-slate-800 bg-[#0e1624] p-6 sm:p-8 space-y-4 max-w-2xl mx-auto text-center">
        <h3 className="text-lg font-bold text-white font-display">
          Join or Create a Custom Realm
        </h3>
        <p className="text-xs text-slate-400">
          Enter any room name (e.g. &quot;dragons-keep&quot; or &quot;guild-alpha&quot;). If the room doesn&apos;t exist yet, the server creates it automatically.
        </p>
        <form onSubmit={handleJoinCustom} className="flex gap-2 max-w-md mx-auto">
          <input
            type="text"
            value={customRoom}
            onChange={(e) => setCustomRoom(e.target.value)}
            placeholder="custom-realm-code"
            className="flex-1 rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 font-mono"
          />
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Launch</span>
          </button>
        </form>
      </div>
    </div>
  );
};
