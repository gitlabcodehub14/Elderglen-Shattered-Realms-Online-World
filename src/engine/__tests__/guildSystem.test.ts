import {
  createGuildInvite,
  createGuildRecord,
  joinGuildFromInvite,
  removeGuildMember,
  storeItemInGuildVault,
  updateGuildMemberRole,
  withdrawItemFromGuildVault,
} from '../guildSystem';

describe('Guild & Clan System', () => {
  test('creates guild with normalized tag, Leader role, and created audit log', () => {
    const res = createGuildRecord({
      name: 'Sunhaven Vanguard',
      tag: 'vngd!',
      description: 'Protectors of the eastern meridian',
      leaderId: 'p1',
      leaderName: 'Kaelen',
      leaderLevel: 12,
    });

    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.guild.tag).toBe('VNGD');
    expect(res.guild.leaderId).toBe('p1');
    expect(res.guild.members).toHaveLength(1);
    expect(res.guild.members[0].role).toBe('Leader');
    expect(res.guild.logs[0].action).toBe('created');
  });

  test('handles player invites, role promotions, leadership transfer, and member removal', () => {
    const created = createGuildRecord({
      name: 'Astral Blades',
      tag: 'AST',
      leaderId: 'p1',
      leaderName: 'Aria',
      leaderLevel: 15,
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const invited = createGuildInvite(created.guild, 'p1', 'p2', 'Borin');
    expect(invited.ok).toBe(true);
    if (!invited.ok) return;
    expect(invited.guild.logs[0].action).toBe('invited');

    const joined = joinGuildFromInvite(invited.guild, invited.invite, 'p2', 'Borin', 10);
    expect(joined.ok).toBe(true);
    if (!joined.ok) return;
    expect(joined.guild.members).toHaveLength(2);
    expect(joined.guild.members[1].role).toBe('Member');

    // Member cannot invite
    const deniedInvite = createGuildInvite(joined.guild, 'p2', 'p3', 'Cyrus');
    expect(deniedInvite.ok).toBe(false);

    // Promote p2 to Officer
    const promoted = updateGuildMemberRole(joined.guild, 'p1', 'p2', 'Officer');
    expect(promoted.ok).toBe(true);
    if (!promoted.ok) return;
    expect(promoted.guild.members.find((m) => m.id === 'p2')?.role).toBe('Officer');
    expect(promoted.guild.logs[0].action).toBe('promoted');

    // Officer can invite p3
    const officerInvite = createGuildInvite(promoted.guild, 'p2', 'p3', 'Cyrus');
    expect(officerInvite.ok).toBe(true);
    if (!officerInvite.ok) return;

    const joined3 = joinGuildFromInvite(officerInvite.guild, officerInvite.invite, 'p3', 'Cyrus', 7);
    expect(joined3.ok).toBe(true);
    if (!joined3.ok) return;

    // Leader transfers leadership to Officer p2
    const transferred = updateGuildMemberRole(joined3.guild, 'p1', 'p2', 'Leader');
    expect(transferred.ok).toBe(true);
    if (!transferred.ok) return;
    expect(transferred.guild.leaderId).toBe('p2');
    expect(transferred.guild.members.find((m) => m.id === 'p1')?.role).toBe('Officer');

    // New leader kicks p3
    const kicked = removeGuildMember(transferred.guild, 'p2', 'p3');
    expect(kicked.ok).toBe(true);
    if (!kicked.ok || !kicked.guild) return;
    expect(kicked.guild.members).toHaveLength(2);
    expect(kicked.guild.logs[0].action).toBe('kicked');
  });

  test('manages shared guild vault deposits and withdrawals with audit logs', () => {
    const created = createGuildRecord({
      name: 'Meridian Vaultkeepers',
      tag: 'MVK',
      leaderId: 'p1',
      leaderName: 'Darian',
      leaderLevel: 20,
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const stored1 = storeItemInGuildVault(created.guild, 'p1', 'mat-sunleaf', 'Sunleaf Herb', 5);
    expect(stored1.ok).toBe(true);
    if (!stored1.ok) return;
    expect(stored1.guild.vault).toEqual([{ itemId: 'mat-sunleaf', quantity: 5 }]);
    expect(stored1.guild.logs[0].action).toBe('stored');
    expect(stored1.guild.logs[0].quantity).toBe(5);

    const withdrew = withdrawItemFromGuildVault(stored1.guild, 'p1', 'mat-sunleaf', 'Sunleaf Herb', 2);
    expect(withdrew.ok).toBe(true);
    if (!withdrew.ok) return;
    expect(withdrew.guild.vault).toEqual([{ itemId: 'mat-sunleaf', quantity: 3 }]);
    expect(withdrew.guild.logs[0].action).toBe('withdrawn');
    expect(withdrew.guild.logs[0].quantity).toBe(2);

    // Prevent over-withdrawal
    const overdraw = withdrawItemFromGuildVault(withdrew.guild, 'p1', 'mat-sunleaf', 'Sunleaf Herb', 10);
    expect(overdraw.ok).toBe(false);
  });
});
