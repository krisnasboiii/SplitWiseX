import React, { useEffect, useState } from 'react';
import type { User } from '../../types';
import { searchUsersApi } from '../../api/users.api';
import { createGroupApi } from '../../api/groups.api';
import { Avatar } from '../ui/Avatar';
import { Check, FolderPlus, Search, UserPlus, X } from 'lucide-react';

interface CreateGroupModalProps {
  open: boolean;
  currentUser: User;
  onClose: () => void;
  onGroupCreated: () => void;
}

export function CreateGroupModal({
  open,
  currentUser,
  onClose,
  onGroupCreated,
}: CreateGroupModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [memberQuery, setMemberQuery] = useState('');
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [selectedMembers, setSelectedMembers] = useState<User[]>([]);
  const [searching, setSearching] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setName('');
    setDescription('');
    setMemberQuery('');
    setSelectedMembers([]);
    setError(null);
    setSubmitting(false);

    // Initial search: load available users
    fetchUsers('');
  }, [open]);

  async function fetchUsers(q: string) {
    setSearching(true);
    try {
      const res = await searchUsersApi(q);
      if (res.success && res.data?.users) {
        setSearchResults(res.data.users);
      }
    } finally {
      setSearching(false);
    }
  }

  function handleQueryChange(e: React.ChangeEvent<HTMLInputElement>) {
    const val = e.target.value;
    setMemberQuery(val);
    fetchUsers(val);
  }

  function toggleMember(user: User) {
    if (selectedMembers.some((m) => m.id === user.id)) {
      setSelectedMembers((prev) => prev.filter((m) => m.id !== user.id));
    } else {
      setSelectedMembers((prev) => [...prev, user]);
      setMemberQuery('');
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError('Group name must be at least 2 characters.');
      return;
    }

    if (selectedMembers.length === 0) {
      setError('Select at least one registered member to share expenses with.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await createGroupApi({
        name: name.trim(),
        description: description.trim() || undefined,
        memberIds: selectedMembers.map((m) => m.id),
      });

      if (res.success) {
        onGroupCreated();
        onClose();
      } else {
        setError(res.error?.message || 'Failed to create group.');
      }
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred.');
    } finally {
      setSubmitting(false);
    }
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#010736]/80 p-4 backdrop-blur-sm animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
    >
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-2xl bg-[#0D1C42] border border-[#22396F]/70 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#22396F]/50 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#22396F]/60 text-[#34D399]">
              <FolderPlus className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-[#FCF1D0]">Create New Group</h2>
              <p className="text-[11px] text-[#FCF1D0]/60">Share expenses with registered members</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#FCF1D0]/60 hover:bg-[#22396F]/40 hover:text-[#FCF1D0] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-[#F87171]/15 border border-[#F87171]/30 text-xs text-[#F87171]">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#FCF1D0]/80 mb-1">Group Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Goa Trip 2026, Apartment 4B Rent"
              required
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#010736]/70 border border-[#22396F]/60 text-xs text-[#FCF1D0] placeholder-[#FCF1D0]/30 focus:border-[#34D399] focus:outline-none focus:ring-1 focus:ring-[#34D399]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#FCF1D0]/80 mb-1">Description (Optional)</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Beach house, groceries & dining"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#010736]/70 border border-[#22396F]/60 text-xs text-[#FCF1D0] placeholder-[#FCF1D0]/30 focus:border-[#34D399] focus:outline-none focus:ring-1 focus:ring-[#34D399]"
            />
          </div>

          {/* Member Selection */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-[#FCF1D0]/80">
                Add Members from Database ({selectedMembers.length + 1} total)
              </label>
              <span className="text-[10px] text-[#34D399] font-medium">You are automatically an Admin</span>
            </div>

            {/* Selected Members Badges */}
            <div className="flex flex-wrap gap-1.5 mb-2.5">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#22396F]/40 border border-[#22396F] text-xs text-[#FCF1D0]">
                <Avatar user={currentUser} size="xs" />
                <span>{currentUser.fullName} (You)</span>
              </div>
              {selectedMembers.map((m) => (
                <div
                  key={m.id}
                  className="inline-flex items-center gap-1.5 pl-2 pr-1.5 py-1 rounded-lg bg-[#34D399]/15 border border-[#34D399]/30 text-xs text-[#34D399]"
                >
                  <Avatar user={m} size="xs" />
                  <span>{m.fullName}</span>
                  <button
                    type="button"
                    onClick={() => toggleMember(m)}
                    className="p-0.5 rounded hover:bg-[#34D399]/30 transition-colors cursor-pointer"
                  >
                    <X className="w-3 h-3 text-[#34D399]" />
                  </button>
                </div>
              ))}
            </div>

            {/* Search Input */}
            <div className="relative mb-2">
              <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-[#FCF1D0]/40" />
              <input
                type="text"
                value={memberQuery}
                onChange={handleQueryChange}
                placeholder="Search registered members by name or @username..."
                className="w-full pl-8 pr-3.5 py-2 rounded-xl bg-[#010736]/70 border border-[#22396F]/60 text-xs text-[#FCF1D0] placeholder-[#FCF1D0]/30 focus:border-[#34D399] focus:outline-none focus:ring-1 focus:ring-[#34D399]"
              />
            </div>

            {/* Search Results List */}
            <div className="max-h-40 overflow-y-auto rounded-xl bg-[#010736]/50 border border-[#22396F]/40 divide-y divide-[#22396F]/30">
              {searching ? (
                <div className="p-3 text-center text-xs text-[#FCF1D0]/50">Searching database...</div>
              ) : searchResults.length === 0 ? (
                <div className="p-3 text-center text-xs text-[#FCF1D0]/50">No registered members found.</div>
              ) : (
                searchResults.map((user) => {
                  const isSelected = selectedMembers.some((m) => m.id === user.id);
                  return (
                    <button
                      key={user.id}
                      type="button"
                      onClick={() => toggleMember(user)}
                      className={`w-full flex items-center justify-between p-2.5 text-left transition-colors cursor-pointer ${
                        isSelected ? 'bg-[#22396F]/30' : 'hover:bg-[#22396F]/20'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Avatar user={user} size="sm" />
                        <div>
                          <div className="text-xs font-semibold text-[#FCF1D0]">{user.fullName}</div>
                          <div className="text-[10px] text-[#FCF1D0]/50 font-mono">@{user.username} · {user.email}</div>
                        </div>
                      </div>
                      <div
                        className={`w-5 h-5 rounded-md flex items-center justify-center border transition-all ${
                          isSelected
                            ? 'bg-[#34D399] border-[#34D399] text-[#010736]'
                            : 'border-[#22396F]/60 text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Footer Submit */}
          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2.5 rounded-xl bg-[#010736]/70 hover:bg-[#22396F]/40 border border-[#22396F]/50 text-xs font-semibold text-[#FCF1D0] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-[#34D399] hover:bg-[#2ec28c] text-[#010736] font-display font-bold text-xs flex items-center gap-2 shadow-lg shadow-[#34D399]/20 transition-all cursor-pointer disabled:opacity-50"
            >
              {submitting ? (
                <span className="w-3.5 h-3.5 border-2 border-[#010736] border-t-transparent rounded-full animate-spin" />
              ) : (
                <FolderPlus className="w-4 h-4" />
              )}
              <span>Create Group</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
