import React, { useState } from 'react';
import {
  Archive,
  ArrowDownToLine,
  ArrowUpFromLine,
  Check,
  Crown,
  LogOut,
  ScrollText,
  Shield,
  ShieldCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { ITEM_BY_ID } from '../data/worldData';
import type {
  GuildInvite,
  GuildRole,
  GuildState,
  MultiplayerPeer,
  PlayerState,
} from '../types/game';

interface GuildPanelProps {
  player: PlayerState;
  guild: GuildState | null;
  pendingInvites: GuildInvite[];
  peers: MultiplayerPeer[];
  isOnlineConnected: boolean;
  onCreateGuild: (name: string, tag: string, description: string) => void;
  onInvitePlayer: (targetId: string, targetName: string) => void;
  onRespondInvite: (inviteId: string, accept: boolean) => void;
  onSetMemberRole: (targetId: string, role: GuildRole) => void;
  onKickMember: (targetId: string) => void;
  onLeaveGuild: () => void;
  onStoreItem: (itemId: string, itemName: string, quantity: number) => void;
  onWithdrawItem: (itemId: string, itemName: string, quantity: number) => void;
}

export const GuildPanel: React.FC<GuildPanelProps> = ({
  player,
  guild,
  pendingInvites,
  peers,
  isOnlineConnected,
  onCreateGuild,
  onInvitePlayer,
  onRespondInvite,
  onSetMemberRole,
  onKickMember,
  onLeaveGuild,
  onStoreItem,
  onWithdrawItem,
}) => {
  const [guildName, setGuildName] = useState('');
  const [guildTag, setGuildTag] = useState('');
  const [guildDesc, setGuildDesc] = useState('');
  const [manualInviteName, setManualInviteName] = useState('');
  const [selectedDepositId, setSelectedDepositId] = useState<string>(
    player.inventory[0]?.itemId || ''
  );
  const [depositQty, setDepositQty] = useState<number>(1);
  const [subView, setSubView] = useState<'roster' | 'vault' | 'logs'>('roster');

  const selfMember = guild?.members.find((m) => m.id === player.id);
  const isLeader = selfMember?.role === 'Leader';
  const canInvite = selfMember?.role === 'Leader' || selfMember?.role === 'Officer';

  const invitablePeers = peers.filter(
    (peer) => !guild?.members.some((m) => m.id === peer.id || m.name === peer.name)
  );

  const selectedPackEntry = player.inventory.find((i) => i.itemId === selectedDepositId);
  const maxDeposit = selectedPackEntry?.quantity || 0;

  if (!guild) {
    return (
      <div className="space-y-6">
        {/* Pending Invitations */}
        {pendingInvites.length > 0 && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-950/25 p-4 space-y-3">
            <h3 className="text-sm font-semibold text-amber-300 flex items-center gap-2">
              <UserPlus className="w-4 h-4" />
              <span>Pending Guild Invitations ({pendingInvites.length})</span>
            </h3>
            <div className="space-y-2">
              {pendingInvites.map((inv) => (
                <div
                  key={inv.id}
                  className="rounded-lg bg-slate-950/90 border border-slate-800 px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-sm font-bold text-white">
                      [{inv.guildTag}] {inv.guildName}
                    </div>
                    <div className="text-xs text-slate-400">
                      Invited by {inv.invitedByName}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onRespondInvite(inv.id, true)}
                      className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Accept</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRespondInvite(inv.id, false)}
                      className="min-h-[36px] px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Decline</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Create Guild Form */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Shield className="w-4 h-4 text-amber-400" />
                <span>Found a Guild or Clan</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {isOnlineConnected
                  ? 'Synced across your online multiplayer realm with shared vault storage and activity logs.'
                  : 'Create locally in Offline Solo mode; your guild automatically syncs when connecting online.'}
              </p>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!guildName.trim() || !guildTag.trim()) return;
              onCreateGuild(guildName.trim(), guildTag.trim(), guildDesc.trim());
              setGuildName('');
              setGuildTag('');
              setGuildDesc('');
            }}
            className="grid grid-cols-1 sm:grid-cols-12 gap-3"
          >
            <label className="sm:col-span-6 block text-xs text-slate-300">
              Guild Name
              <input
                type="text"
                value={guildName}
                onChange={(e) => setGuildName(e.target.value)}
                maxLength={32}
                placeholder="e.g. Sunhaven Vanguard"
                className="mt-1 w-full min-h-[40px] rounded-lg bg-slate-950 border border-slate-700 px-3 text-xs text-white focus:outline-none focus:border-amber-400"
              />
            </label>
            <label className="sm:col-span-3 block text-xs text-slate-300">
              Tag (2–5 chars)
              <input
                type="text"
                value={guildTag}
                onChange={(e) => setGuildTag(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                maxLength={5}
                placeholder="VNGD"
                className="mt-1 w-full min-h-[40px] rounded-lg bg-slate-950 border border-slate-700 px-3 text-xs font-mono-num uppercase text-amber-300 focus:outline-none focus:border-amber-400"
              />
            </label>
            <label className="sm:col-span-3 flex items-end">
              <button
                type="submit"
                disabled={guildName.trim().length < 3 || guildTag.trim().length < 2}
                className="w-full min-h-[40px] px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-45 text-slate-950 text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Create Guild
              </button>
            </label>
            <label className="sm:col-span-12 block text-xs text-slate-300">
              Clan Charter / Motto (optional)
              <input
                type="text"
                value={guildDesc}
                onChange={(e) => setGuildDesc(e.target.value)}
                maxLength={120}
                placeholder="Raiding Sovereign bosses & sharing frontier craft reagents."
                className="mt-1 w-full min-h-[40px] rounded-lg bg-slate-950 border border-slate-700 px-3 text-xs text-white focus:outline-none focus:border-amber-400"
              />
            </label>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Guild Header Banner */}
      <div className="rounded-xl border border-amber-500/35 bg-gradient-to-r from-slate-900 to-slate-900/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono-num text-xs font-bold text-amber-400">
              [{guild.tag}]
            </span>
            <h3 className="text-base font-bold text-white">{guild.name}</h3>
            <span className="text-xs text-slate-400 font-mono-num">
              · {guild.members.length} member{guild.members.length === 1 ? '' : 's'}
            </span>
            {selfMember && (
              <span className="text-xs text-emerald-300 font-semibold">
                · Your Role: {selfMember.role}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-300 mt-1">{guild.description}</p>
        </div>

        <button
          type="button"
          onClick={onLeaveGuild}
          className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-rose-950/70 hover:bg-rose-900/70 border border-rose-700/40 text-rose-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer shrink-0 self-start sm:self-auto"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Leave Guild</span>
        </button>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="inline-flex items-center p-1 rounded-lg bg-slate-950 border border-slate-800 gap-1">
        <button
          type="button"
          onClick={() => setSubView('roster')}
          className={`min-h-[36px] px-3.5 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
            subView === 'roster' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-300 hover:text-white'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Roster &amp; Roles</span>
        </button>
        <button
          type="button"
          onClick={() => setSubView('vault')}
          className={`min-h-[36px] px-3.5 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
            subView === 'vault' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-300 hover:text-white'
          }`}
        >
          <Archive className="w-3.5 h-3.5" />
          <span>Shared Vault ({guild.vault.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSubView('logs')}
          className={`min-h-[36px] px-3.5 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
            subView === 'logs' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-300 hover:text-white'
          }`}
        >
          <ScrollText className="w-3.5 h-3.5" />
          <span>Activity Log ({guild.logs.length})</span>
        </button>
      </div>

      {/* Subview 1: Roster & Invites */}
      {subView === 'roster' && (
        <div className="space-y-4">
          {canInvite && (
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-3">
              <div className="text-xs font-semibold text-sky-300 uppercase tracking-wider flex items-center gap-1.5">
                <UserPlus className="w-3.5 h-3.5" />
                <span>Invite Players</span>
              </div>

              {invitablePeers.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {invitablePeers.map((peer) => (
                    <button
                      key={peer.id}
                      type="button"
                      onClick={() => onInvitePlayer(peer.id, peer.name)}
                      className="min-h-[34px] px-3 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 border border-sky-500/35 text-xs text-slate-100 flex items-center gap-2 cursor-pointer"
                    >
                      <span>{peer.name} (Lv {peer.level})</span>
                      <span className="text-sky-400 font-semibold">+ Invite</span>
                    </button>
                  ))}
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!manualInviteName.trim()) return;
                  onInvitePlayer(manualInviteName.trim(), manualInviteName.trim());
                  setManualInviteName('');
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={manualInviteName}
                  onChange={(e) => setManualInviteName(e.target.value)}
                  placeholder="Enter online adventurer name to invite..."
                  className="flex-1 min-h-[38px] rounded-lg bg-slate-950 border border-slate-700 px-3 text-xs text-white focus:outline-none focus:border-sky-400"
                />
                <button
                  type="submit"
                  className="min-h-[38px] px-4 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  Send Invite
                </button>
              </form>
            </div>
          )}

          <div className="rounded-xl border border-slate-800 bg-slate-900/50 divide-y divide-slate-800">
            {guild.members.map((member) => {
              const isSelf = member.id === player.id;
              return (
                <div
                  key={member.id}
                  className="px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5">
                    {member.role === 'Leader' ? (
                      <Crown className="w-4 h-4 text-amber-400 shrink-0" />
                    ) : member.role === 'Officer' ? (
                      <ShieldCheck className="w-4 h-4 text-sky-400 shrink-0" />
                    ) : (
                      <Shield className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {member.name} {isSelf && <span className="text-xs text-amber-300">(You)</span>}
                      </div>
                      <div className="text-xs text-slate-400 font-mono-num">
                        {member.role} · Lv {member.level} · {member.online ? 'Online' : 'Offline'}
                      </div>
                    </div>
                  </div>

                  {!isSelf && (isLeader || (selfMember?.role === 'Officer' && member.role === 'Member')) && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {isLeader && (
                        <>
                          {member.role === 'Member' && (
                            <button
                              type="button"
                              onClick={() => onSetMemberRole(member.id, 'Officer')}
                              className="min-h-[32px] px-2.5 py-1 rounded bg-sky-950/70 hover:bg-sky-900/70 border border-sky-500/40 text-sky-200 text-[11px] font-semibold cursor-pointer"
                            >
                              Promote Officer
                            </button>
                          )}
                          {member.role === 'Officer' && (
                            <button
                              type="button"
                              onClick={() => onSetMemberRole(member.id, 'Member')}
                              className="min-h-[32px] px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold cursor-pointer"
                            >
                              Demote Member
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onSetMemberRole(member.id, 'Leader')}
                            className="min-h-[32px] px-2.5 py-1 rounded bg-amber-950/70 hover:bg-amber-900/70 border border-amber-500/40 text-amber-200 text-[11px] font-semibold cursor-pointer"
                          >
                            Make Leader
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => onKickMember(member.id)}
                        className="min-h-[32px] px-2.5 py-1 rounded bg-rose-950/70 hover:bg-rose-900/70 border border-rose-600/40 text-rose-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <UserMinus className="w-3 h-3" />
                        <span>Kick</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Subview 2: Shared Guild Vault */}
      {subView === 'vault' && (
        <div className="space-y-4">
          {/* Deposit Controls */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-3">
            <div className="text-xs font-semibold text-emerald-300 uppercase tracking-wider flex items-center gap-1.5">
              <ArrowDownToLine className="w-3.5 h-3.5" />
              <span>Store Item from Your Pack into Guild Vault</span>
            </div>

            {player.inventory.length === 0 ? (
              <p className="text-xs text-slate-400">Your pack has no items available to deposit.</p>
            ) : (
              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  value={selectedDepositId}
                  onChange={(e) => {
                    setSelectedDepositId(e.target.value);
                    setDepositQty(1);
                  }}
                  className="flex-1 min-w-[180px] min-h-[38px] rounded-lg bg-slate-950 border border-slate-700 px-3 text-xs text-white"
                >
                  {player.inventory.map((entry) => {
                    const def = ITEM_BY_ID[entry.itemId];
                    return (
                      <option key={entry.itemId} value={entry.itemId}>
                        {def?.name || entry.itemId} (Owned: {entry.quantity})
                      </option>
                    );
                  })}
                </select>
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, maxDeposit)}
                  value={depositQty}
                  onChange={(e) =>
                    setDepositQty(Math.max(1, Math.min(maxDeposit, Number(e.target.value) || 1)))
                  }
                  className="w-20 min-h-[38px] rounded-lg bg-slate-950 border border-slate-700 px-2.5 text-xs font-mono-num text-white"
                />
                <button
                  type="button"
                  disabled={maxDeposit < 1}
                  onClick={() => {
                    if (!selectedDepositId || maxDeposit < 1) return;
                    const def = ITEM_BY_ID[selectedDepositId];
                    const safeQty = Math.max(1, Math.min(maxDeposit, depositQty));
                    onStoreItem(selectedDepositId, def?.name || selectedDepositId, safeQty);
                  }}
                  className="min-h-[38px] px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  Store in Vault
                </button>
              </div>
            )}
          </div>

          {/* Vault Items */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {guild.vault.length === 0 ? (
              <div className="sm:col-span-2 rounded-xl border border-slate-800 bg-slate-900/40 p-6 text-center text-xs text-slate-400">
                Guild vault is currently empty. Deposit reagents, gear, or potions above to share with members.
              </div>
            ) : (
              guild.vault.map((entry) => {
                const def = ITEM_BY_ID[entry.itemId];
                const itemName = def?.name || entry.itemId;
                return (
                  <div
                    key={entry.itemId}
                    className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-sm font-semibold text-white">{itemName}</div>
                      <div className="text-xs text-slate-400 font-mono-num">
                        Vault Stock: ×{entry.quantity}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onWithdrawItem(entry.itemId, itemName, 1)}
                        className="min-h-[34px] px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <ArrowUpFromLine className="w-3 h-3" />
                        <span>Take 1</span>
                      </button>
                      {entry.quantity > 1 && (
                        <button
                          type="button"
                          onClick={() => onWithdrawItem(entry.itemId, itemName, entry.quantity)}
                          className="min-h-[34px] px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
                        >
                          All
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Subview 3: Vault & Roster Activity Log */}
      {subView === 'logs' && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 divide-y divide-slate-800 max-h-[340px] overflow-y-auto">
          {guild.logs.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400">No guild logs recorded yet.</div>
          ) : (
            guild.logs.map((entry) => {
              const tone =
                entry.action === 'stored'
                  ? 'text-emerald-300'
                  : entry.action === 'withdrawn'
                    ? 'text-amber-300'
                    : entry.action === 'kicked'
                      ? 'text-rose-300'
                      : 'text-sky-300';
              return (
                <div key={entry.id} className="px-4 py-2.5 flex items-center justify-between gap-3">
                  <div className="text-xs text-slate-200">
                    <span className={`font-semibold uppercase mr-2 font-mono-num ${tone}`}>
                      {entry.action}
                    </span>
                    <span>{entry.detail}</span>
                  </div>
                  <span className="text-[11px] font-mono-num text-slate-500 shrink-0">
                    {new Date(entry.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
