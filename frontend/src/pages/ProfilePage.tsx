import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  Check,
  ChevronRight,
  KeyRound,
  LogOut,
  Receipt,
  Shield,
  Sliders,
  User as UserIcon,
} from 'lucide-react';
import type {
  ContrastMode,
  CurrencySymbol,
  LayoutDensity,
  PersonalExpensesData,
  User,
} from '../types';
import { Avatar } from '../components/ui/Avatar';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import {
  changePasswordApi,
  getPersonalExpensesApi,
  updatePreferencesApi,
  updateProfileApi,
} from '../api/users.api';
import { useAuth } from '../context/AuthContext';
import { formatPaise, formatRelativeDate, formatSignedPaise } from '../utils/format';

interface ProfilePageProps {
  activeTab: 'profile' | 'settings';
  currentUser: User;
  refreshNonce: number;
  onLogout: () => Promise<void> | void;
}

export function ProfilePage({
  activeTab,
  currentUser,
  refreshNonce,
  onLogout,
}: ProfilePageProps) {
  const navigate = useNavigate();
  const { setUserData } = useAuth();

  // Profile Form State
  const [fullName, setFullName] = useState(currentUser.fullName);
  const [email, setEmail] = useState(currentUser.email);
  const [phone, setPhone] = useState(currentUser.phone ?? '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);

  // Personal Expense History
  const [personalData, setPersonalData] = useState<PersonalExpensesData>({
    totalPaidPaise: 0,
    totalSharePaise: 0,
    expenses: [],
  });
  const [loadingExpenses, setLoadingExpenses] = useState(true);

  // Password Change State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);

  // Preferences State Feedback
  const [prefsSaving, setPrefsSaving] = useState(false);
  const [prefsFeedback, setPrefsFeedback] = useState<string | null>(null);

  // Logout Confirm
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);

  const currency = currentUser.currencySymbol || '₹';
  const highContrast = currentUser.contrastMode === 'high';
  const cardBorder = highContrast ? 'border-[#FCF1D0]/22' : 'border-[#FCF1D0]/10';

  useEffect(() => {
    setFullName(currentUser.fullName);
    setEmail(currentUser.email);
    setPhone(currentUser.phone ?? '');
  }, [currentUser.fullName, currentUser.email, currentUser.phone]);

  const fetchPersonalExpenses = useCallback(async () => {
    setLoadingExpenses(true);
    try {
      const res = await getPersonalExpensesApi();
      if (res.success && res.data) {
        setPersonalData(res.data);
      }
    } finally {
      setLoadingExpenses(false);
    }
  }, []);

  useEffect(() => {
    fetchPersonalExpenses();
  }, [fetchPersonalExpenses, refreshNonce]);

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setProfileError(null);
    setProfileSuccess(null);

    if (fullName.trim().length < 2) {
      setProfileError('Full name must be at least 2 characters.');
      return;
    }
    if (!email.trim().includes('@')) {
      setProfileError('Enter a valid email address.');
      return;
    }

    setSavingProfile(true);
    try {
      const res = await updateProfileApi({
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim() || null,
      });
      if (res.success && res.data?.user) {
        setUserData(res.data.user);
        setProfileSuccess('Profile updated and saved to PostgreSQL.');
      } else {
        setProfileError(res.error?.message || 'Unable to update profile.');
      }
    } finally {
      setSavingProfile(false);
    }
  }

  async function handlePrefUpdate(updates: {
    currencySymbol?: CurrencySymbol;
    contrastMode?: ContrastMode;
    density?: LayoutDensity;
    notifExpenseAdded?: boolean;
    notifSettlementReceived?: boolean;
    notifGroupInvitations?: boolean;
    notifWeeklySummary?: boolean;
  }) {
    setPrefsSaving(true);
    setPrefsFeedback(null);
    try {
      const res = await updatePreferencesApi(updates);
      if (res.success && res.data?.user) {
        setUserData(res.data.user);
        setPrefsFeedback('Preferences saved');
      }
    } finally {
      setPrefsSaving(false);
    }
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      const res = await changePasswordApi({ currentPassword, newPassword });
      if (res.success) {
        setPasswordSuccess('Password updated securely with bcrypt.');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        setPasswordError(res.error?.message || 'Unable to update password.');
      }
    } finally {
      setSavingPassword(false);
    }
  }

  const netStandingPaise = personalData.totalPaidPaise - personalData.totalSharePaise;

  return (
    <div className="space-y-7 max-w-4xl">
      {/* Header + Tabs */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[#34D399]">
            Account & preferences
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#FCF1D0] sm:text-3xl">
            {activeTab === 'profile' ? 'Profile' : 'Settings'}
          </h1>
        </div>

        <div
          role="tablist"
          aria-label="Profile and settings sections"
          className={`inline-flex items-center gap-1 rounded-xl border ${cardBorder} bg-[#0D1C42] p-1`}
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'profile'}
            onClick={() => navigate('/profile')}
            className={`inline-flex min-h-[38px] items-center gap-2 rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'profile'
                ? 'bg-[#22396F] text-[#FCF1D0]'
                : 'text-[#FCF1D0]/65 hover:text-[#FCF1D0]'
            }`}
          >
            <UserIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Profile</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'settings'}
            onClick={() => navigate('/settings')}
            className={`inline-flex min-h-[38px] items-center gap-2 rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'settings'
                ? 'bg-[#22396F] text-[#FCF1D0]'
                : 'text-[#FCF1D0]/65 hover:text-[#FCF1D0]'
            }`}
          >
            <Sliders className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Settings</span>
          </button>
        </div>
      </header>

      {/* PROFILE TAB */}
      {activeTab === 'profile' ? (
        <div className="space-y-6">
          {/* Identity Summary Card */}
          <section className={`rounded-2xl border ${cardBorder} bg-[#0D1C42] p-6 shadow-xl`}>
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <Avatar user={currentUser} size="xl" ring />
                <div className="min-w-0">
                  <h2 className="truncate font-display text-xl font-bold text-[#FCF1D0]">
                    {currentUser.fullName}
                  </h2>
                  <p className="font-mono text-xs text-[#FCF1D0]/65">@{currentUser.username}</p>
                  <p className="mt-0.5 text-xs text-[#FCF1D0]/50">
                    {currentUser.email}
                    {currentUser.phone ? ` · ${currentUser.phone}` : ''}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setLogoutDialogOpen(true)}
                className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl border border-[#F87171]/35 bg-[#F87171]/12 px-4 py-2 text-xs font-semibold text-[#F87171] transition-colors hover:bg-[#F87171]/20 cursor-pointer self-start sm:self-auto"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[#FCF1D0]/10 pt-5 sm:grid-cols-3">
              <div>
                <p className="text-xs text-[#FCF1D0]/55">Total paid across groups</p>
                <p className="mt-1 font-mono text-xl font-semibold text-[#FCF1D0] tabular-nums">
                  {formatPaise(personalData.totalPaidPaise, currency)}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#FCF1D0]/55">Your cumulative share</p>
                <p className="mt-1 font-mono text-xl font-semibold text-[#FCF1D0] tabular-nums">
                  {formatPaise(personalData.totalSharePaise, currency)}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#FCF1D0]/55">Personal expense standing</p>
                <p
                  className={`mt-1 font-mono text-xl font-semibold tabular-nums ${
                    netStandingPaise > 0
                      ? 'text-[#34D399]'
                      : netStandingPaise < 0
                        ? 'text-[#F87171]'
                        : 'text-[#FCF1D0]'
                  }`}
                >
                  {formatSignedPaise(netStandingPaise, currency)}
                </p>
              </div>
            </div>
          </section>

          {/* Edit Profile Form */}
          <section className={`rounded-2xl border ${cardBorder} bg-[#0D1C42] p-6 shadow-xl`}>
            <h2 className="font-display text-base font-semibold text-[#FCF1D0]">Edit Profile</h2>
            <p className="mt-0.5 text-xs text-[#FCF1D0]/55">
              Update your name, email, or phone number across all shared ledgers
            </p>

            {profileError && (
              <div className="mt-4 rounded-xl border border-[#F87171]/35 bg-[#F87171]/15 p-3 text-xs text-[#F87171]">
                {profileError}
              </div>
            )}
            {profileSuccess && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#34D399]/35 bg-[#34D399]/15 p-3 text-xs text-[#34D399]">
                <Check className="h-4 w-4 shrink-0" />
                <span>{profileSuccess}</span>
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#FCF1D0]/80 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  className="w-full rounded-xl border border-[#22396F]/60 bg-[#010736]/75 px-3.5 py-2.5 text-xs text-[#FCF1D0] focus:border-[#34D399] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#FCF1D0]/80 mb-1">
                  Username (immutable handle)
                </label>
                <input
                  type="text"
                  value={`@${currentUser.username}`}
                  disabled
                  className="w-full rounded-xl border border-[#22396F]/40 bg-[#010736]/40 px-3.5 py-2.5 font-mono text-xs text-[#FCF1D0]/55 cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#FCF1D0]/80 mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full rounded-xl border border-[#22396F]/60 bg-[#010736]/75 px-3.5 py-2.5 text-xs text-[#FCF1D0] focus:border-[#34D399] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#FCF1D0]/80 mb-1">
                  Phone Number (Optional)
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full rounded-xl border border-[#22396F]/60 bg-[#010736]/75 px-3.5 py-2.5 text-xs text-[#FCF1D0] placeholder-[#FCF1D0]/30 focus:border-[#34D399] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2 flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#22396F] px-5 py-2.5 text-xs font-semibold text-[#FCF1D0] hover:bg-[#2c498e] active:scale-[0.98] transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Check className="h-4 w-4 text-[#34D399]" />
                  <span>{savingProfile ? 'Saving...' : 'Save Profile'}</span>
                </button>
              </div>
            </form>
          </section>

          {/* Personal Expense History */}
          <section className={`rounded-2xl border ${cardBorder} bg-[#0D1C42] p-6 shadow-xl`}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-display text-base font-semibold text-[#FCF1D0]">
                  Personal Expense History
                </h2>
                <p className="mt-0.5 text-xs text-[#FCF1D0]/55">
                  Bills you paid or participated in across all your groups
                </p>
              </div>
              <span className="font-mono text-xs text-[#FCF1D0]/55">
                {personalData.expenses.length} items
              </span>
            </div>

            {loadingExpenses ? (
              <div className="py-8 text-center text-xs text-[#FCF1D0]/50">
                Loading your expense history...
              </div>
            ) : personalData.expenses.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#22396F]/50 bg-[#010736]/45 p-8 text-center">
                <Receipt className="mx-auto h-6 w-6 text-[#34D399] mb-2" />
                <p className="text-xs font-medium text-[#FCF1D0]">No personal expenses yet</p>
                <p className="text-[11px] text-[#FCF1D0]/55 mt-1">
                  Expenses you add or participate in will appear here automatically.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#FCF1D0]/10 rounded-xl border border-[#FCF1D0]/10 bg-[#010736]/40 overflow-hidden">
                {personalData.expenses.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(`/groups/${item.groupId}`)}
                    className="group flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left transition-colors hover:bg-[#22396F]/30 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#FCF1D0]">{item.title}</p>
                      <p className="mt-0.5 text-xs text-[#FCF1D0]/55">
                        {item.groupName} · {formatRelativeDate(item.createdAt)} · Total{' '}
                        <span className="font-mono">{formatPaise(item.amountPaise, currency)}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <div className="text-right">
                        <p className="text-[10px] text-[#FCF1D0]/50">
                          {item.personalDeltaPaise > 0
                            ? 'you lent'
                            : item.personalDeltaPaise < 0
                              ? 'you borrowed'
                              : 'share'}
                        </p>
                        <p
                          className={`font-mono text-xs font-semibold tabular-nums ${
                            item.personalDeltaPaise > 0
                              ? 'text-[#34D399]'
                              : item.personalDeltaPaise < 0
                                ? 'text-[#F87171]'
                                : 'text-[#FCF1D0]/65'
                          }`}
                        >
                          {formatSignedPaise(item.personalDeltaPaise, currency)}
                        </p>
                      </div>
                      <ChevronRight className="h-4 w-4 text-[#FCF1D0]/35 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : (
        /* SETTINGS TAB */
        <div className="space-y-6">
          {prefsFeedback && (
            <div className="flex items-center gap-2 rounded-xl border border-[#34D399]/35 bg-[#34D399]/15 px-4 py-2.5 text-xs text-[#34D399]">
              <Check className="h-4 w-4" />
              <span>{prefsFeedback}</span>
            </div>
          )}

          {/* Notification Preferences */}
          <section className={`rounded-2xl border ${cardBorder} bg-[#0D1C42] p-6 shadow-xl`}>
            <div className="flex items-center gap-2.5">
              <Bell className="h-4 w-4 text-[#34D399]" />
              <h2 className="font-display text-base font-semibold text-[#FCF1D0]">
                Notification Preferences
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-[#FCF1D0]/55">
              Persisted to your PostgreSQL account settings
            </p>

            <div className="mt-4 divide-y divide-[#FCF1D0]/10">
              {[
                {
                  key: 'notifExpenseAdded' as const,
                  label: 'New expense added',
                  desc: 'Notify when a group member logs a new shared bill.',
                  checked: currentUser.notifExpenseAdded ?? true,
                },
                {
                  key: 'notifSettlementReceived' as const,
                  label: 'Settlement recorded',
                  desc: 'Notify when someone records a payment with you.',
                  checked: currentUser.notifSettlementReceived ?? true,
                },
                {
                  key: 'notifGroupInvitations' as const,
                  label: 'Group invitations',
                  desc: 'Notify when a registered user adds you to a group.',
                  checked: currentUser.notifGroupInvitations ?? true,
                },
                {
                  key: 'notifWeeklySummary' as const,
                  label: 'Weekly balance digest',
                  desc: 'Summary of unsettled group balances every Sunday.',
                  checked: currentUser.notifWeeklySummary ?? false,
                },
              ].map((item) => (
                <div key={item.key} className="flex items-center justify-between gap-4 py-3.5 first:pt-2 last:pb-0">
                  <div>
                    <p className="text-xs font-semibold text-[#FCF1D0]">{item.label}</p>
                    <p className="text-[11px] text-[#FCF1D0]/55">{item.desc}</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={item.checked}
                    disabled={prefsSaving}
                    onClick={() => handlePrefUpdate({ [item.key]: !item.checked })}
                    className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border transition-colors cursor-pointer ${
                      item.checked
                        ? 'border-[#34D399]/60 bg-[#34D399]'
                        : 'border-[#22396F] bg-[#010736]'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 rounded-full bg-[#FCF1D0] transition-transform ${
                        item.checked ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Display & Currency Preferences */}
          <section className={`rounded-2xl border ${cardBorder} bg-[#0D1C42] p-6 shadow-xl`}>
            <div className="flex items-center gap-2.5">
              <Sliders className="h-4 w-4 text-[#34D399]" />
              <h2 className="font-display text-base font-semibold text-[#FCF1D0]">
                Display & Currency
              </h2>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-3">
              <div>
                <span className="mb-2 block text-xs font-medium text-[#FCF1D0]/70">Contrast Mode</span>
                <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#22396F]/60 bg-[#010736] p-1">
                  {(['standard', 'high'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => handlePrefUpdate({ contrastMode: mode })}
                      className={`rounded-lg py-2 text-xs font-semibold capitalize transition-colors cursor-pointer ${
                        (currentUser.contrastMode || 'standard') === mode
                          ? 'bg-[#22396F] text-[#FCF1D0]'
                          : 'text-[#FCF1D0]/60 hover:text-[#FCF1D0]'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="mb-2 block text-xs font-medium text-[#FCF1D0]/70">Layout Density</span>
                <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#22396F]/60 bg-[#010736] p-1">
                  {(['comfortable', 'compact'] as const).map((density) => (
                    <button
                      key={density}
                      type="button"
                      onClick={() => handlePrefUpdate({ density })}
                      className={`rounded-lg py-2 text-xs font-semibold capitalize transition-colors cursor-pointer ${
                        (currentUser.density || 'comfortable') === density
                          ? 'bg-[#22396F] text-[#FCF1D0]'
                          : 'text-[#FCF1D0]/60 hover:text-[#FCF1D0]'
                      }`}
                    >
                      {density}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="mb-2 block text-xs font-medium text-[#FCF1D0]/70">
                  Display Currency
                </span>
                <div className="grid grid-cols-4 gap-1 rounded-xl border border-[#22396F]/60 bg-[#010736] p-1">
                  {(['₹', '$', '€', '£'] as const).map((sym) => (
                    <button
                      key={sym}
                      type="button"
                      onClick={() => handlePrefUpdate({ currencySymbol: sym })}
                      className={`rounded-lg py-2 font-mono text-xs font-semibold transition-colors cursor-pointer ${
                        currency === sym
                          ? 'bg-[#22396F] text-[#FCF1D0]'
                          : 'text-[#FCF1D0]/60 hover:text-[#FCF1D0]'
                      }`}
                    >
                      {sym}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Password Management */}
          <section className={`rounded-2xl border ${cardBorder} bg-[#0D1C42] p-6 shadow-xl`}>
            <div className="flex items-center gap-2.5">
              <KeyRound className="h-4 w-4 text-[#34D399]" />
              <h2 className="font-display text-base font-semibold text-[#FCF1D0]">
                Password Management
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-[#FCF1D0]/55">
              Verify your current password via bcrypt to set a new password. (Email-based password reset requires an external SMTP provider and is not simulated.)
            </p>

            {passwordError && (
              <div className="mt-4 rounded-xl border border-[#F87171]/35 bg-[#F87171]/15 p-3 text-xs text-[#F87171]">
                {passwordError}
              </div>
            )}
            {passwordSuccess && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#34D399]/35 bg-[#34D399]/15 p-3 text-xs text-[#34D399]">
                <Check className="h-4 w-4 shrink-0" />
                <span>{passwordSuccess}</span>
              </div>
            )}

            <form onSubmit={handleChangePassword} className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-[#FCF1D0]/80 mb-1">
                  Current Password
                </label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-[#22396F]/60 bg-[#010736]/75 px-3 py-2 text-xs text-[#FCF1D0] focus:border-[#34D399] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#FCF1D0]/80 mb-1">
                  New Password
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  minLength={6}
                  placeholder="Min 6 characters"
                  className="w-full rounded-xl border border-[#22396F]/60 bg-[#010736]/75 px-3 py-2 text-xs text-[#FCF1D0] focus:border-[#34D399] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#FCF1D0]/80 mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={6}
                  placeholder="Re-enter new password"
                  className="w-full rounded-xl border border-[#22396F]/60 bg-[#010736]/75 px-3 py-2 text-xs text-[#FCF1D0] focus:border-[#34D399] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-3 flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="rounded-xl bg-[#22396F] px-5 py-2.5 text-xs font-semibold text-[#FCF1D0] hover:bg-[#2c498e] active:scale-[0.98] transition-colors cursor-pointer disabled:opacity-50"
                >
                  {savingPassword ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </section>

          {/* Session & Logout */}
          <section className={`rounded-2xl border ${cardBorder} bg-[#0D1C42] p-6 shadow-xl flex flex-wrap items-center justify-between gap-4`}>
            <div className="flex items-start gap-3">
              <Shield className="h-5 w-5 text-[#F87171] mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-[#FCF1D0]">Sign out of SplitWiseX</p>
                <p className="text-xs text-[#FCF1D0]/55">
                  Clears your HttpOnly session cookie on this browser.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setLogoutDialogOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-[#F87171]/35 bg-[#F87171]/15 px-4 py-2 text-xs font-semibold text-[#F87171] hover:bg-[#F87171]/25 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </button>
          </section>
        </div>
      )}

      <ConfirmDialog
        open={logoutDialogOpen}
        title="Sign out of SplitWiseX?"
        description="You will be returned to the sign-in screen. All your groups, expenses, and preferences remain safely stored in PostgreSQL."
        confirmLabel="Sign Out"
        isDestructive
        onConfirm={async () => {
          setLogoutDialogOpen(false);
          await onLogout();
        }}
        onClose={() => setLogoutDialogOpen(false)}
      />
    </div>
  );
}
