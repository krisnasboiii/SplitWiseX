import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  ChevronRight,
  FolderPlus,
  Handshake,
  Receipt,
  UserPlus,
} from 'lucide-react';
import type { ActivityItem, ActivityType, Group, User } from '../types';
import { getActivityApi, type ActivityFilter } from '../api/activity.api';
import { Avatar } from '../components/ui/Avatar';
import { formatPaise, formatRelativeDate } from '../utils/format';

interface ActivityPageProps {
  currentUser: User;
  groups: Group[];
  refreshNonce: number;
  searchQuery?: string;
}

const TABS: { id: ActivityFilter; label: string }[] = [
  { id: 'all', label: 'All Activity' },
  { id: 'expenses', label: 'Expenses' },
  { id: 'settlements', label: 'Settlements' },
  { id: 'groups', label: 'Groups & Members' },
];

function getDateBucketLabel(isoDate: string): 'Today' | 'Yesterday' | 'Earlier' {
  const target = new Date(isoDate);
  const now = new Date();

  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - 86400000;
  const targetDay = new Date(target.getFullYear(), target.getMonth(), target.getDate()).getTime();

  if (targetDay >= startOfToday) return 'Today';
  if (targetDay >= startOfYesterday) return 'Yesterday';
  return 'Earlier';
}

export function ActivityPage({
  currentUser,
  groups,
  refreshNonce,
  searchQuery = '',
}: ActivityPageProps) {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<ActivityFilter>('all');
  const [selectedGroupId, setSelectedGroupId] = useState<string>('');
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const currency = currentUser.currencySymbol || '₹';
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchActivities = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getActivityApi({
        filter,
        groupId: selectedGroupId || undefined,
      });
      if (res.success && res.data?.activities) {
        setActivities(res.data.activities);
      } else {
        setError(res.error?.message || 'Unable to load activity feed.');
      }
    } catch (err: any) {
      setError(err.message || 'Network error while fetching activity.');
    } finally {
      setLoading(false);
    }
  }, [filter, selectedGroupId]);

  useEffect(() => {
    fetchActivities();
  }, [fetchActivities, refreshNonce]);

  const filteredActivities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return activities;
    return activities.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.subtitle.toLowerCase().includes(q) ||
        a.group?.name.toLowerCase().includes(q) ||
        a.actor?.fullName.toLowerCase().includes(q)
    );
  }, [activities, searchQuery]);

  const groupedByBucket = useMemo(() => {
    const buckets: { label: string; items: ActivityItem[] }[] = [
      { label: 'Today', items: [] },
      { label: 'Yesterday', items: [] },
      { label: 'Earlier', items: [] },
    ];

    for (const item of filteredActivities) {
      const bucketLabel = getDateBucketLabel(item.createdAt);
      const target = buckets.find((b) => b.label === bucketLabel);
      if (target) target.items.push(item);
    }

    return buckets.filter((b) => b.items.length > 0);
  }, [filteredActivities]);

  const renderTypeIcon = (type: ActivityType) => {
    switch (type) {
      case 'EXPENSE_ADDED':
        return (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#22396F] text-[#FCF1D0]">
            <Receipt className="h-4 w-4" aria-hidden="true" />
          </div>
        );
      case 'SETTLEMENT_COMPLETED':
        return (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#34D399]/15 text-[#34D399]">
            <Handshake className="h-4 w-4" aria-hidden="true" />
          </div>
        );
      case 'GROUP_CREATED':
        return (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#22396F]/70 text-[#FCF1D0]">
            <FolderPlus className="h-4 w-4" aria-hidden="true" />
          </div>
        );
      case 'MEMBER_ADDED':
        return (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#22396F]/70 text-[#34D399]">
            <UserPlus className="h-4 w-4" aria-hidden="true" />
          </div>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[#34D399]">
            Chronological audit log
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#FCF1D0] sm:text-3xl">
            Activity Feed
          </h1>
          <p className="mt-1 text-xs text-[#FCF1D0]/60">
            Real-time ledger of expenses, settlements, groups, and member updates.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
          {/* Group Filter */}
          {groups.length > 0 && (
            <select
              aria-label="Filter activity by group"
              value={selectedGroupId}
              onChange={(e) => setSelectedGroupId(e.target.value)}
              className="rounded-xl border border-[#22396F]/60 bg-[#0D1C42] px-3 py-2 text-xs text-[#FCF1D0] focus:border-[#34D399] focus:outline-none"
            >
              <option value="" className="bg-[#0D1C42]">
                All Groups
              </option>
              {groups.map((g) => (
                <option key={g.id} value={g.id} className="bg-[#0D1C42]">
                  {g.name}
                </option>
              ))}
            </select>
          )}

          {/* Type Filter Tabs */}
          <div
            role="tablist"
            aria-label="Filter activity by type"
            className="inline-flex items-center gap-1 overflow-x-auto rounded-xl border border-[#FCF1D0]/10 bg-[#0D1C42] p-1"
          >
            {TABS.map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(tab.id)}
                  className={`min-h-[34px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? 'bg-[#22396F] text-[#FCF1D0]' : 'text-[#FCF1D0]/65 hover:text-[#FCF1D0]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Error State */}
      {error && (
        <div className="flex items-center justify-between rounded-2xl border border-[#F87171]/35 bg-[#F87171]/10 p-4 text-xs text-[#F87171]">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={fetchActivities}
            className="rounded-lg bg-[#22396F] px-3 py-1.5 font-semibold text-[#FCF1D0] cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading State */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 rounded-2xl bg-[#0D1C42] border border-[#22396F]/40 animate-pulse" />
          ))}
        </div>
      ) : groupedByBucket.length === 0 ? (
        <div className="rounded-2xl bg-[#0D1C42] border border-[#22396F]/50 p-12 text-center shadow-xl">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#010736] border border-[#22396F]/60 flex items-center justify-center text-[#34D399] mb-4">
            <Activity className="w-7 h-7" />
          </div>
          <h2 className="font-display text-lg font-bold text-[#FCF1D0]">
            {filter === 'all' && !selectedGroupId && !searchQuery.trim()
              ? 'No activity recorded yet'
              : 'No matching activity found'}
          </h2>
          <p className="text-xs text-[#FCF1D0]/60 max-w-md mx-auto mt-2 leading-relaxed">
            {filter === 'all' && !selectedGroupId && !searchQuery.trim()
              ? 'Create a group, add expenses, or record settlements to see real-time audit events here.'
              : 'Try switching the activity filter or clearing your search query.'}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {groupedByBucket.map((bucket) => (
            <section key={bucket.label} aria-label={`${bucket.label} activity`}>
              <h2 className="mb-3 font-display text-xs font-semibold uppercase tracking-wider text-[#FCF1D0]/60">
                {bucket.label}
              </h2>
              <div className="overflow-hidden rounded-2xl border border-[#FCF1D0]/10 bg-[#0D1C42] divide-y divide-[#FCF1D0]/10 shadow-xl">
                {bucket.items.map((item) => {
                  const actorAsUser: User | null = item.actor
                    ? {
                        ...item.actor,
                        email: '',
                        createdAt: item.createdAt,
                      }
                    : null;
                  const exactTimestamp = new Date(item.createdAt).toLocaleString('en-IN');

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigate(`/groups/${item.groupId}`)}
                      className="group flex w-full items-center justify-between gap-4 px-4 py-4 text-left transition-colors hover:bg-[#22396F]/30 sm:px-6 cursor-pointer"
                    >
                      <div className="flex min-w-0 items-start gap-3.5">
                        {renderTypeIcon(item.type)}
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#FCF1D0]">{item.title}</p>
                          <p className="mt-0.5 text-xs text-[#FCF1D0]/65">{item.subtitle}</p>
                          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#FCF1D0]/50">
                            <Avatar user={actorAsUser} size="xs" />
                            <span>
                              {item.actorUserId === currentUser.id
                                ? 'You'
                                : item.actor?.fullName ?? 'Member'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="rounded bg-[#010736]/70 border border-[#22396F]/50 px-1.5 py-0.5 text-[10px] font-medium text-[#FCF1D0]/75">
                              {item.group?.name || 'Group'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums" title={exactTimestamp}>
                              {formatRelativeDate(item.createdAt)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-3">
                        {typeof item.amountPaise === 'number' && item.amountPaise > 0 && (
                          <div className="text-right">
                            <p
                              className={`text-[10px] font-medium uppercase tracking-wider ${
                                item.type === 'SETTLEMENT_COMPLETED'
                                  ? 'text-[#34D399]'
                                  : 'text-[#FCF1D0]/55'
                              }`}
                            >
                              {item.type === 'SETTLEMENT_COMPLETED' ? 'Settled' : 'Amount'}
                            </p>
                            <p
                              className={`font-mono text-sm font-semibold tabular-nums ${
                                item.type === 'SETTLEMENT_COMPLETED'
                                  ? 'text-[#34D399]'
                                  : 'text-[#FCF1D0]'
                              }`}
                            >
                              {formatPaise(item.amountPaise, currency)}
                            </p>
                          </div>
                        )}
                        <ChevronRight
                          className="h-4 w-4 text-[#FCF1D0]/35 transition-transform group-hover:translate-x-0.5 group-hover:text-[#FCF1D0]/80"
                          aria-hidden="true"
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
