import React, { useCallback, useEffect, useState } from 'react';
import { Globe, RefreshCw, ArrowRight, Users } from 'lucide-react';

export interface ActiveRoomSummary {
  id: string;
  players: number;
}

interface RealmBrowserProps {
  currentRoomId: string;
  isOnlineConnected: boolean;
  onSwitchRealm: (roomId: string) => void;
}

const FEATURED_REALMS = [
  { id: 'expanse-alpha', label: 'Expanse Alpha (Primary)' },
  { id: 'sunhaven-coop', label: 'Sunhaven Co-op' },
  { id: 'voidrift-raids', label: 'Voidrift Raids' },
];

export const RealmBrowser: React.FC<RealmBrowserProps> = ({
  currentRoomId,
  isOnlineConnected,
  onSwitchRealm,
}) => {
  const [rooms, setRooms] = useState<ActiveRoomSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [customRoom, setCustomRoom] = useState('');

  const fetchRooms = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/rooms');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { rooms?: ActiveRoomSummary[] };
      setRooms(Array.isArray(data.rooms) ? data.rooms : []);
    } catch {
      setError('Unable to reach Online World directory. You can still enter a realm code or continue offline.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchRooms();
  }, [fetchRooms]);

  const handleJoinCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customRoom.trim().slice(0, 32).replace(/[^a-zA-Z0-9_-]/g, '');
    if (!cleaned) return;
    onSwitchRealm(cleaned);
    setCustomRoom('');
    window.setTimeout(() => void fetchRooms(), 400);
  };

  // Merge live server rooms with featured preset realms so players always see available destinations
  const mergedRooms: Array<{ id: string; players: number; isFeatured?: boolean; label?: string }> = [];
  const seen = new Set<string>();

  for (const r of rooms) {
    seen.add(r.id);
    const feat = FEATURED_REALMS.find((f) => f.id === r.id);
    mergedRooms.push({ id: r.id, players: r.players, isFeatured: Boolean(feat), label: feat?.label });
  }
  for (const feat of FEATURED_REALMS) {
    if (!seen.has(feat.id)) {
      mergedRooms.push({ id: feat.id, players: 0, isFeatured: true, label: feat.label });
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <Globe className="w-4 h-4 text-sky-400" />
            Realm Browser
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Active Realm: <span className="text-slate-200 font-mono-num">{currentRoomId}</span>
            <span aria-hidden="true"> · </span>
            <span className={isOnlineConnected ? 'text-emerald-400' : 'text-amber-400'}>
              {isOnlineConnected ? 'Connected' : 'Offline Solo'}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => void fetchRooms()}
          disabled={loading}
          className="min-h-[40px] px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-sky-400 ${loading ? 'animate-spin' : ''}`} />
          {loading ? 'Refreshing...' : 'Refresh Realms'}
        </button>
      </div>

      {error && (
        <div className="rounded-lg bg-amber-950/40 border border-amber-700/40 px-3.5 py-2.5 text-xs text-amber-200">
          {error}
        </div>
      )}

      <div className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900/70">
        {mergedRooms.length === 0 ? (
          <div className="p-4 text-xs text-slate-400">No active realms found yet.</div>
        ) : (
          mergedRooms.map((realm) => {
            const isCurrent = realm.id === currentRoomId;
            return (
              <div
                key={realm.id}
                className="flex items-center justify-between gap-4 px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-100 truncate">
                    {realm.label || realm.id}
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5 flex items-center gap-2 font-mono-num">
                    <span>{realm.id}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3 h-3 text-sky-400" />
                      {realm.players} {realm.players === 1 ? 'player' : 'players'}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isCurrent}
                  onClick={() => {
                    onSwitchRealm(realm.id);
                    window.setTimeout(() => void fetchRooms(), 400);
                  }}
                  className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                    isCurrent
                      ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-700/50 cursor-default'
                      : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                  }`}
                >
                  {isCurrent ? 'Current Realm' : 'Switch Realm'}
                  {!isCurrent && <ArrowRight className="w-3.5 h-3.5" />}
                </button>
              </div>
            );
          })
        )}
      </div>

      <form onSubmit={handleJoinCustom} className="flex items-center gap-2">
        <input
          type="text"
          value={customRoom}
          onChange={(e) => setCustomRoom(e.target.value)}
          placeholder="Enter custom realm code (e.g. guild-hall-7)"
          maxLength={32}
          className="flex-1 min-h-[40px] rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-400"
        />
        <button
          type="submit"
          className="min-h-[40px] px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
        >
          Join Realm
        </button>
      </form>
    </div>
  );
};
