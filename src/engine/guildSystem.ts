import type {
  GuildInvite,
  GuildLogAction,
  GuildLogEntry,
  GuildMember,
  GuildRole,
  GuildState,
  GuildVaultItem,
} from '../types/game';

const MAX_GUILD_LOGS = 80;

const ROLE_WEIGHT: Record<GuildRole, number> = {
  Leader: 3,
  Officer: 2,
  Member: 1,
};

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function appendLog(
  logs: GuildLogEntry[],
  action: GuildLogAction,
  actorId: string,
  actorName: string,
  detail: string,
  extra?: Partial<GuildLogEntry>
): GuildLogEntry[] {
  const entry: GuildLogEntry = {
    id: makeId('glog'),
    action,
    actorId,
    actorName,
    detail,
    timestamp: Date.now(),
    ...extra,
  };
  return [entry, ...logs].slice(0, MAX_GUILD_LOGS);
}

export function normalizeGuildTag(tag: string): string {
  return tag.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 5);
}

export function createGuildRecord(params: {
  name: string;
  tag: string;
  description?: string;
  leaderId: string;
  leaderName: string;
  leaderLevel: number;
}): { ok: true; guild: GuildState } | { ok: false; error: string } {
  const cleanName = params.name.trim().slice(0, 32);
  const cleanTag = normalizeGuildTag(params.tag);
  const cleanDesc = (params.description || 'United Frontier Adventurers').trim().slice(0, 120);

  if (cleanName.length < 3) {
    return { ok: false, error: 'Guild name must be at least 3 characters.' };
  }
  if (cleanTag.length < 2) {
    return { ok: false, error: 'Guild tag must be 2 to 5 alphanumeric characters.' };
  }

  const now = Date.now();
  const leaderMember: GuildMember = {
    id: params.leaderId,
    name: params.leaderName,
    role: 'Leader',
    level: params.leaderLevel,
    joinedAt: now,
    online: true,
  };

  const guild: GuildState = {
    id: makeId('guild'),
    name: cleanName,
    tag: cleanTag,
    description: cleanDesc,
    createdAt: now,
    leaderId: params.leaderId,
    members: [leaderMember],
    vault: [],
    logs: appendLog(
      [],
      'created',
      params.leaderId,
      params.leaderName,
      `${params.leaderName} founded [${cleanTag}] ${cleanName}.`
    ),
  };

  return { ok: true, guild };
}

export function createGuildInvite(
  guild: GuildState,
  actorId: string,
  targetPlayerId: string,
  targetPlayerName: string
): { ok: true; invite: GuildInvite; guild: GuildState } | { ok: false; error: string } {
  const actor = guild.members.find((m) => m.id === actorId);
  if (!actor) {
    return { ok: false, error: 'You are not a member of this guild.' };
  }
  if (ROLE_WEIGHT[actor.role] < ROLE_WEIGHT.Officer) {
    return { ok: false, error: 'Only Guild Leaders and Officers can invite players.' };
  }
  const cleanTargetName = targetPlayerName.trim().slice(0, 24);
  if (!cleanTargetName) {
    return { ok: false, error: 'Target player name is required.' };
  }
  if (guild.members.some((m) => m.id === targetPlayerId || m.name.toLowerCase() === cleanTargetName.toLowerCase())) {
    return { ok: false, error: `${cleanTargetName} is already in this guild.` };
  }

  const invite: GuildInvite = {
    id: makeId('ginv'),
    guildId: guild.id,
    guildName: guild.name,
    guildTag: guild.tag,
    invitedById: actor.id,
    invitedByName: actor.name,
    targetPlayerId,
    targetPlayerName: cleanTargetName,
    createdAt: Date.now(),
  };

  const updatedGuild: GuildState = {
    ...guild,
    logs: appendLog(
      guild.logs,
      'invited',
      actor.id,
      actor.name,
      `${actor.name} invited ${cleanTargetName} to the guild.`,
      { targetName: cleanTargetName }
    ),
  };

  return { ok: true, invite, guild: updatedGuild };
}

export function joinGuildFromInvite(
  guild: GuildState,
  invite: GuildInvite,
  playerId: string,
  playerName: string,
  playerLevel: number
): { ok: true; guild: GuildState } | { ok: false; error: string } {
  if (guild.id !== invite.guildId) {
    return { ok: false, error: 'Invite does not match target guild.' };
  }
  if (guild.members.some((m) => m.id === playerId)) {
    return { ok: true, guild };
  }
  const newMember: GuildMember = {
    id: playerId,
    name: playerName,
    role: 'Member',
    level: playerLevel,
    joinedAt: Date.now(),
    online: true,
  };
  return {
    ok: true,
    guild: {
      ...guild,
      members: [...guild.members, newMember],
      logs: appendLog(
        guild.logs,
        'joined',
        playerId,
        playerName,
        `${playerName} joined [${guild.tag}] ${guild.name}.`
      ),
    },
  };
}

export function updateGuildMemberRole(
  guild: GuildState,
  actorId: string,
  targetId: string,
  nextRole: GuildRole
): { ok: true; guild: GuildState } | { ok: false; error: string } {
  const actor = guild.members.find((m) => m.id === actorId);
  const target = guild.members.find((m) => m.id === targetId);
  if (!actor || !target) {
    return { ok: false, error: 'Guild member not found.' };
  }
  if (actor.role !== 'Leader') {
    return { ok: false, error: 'Only the Guild Leader can change member roles.' };
  }
  if (actor.id === target.id && nextRole !== 'Leader') {
    return { ok: false, error: 'Transfer leadership to another member before stepping down.' };
  }
  if (target.role === nextRole) {
    return { ok: true, guild };
  }

  let newLeaderId = guild.leaderId;
  const members = guild.members.map((m) => {
    if (nextRole === 'Leader') {
      if (m.id === target.id) {
        newLeaderId = m.id;
        return { ...m, role: 'Leader' as GuildRole };
      }
      if (m.id === actor.id) {
        return { ...m, role: 'Officer' as GuildRole };
      }
      return m;
    }
    return m.id === target.id ? { ...m, role: nextRole } : m;
  });

  const isPromotion = ROLE_WEIGHT[nextRole] > ROLE_WEIGHT[target.role];
  const action: GuildLogAction = isPromotion ? 'promoted' : 'demoted';
  const detail =
    nextRole === 'Leader'
      ? `${actor.name} transferred Guild Leadership to ${target.name}.`
      : `${actor.name} ${action} ${target.name} to ${nextRole}.`;

  return {
    ok: true,
    guild: {
      ...guild,
      leaderId: newLeaderId,
      members,
      logs: appendLog(guild.logs, action, actor.id, actor.name, detail, {
        targetName: target.name,
      }),
    },
  };
}

export function removeGuildMember(
  guild: GuildState,
  actorId: string,
  targetId: string
): { ok: true; guild: GuildState | null; removedName: string } | { ok: false; error: string } {
  const actor = guild.members.find((m) => m.id === actorId);
  const target = guild.members.find((m) => m.id === targetId);
  if (!actor || !target) {
    return { ok: false, error: 'Guild member not found.' };
  }

  const isSelfLeave = actor.id === target.id;
  if (!isSelfLeave) {
    if (ROLE_WEIGHT[actor.role] <= ROLE_WEIGHT[target.role]) {
      return { ok: false, error: 'Insufficient rank to remove this member.' };
    }
  }

  const remaining = guild.members.filter((m) => m.id !== target.id);
  if (remaining.length === 0) {
    return { ok: true, guild: null, removedName: target.name };
  }

  let leaderId = guild.leaderId;
  const normalizedMembers = remaining.map((m) => ({ ...m }));
  if (target.id === guild.leaderId) {
    normalizedMembers.sort((a, b) => ROLE_WEIGHT[b.role] - ROLE_WEIGHT[a.role] || a.joinedAt - b.joinedAt);
    normalizedMembers[0].role = 'Leader';
    leaderId = normalizedMembers[0].id;
  }

  const action: GuildLogAction = isSelfLeave ? 'left' : 'kicked';
  const detail = isSelfLeave
    ? `${target.name} left the guild.`
    : `${actor.name} removed ${target.name} from the guild.`;

  return {
    ok: true,
    removedName: target.name,
    guild: {
      ...guild,
      leaderId,
      members: normalizedMembers,
      logs: appendLog(guild.logs, action, actor.id, actor.name, detail, {
        targetName: target.name,
      }),
    },
  };
}

export function storeItemInGuildVault(
  guild: GuildState,
  actorId: string,
  itemId: string,
  itemName: string,
  quantity: number
): { ok: true; guild: GuildState } | { ok: false; error: string } {
  const actor = guild.members.find((m) => m.id === actorId);
  if (!actor) {
    return { ok: false, error: 'Must be a guild member to store items.' };
  }
  const qty = Math.floor(Number(quantity));
  if (!Number.isFinite(qty) || qty <= 0) {
    return { ok: false, error: 'Store quantity must be at least 1.' };
  }

  const vault: GuildVaultItem[] = guild.vault.map((v) => ({ ...v }));
  const existing = vault.find((v) => v.itemId === itemId);
  if (existing) {
    existing.quantity += qty;
  } else {
    vault.push({ itemId, quantity: qty });
  }

  return {
    ok: true,
    guild: {
      ...guild,
      vault,
      logs: appendLog(
        guild.logs,
        'stored',
        actor.id,
        actor.name,
        `${actor.name} stored ${qty}× ${itemName}.`,
        { itemId, itemName, quantity: qty }
      ),
    },
  };
}

export function withdrawItemFromGuildVault(
  guild: GuildState,
  actorId: string,
  itemId: string,
  itemName: string,
  quantity: number
): { ok: true; guild: GuildState; withdrawnQty: number } | { ok: false; error: string } {
  const actor = guild.members.find((m) => m.id === actorId);
  if (!actor) {
    return { ok: false, error: 'Must be a guild member to withdraw items.' };
  }
  const qty = Math.floor(Number(quantity));
  if (!Number.isFinite(qty) || qty <= 0) {
    return { ok: false, error: 'Withdraw quantity must be at least 1.' };
  }

  const existing = guild.vault.find((v) => v.itemId === itemId);
  if (!existing || existing.quantity < qty) {
    return { ok: false, error: `Insufficient ${itemName} in the guild vault.` };
  }

  const vault = guild.vault
    .map((v) => (v.itemId === itemId ? { ...v, quantity: v.quantity - qty } : { ...v }))
    .filter((v) => v.quantity > 0);

  return {
    ok: true,
    withdrawnQty: qty,
    guild: {
      ...guild,
      vault,
      logs: appendLog(
        guild.logs,
        'withdrawn',
        actor.id,
        actor.name,
        `${actor.name} withdrew ${qty}× ${itemName}.`,
        { itemId, itemName, quantity: qty }
      ),
    },
  };
}
