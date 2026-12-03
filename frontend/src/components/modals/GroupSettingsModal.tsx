import React, { useEffect, useState } from 'react';
import type { Group, MemberBalance, User } from '../../types';
import { searchUsersApi } from '../../api/users.api';
import { addGroupMembersApi, removeGroupMemberApi, updateGroupApi } from '../../api/groups.api';
import { Avatar } from '../ui/Avatar';
import { formatSignedPaise } from '../../utils/format';
import { Check, Crown, Search, Settings, ShieldAlert, Trash2, UserMinus, UserPlus, X } from 'lucide-react';

interface GroupSettingsModalProps {
  open: boolean;
  group: Group;
  currentUser: User;
  memberBalances: MemberBalance[];
  onClose: () => void;
  onUpdated: () => Promise<void> | void;
  onRequestDeleteGroup: () => void;
}

export function GroupSettingsModal({
  open,
  group,
  currentUser,
  memberBalances,
  onClose,
  onUpdated,
  onRequestDeleteGroup,
}: GroupSettingsModalProps) {
  const [name, setName] = useState(group.name);
  const [description, setDescription] = useState(group.description ?? '');
  const [memberQuery, setMemberQuery] = useState('');
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [addingUserId, setAddingUserId] = useState<string | null>(null);
  const [removingUserId, setRemovingUserId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const currency = currentUser.currencySymbol || '₹';
  const members = group.members ?? [];
  const currentMember = members.find((m) => m.userId === currentUser.id);
  const isAdmin = currentMember?.role === 'ADMIN';
  const existingMemberIds = new Set(members.map((m) => m.userId));
  const balanceByUser = Object.fromEntries(memberBalances.map((b) => [b.userId, b]));

  useEffect(() => {
    if (!open) return;
    setName(group.name);
    setDescription(group.description ?? '');
    setMemberQuery('');
    setError(null);
    setSuccessMsg(null);
    fetchCandidateUsers('');
  }, [open, group.id, group.name, group.description]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, saving, onClose]);

  async function fetchCandidateUsers(q: string) {
    setSearching(true);
    try {
      const res = await searchUsersApi(q);
      if (res.success && res.data?.users) {
        setSearchResults(res.data.users.filter((u) => !existingMemberIds.has(u.id)));
      }
    } finally {
      setSearching(false);
    }
  }

  function handleSearchChange(e: React.ChangeEvent<HTMLInputElement>) {
    const val = e.target.value;
    setMemberQuery(val);
    fetchCandidateUsers(val);
  }

  async function handleSaveDetails(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    if (name.trim().length < 2) {
      setError('Group name must be at least 2 characters.');
      return;
    }

    setSaving(true);
    try {
      const res = await updateGroupApi(group.id, {
        name: name.trim(),
        description: description.trim() || null,
      });
      if (res.success) {
        setSuccessMsg('Group details updated.');
        await onUpdated();
      } else {
        setError(res.error?.message || 'Failed to update group details.');
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleAddMember(user: User) {
    setError(null);
    setSuccessMsg(null);
    setAddingUserId(user.id);
    try {
      const res = await addGroupMembersApi(group.id, [user.id]);
      if (res.success) {
        setSuccessMsg(`Added ${user.fullName} to the group.`);
        setSearchResults((prev) => prev.filter((u) => u.id !== user.id));
        await onUpdated();
      } else {
        setError(res.error?.message || 'Unable to add member.');
      }
    } finally {
      setAddingUserId(null);
    }
  }

  async function handleRemoveMember(userId: string, fullName: string) {
    setError(null);
    setSuccessMsg(null);
    setRemovingUserId(userId);
    try {
      const res = await removeGroupMemberApi(group.id, userId);
      if (res.success) {
        setSuccessMsg(`Removed ${fullName} from the group.`);
        await onUpdated();
      } else {
        setError(res.error?.message || 'Unable to remove member.');
      }
    } finally {
      setRemovingUserId(null);
    }
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#010736]/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="group-settings-title"
    >
      <div className="flex max-h-[90dvh] w-full max-w-xl flex-col rounded-t-3xl border border-[#22396F]/70 bg-[#0D1C42] shadow-2xl sm:rounded-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#22396F]/50 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#22396F]/60 text-[#34D399]">
              <Settings className="h-4 w-4" />
            </div>
            <div>
              <h2 id="group-settings-title" className="font-display text-base font-bold text-[#FCF1D0]">
                Group Settings
              </h2>
              <p className="text-[11px] text-[#FCF1D0]/60">
                Manage details, members ({members.length}), and permissions
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#FCF1D0]/60 transition-colors hover:bg-[#22396F]/40 hover:text-[#FCF1D0] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {error && (
            <div className="rounded-xl bg-[#F87171]/15 border border-[#F87171]/35 p-3 text-xs text-[#F87171]">
              {error}
            </div>
          )}
          {successMsg && (
            <div className="flex items-center gap-2 rounded-xl bg-[#34D399]/15 border border-[#34D399]/35 p-3 text-xs text-[#34D399]">
              <Check className="h-4 w-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Group Identity Form */}
          <form onSubmit={handleSaveDetails} className="space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#FCF1D0]/70">
                Group Details
              </h3>
              {!isAdmin && (
                <span className="text-[10px] text-[#FCF1D0]/50">Only admins can edit</span>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[#FCF1D0]/80 mb-1">Group Name</label>
              <input
                type="text"
                value={name}
                disabled={!isAdmin}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#010736]/70 border border-[#22396F]/60 text-xs text-[#FCF1D0] placeholder-[#FCF1D0]/30 focus:border-[#34D399] focus:outline-none disabled:opacity-60"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#FCF1D0]/80 mb-1">Description</label>
              <input
                type="text"
                value={description}
                disabled={!isAdmin}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Trip, apartment, or shared expenses note"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#010736]/70 border border-[#22396F]/60 text-xs text-[#FCF1D0] placeholder-[#FCF1D0]/30 focus:border-[#34D399] focus:outline-none disabled:opacity-60"
              />
            </div>

            {isAdmin && (
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-xl bg-[#22396F] hover:bg-[#2c498e] active:scale-[0.98] text-xs font-semibold text-[#FCF1D0] transition-colors cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Details'}
                </button>
              </div>
            )}
          </form>

          {/* Current Members List */}
          <div className="space-y-3 border-t border-[#22396F]/40 pt-5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#FCF1D0]/70">
              Current Members ({members.length})
            </h3>
            <ul className="divide-y divide-[#22396F]/30 rounded-xl bg-[#010736]/55 border border-[#22396F]/40">
              {members.map((m) => {
                const netPaise = balanceByUser[m.userId]?.netBalancePaise ?? 0;
                const isCreator = m.userId === group.createdByUserId;
                const canRemove =
                  !isCreator && (isAdmin || m.userId === currentUser.id);

                return (
                  <li key={m.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Avatar user={m.user} size="sm" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-xs font-semibold text-[#FCF1D0]">
                            {m.user.fullName}
                            {m.userId === currentUser.id ? ' (You)' : ''}
                          </span>
                          {m.role === 'ADMIN' && (
                            <span className="inline-flex items-center gap-0.5 rounded bg-[#22396F] px-1.5 py-0.5 text-[9px] font-semibold text-[#34D399]">
                              <Crown className="h-2.5 w-2.5" /> ADMIN
                            </span>
                          )}
                        </div>
                        <p className="truncate font-mono text-[10px] text-[#FCF1D0]/50">
                          @{m.user.username} ·{' '}
                          <span
                            className={
                              netPaise > 0
                                ? 'text-[#34D399]'
                                : netPaise < 0
                                  ? 'text-[#F87171]'
                                  : 'text-[#FCF1D0]/50'
                            }
                          >
                            {netPaise === 0 ? 'Settled' : formatSignedPaise(netPaise, currency)}
                          </span>
                        </p>
                      </div>
                    </div>

                    {canRemove && (
                      <button
                        type="button"
                        disabled={removingUserId === m.userId}
                        onClick={() => handleRemoveMember(m.userId, m.user.fullName)}
                        title={
                          netPaise !== 0
                            ? 'Must be settled before removing'
                            : m.userId === currentUser.id
                              ? 'Leave group'
                              : `Remove ${m.user.fullName}`
                        }
                        className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-medium text-[#FCF1D0]/60 transition-colors hover:bg-[#F87171]/15 hover:text-[#F87171] cursor-pointer disabled:opacity-50"
                      >
                        <UserMinus className="h-3.5 w-3.5" />
                        <span>{m.userId === currentUser.id ? 'Leave' : 'Remove'}</span>
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Add Registered Members (Admin Only) */}
          {isAdmin && (
            <div className="space-y-3 border-t border-[#22396F]/40 pt-5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#FCF1D0]/70 flex items-center gap-1.5">
                <UserPlus className="h-3.5 w-3.5 text-[#34D399]" /> Add Registered Members
              </h3>
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#FCF1D0]/40" />
                <input
                  type="text"
                  value={memberQuery}
                  onChange={handleSearchChange}
                  placeholder="Search by full name, @username, or email..."
                  className="w-full pl-8 pr-3.5 py-2 rounded-xl bg-[#010736]/70 border border-[#22396F]/60 text-xs text-[#FCF1D0] placeholder-[#FCF1D0]/30 focus:border-[#34D399] focus:outline-none"
                />
              </div>

              <div className="max-h-36 overflow-y-auto rounded-xl bg-[#010736]/50 border border-[#22396F]/40 divide-y divide-[#22396F]/30">
                {searching ? (
                  <div className="p-3 text-center text-xs text-[#FCF1D0]/50">Searching registered users...</div>
                ) : searchResults.length === 0 ? (
                  <div className="p-3 text-center text-xs text-[#FCF1D0]/50">
                    No additional registered users match your search.
                  </div>
                ) : (
                  searchResults.map((u) => (
                    <div key={u.id} className="flex items-center justify-between gap-2 p-2.5">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Avatar user={u} size="sm" />
                        <div className="min-w-0">
                          <div className="truncate text-xs font-semibold text-[#FCF1D0]">{u.fullName}</div>
                          <div className="truncate font-mono text-[10px] text-[#FCF1D0]/50">
                            @{u.username} · {u.email}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={addingUserId === u.id}
                        onClick={() => handleAddMember(u)}
                        className="shrink-0 rounded-lg bg-[#34D399]/15 border border-[#34D399]/35 px-2.5 py-1 text-[11px] font-semibold text-[#34D399] transition-colors hover:bg-[#34D399]/25 cursor-pointer disabled:opacity-50"
                      >
                        {addingUserId === u.id ? 'Adding...' : 'Add'}
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Danger Zone (Admin Only) */}
          {isAdmin && (
            <div className="rounded-xl border border-[#F87171]/30 bg-[#F87171]/10 p-4 flex items-center justify-between gap-4">
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="h-4 w-4 text-[#F87171] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-[#F87171]">Danger Zone</p>
                  <p className="text-[11px] text-[#FCF1D0]/65">
                    Permanently delete this group and all its expense records.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onRequestDeleteGroup}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#F87171] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#e05252] active:scale-[0.98] cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete Group</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
