import { useState } from 'react';
import type { Group, User } from '../types';
import { Avatar } from '../components/ui/Avatar';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { deleteGroupApi } from '../api/groups.api';
import { formatPaise, formatSignedPaise } from '../utils/format';
import { FolderPlus, Search, Trash2, Users } from 'lucide-react';

interface GroupsPageProps {
  currentUser: User;
  groups: Group[];
  loadingGroups: boolean;
  externalSearchQuery?: string;
  onRefreshGroups: () => void;
  onSelectGroup: (groupId: string) => void;
  onOpenCreateGroup: () => void;
}

export function GroupsPage({
  currentUser,
  groups,
  loadingGroups,
  externalSearchQuery = '',
  onRefreshGroups,
  onSelectGroup,
  onOpenCreateGroup,
}: GroupsPageProps) {
  const [filterQuery, setFilterQuery] = useState('');
  const [groupToDelete, setGroupToDelete] = useState<Group | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const currency = currentUser.currencySymbol || '₹';
  const effectiveQuery = (filterQuery || externalSearchQuery).trim().toLowerCase();

  const filtered = effectiveQuery
    ? groups.filter(
        (g) =>
          g.name.toLowerCase().includes(effectiveQuery) ||
          g.description?.toLowerCase().includes(effectiveQuery)
      )
    : groups;

  async function handleDeleteConfirm() {
    if (!groupToDelete) return;
    setIsDeleting(true);
    try {
      const res = await deleteGroupApi(groupToDelete.id);
      if (res.success) {
        onRefreshGroups();
        setGroupToDelete(null);
      }
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#FCF1D0]">
            My Groups
          </h1>
          <p className="text-xs text-[#FCF1D0]/60 mt-1">
            Manage your shared ledgers and track collective expenses.
          </p>
        </div>

        <button
          onClick={onOpenCreateGroup}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#34D399] hover:bg-[#2ec28c] active:scale-[0.98] text-[#010736] font-display font-bold text-xs shadow-md transition-colors self-start cursor-pointer"
        >
          <FolderPlus className="w-4 h-4" />
          <span>Create Group</span>
        </button>
      </div>

      {/* Filter Bar */}
      {groups.length > 0 && (
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-[#FCF1D0]/40" />
          <input
            type="text"
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            placeholder="Filter groups by name..."
            className="w-full pl-8 pr-3.5 py-2 rounded-xl bg-[#010736]/70 border border-[#22396F]/60 text-xs text-[#FCF1D0] placeholder-[#FCF1D0]/30 focus:border-[#34D399] focus:outline-none focus:ring-1 focus:ring-[#34D399]"
          />
        </div>
      )}

      {/* Group Cards Grid */}
      {loadingGroups ? (
        <div className="py-12 text-center text-xs text-[#FCF1D0]/50">Loading groups from PostgreSQL...</div>
      ) : groups.length === 0 ? (
        <div className="rounded-2xl bg-[#0D1C42] border border-[#22396F]/50 p-12 text-center shadow-xl">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#010736] border border-[#22396F]/60 flex items-center justify-center text-[#34D399] mb-4">
            <Users className="w-7 h-7" />
          </div>
          <h2 className="font-display text-lg font-bold text-[#FCF1D0]">You are not in any groups yet</h2>
          <p className="text-xs text-[#FCF1D0]/60 max-w-md mx-auto mt-2 mb-6 leading-relaxed">
            Create a group for your apartment, road trip, or team lunch to start splitting expenses fairly.
          </p>
          <button
            onClick={onOpenCreateGroup}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#34D399] text-[#010736] font-display font-bold text-xs transition-colors cursor-pointer"
          >
            <FolderPlus className="w-4 h-4" />
            <span>Create a Group</span>
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-12 text-center text-xs text-[#FCF1D0]/50">
          No groups matching "{filterQuery || externalSearchQuery}"
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((g) => {
            const isCreator = g.createdByUserId === currentUser.id;
            const net = g.myNetBalancePaise ?? 0;
            const totalSpent = g.totalExpensesPaise ?? 0;

            return (
              <div
                key={g.id}
                className="flex flex-col justify-between p-5 rounded-2xl bg-[#0D1C42] border border-[#22396F]/60 hover:border-[#34D399]/40 transition-colors shadow-lg group"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <h3
                      onClick={() => onSelectGroup(g.id)}
                      className="font-display text-base font-bold text-[#FCF1D0] group-hover:text-[#34D399] transition-colors cursor-pointer"
                    >
                      {g.name}
                    </h3>
                    {isCreator && (
                      <button
                        type="button"
                        onClick={() => setGroupToDelete(g)}
                        title="Delete Group"
                        className="text-[#FCF1D0]/30 hover:text-[#F87171] p-1 rounded-lg transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-[#FCF1D0]/60 line-clamp-2">
                    {g.description || 'No description provided'}
                  </p>

                  <div className="mt-4 flex items-center justify-between rounded-xl bg-[#010736]/55 px-3 py-2 text-xs">
                    <div>
                      <span className="text-[10px] text-[#FCF1D0]/50 block">Total spent</span>
                      <span className="font-mono font-semibold text-[#FCF1D0] tabular-nums">
                        {formatPaise(totalSpent, currency)}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-[#FCF1D0]/50 block">Your balance</span>
                      <span
                        className={`font-mono font-semibold tabular-nums ${
                          net > 0
                            ? 'text-[#34D399]'
                            : net < 0
                              ? 'text-[#F87171]'
                              : 'text-[#FCF1D0]/60'
                        }`}
                      >
                        {net === 0 ? 'Settled' : formatSignedPaise(net, currency)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-4 mt-4 border-t border-[#22396F]/30 flex items-center justify-between text-xs">
                  <div className="flex items-center -space-x-1.5">
                    {g.members?.map((m) => (
                      <Avatar key={m.userId} user={m.user} size="xs" ring />
                    ))}
                    <span className="text-[10px] font-mono text-[#FCF1D0]/60 pl-2">
                      {g._count?.members || 0} members
                    </span>
                  </div>

                  <button
                    onClick={() => onSelectGroup(g.id)}
                    className="font-semibold text-xs text-[#34D399] hover:underline cursor-pointer"
                  >
                    Open Ledger →
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Delete Group Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(groupToDelete)}
        title={`Delete group "${groupToDelete?.name}"?`}
        description="This will permanently remove the group and all its associated expense ledger records from the database. This action cannot be undone."
        confirmLabel="Delete Group"
        isDestructive
        isProcessing={isDeleting}
        onConfirm={handleDeleteConfirm}
        onClose={() => setGroupToDelete(null)}
      />
    </div>
  );
}
