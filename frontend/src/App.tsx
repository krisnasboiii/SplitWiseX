import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AuthScreen } from './components/auth/AuthScreen';
import { AppShell, type AppNavScreen } from './components/layout/AppShell';
import { HomePage } from './pages/HomePage';
import { GroupsPage } from './pages/GroupsPage';
import { GroupDetailsPage } from './pages/GroupDetailsPage';
import { ActivityPage } from './pages/ActivityPage';
import { ProfilePage } from './pages/ProfilePage';
import { CreateGroupModal } from './components/modals/CreateGroupModal';
import { AddExpenseModal } from './components/modals/AddExpenseModal';
import { getGroupsApi } from './api/groups.api';
import type { DashboardSummary, Expense, Group } from './types';
import { X } from 'lucide-react';

function ShellView() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchQuery, setSearchQuery] = useState('');

  const [groups, setGroups] = useState<Group[]>([]);
  const [summary, setSummary] = useState<DashboardSummary>({
    overallNetBalancePaise: 0,
    totalOwedToUserPaise: 0,
    totalUserOwesPaise: 0,
  });
  const [loadingGroups, setLoadingGroups] = useState<boolean>(true);
  const [createGroupOpen, setCreateGroupOpen] = useState(false);

  // Add / Edit Expense Modal State
  const [expenseModalState, setExpenseModalState] = useState<{
    open: boolean;
    initialGroupId?: string;
    initialExpense?: Expense | null;
  }>({ open: false });
  const [refreshNonce, setRefreshNonce] = useState(0);

  const [modalNotice, setModalNotice] = useState<string | null>(null);

  const fetchGroups = useCallback(async () => {
    setLoadingGroups(true);
    try {
      const res = await getGroupsApi();
      if (res.success && res.data?.groups) {
        setGroups(res.data.groups);
        if (res.data.dashboardSummary) {
          setSummary(res.data.dashboardSummary);
        }
      }
    } finally {
      setLoadingGroups(false);
    }
  }, []);

  useEffect(() => {
    fetchGroups();
  }, [fetchGroups]);

  if (!user) return null;

  const pathname = location.pathname;
  let activeScreen: AppNavScreen = 'home';
  if (pathname === '/groups') activeScreen = 'groups';
  else if (pathname.startsWith('/groups/')) activeScreen = 'group_details';
  else if (pathname === '/activity') activeScreen = 'activity';
  else if (pathname === '/profile') activeScreen = 'profile';
  else if (pathname === '/settings') activeScreen = 'settings';

  const currentRouteGroupId = pathname.startsWith('/groups/')
    ? pathname.replace('/groups/', '').split('/')[0]
    : undefined;

  const handleNavigate = (screen: 'home' | 'groups' | 'activity' | 'profile' | 'settings') => {
    setModalNotice(null);
    if (screen === 'home') navigate('/');
    else navigate(`/${screen}`);
  };

  const openAddExpenseModal = (groupId?: string, expenseToEdit?: Expense | null) => {
    setModalNotice(null);
    setExpenseModalState({
      open: true,
      initialGroupId: groupId ?? currentRouteGroupId ?? groups[0]?.id,
      initialExpense: expenseToEdit ?? null,
    });
  };

  return (
    <AppShell
      activeScreen={activeScreen}
      currentUser={user}
      onNavigate={handleNavigate}
      onOpenCreateGroup={() => setCreateGroupOpen(true)}
      onOpenAddExpense={() => openAddExpenseModal()}
      onRequestLogout={logout}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
    >
      {modalNotice && (
        <div className="mb-6 flex items-center justify-between rounded-xl bg-[#22396F]/50 border border-[#34D399]/40 p-4 text-xs text-[#FCF1D0] shadow-lg">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#34D399]" />
            <span>{modalNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setModalNotice(null)}
            aria-label="Dismiss notice"
            className="text-[#FCF1D0]/60 hover:text-[#FCF1D0] p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <Routes>
        <Route
          path="/"
          element={
            <HomePage
              currentUser={user}
              groups={groups}
              summary={summary}
              loadingGroups={loadingGroups}
              searchQuery={searchQuery}
              onNavigateToGroups={() => navigate('/groups')}
              onSelectGroup={(groupId) => navigate(`/groups/${groupId}`)}
              onOpenCreateGroup={() => setCreateGroupOpen(true)}
              onOpenAddExpense={() => openAddExpenseModal()}
            />
          }
        />
        <Route
          path="/groups"
          element={
            <GroupsPage
              currentUser={user}
              groups={groups}
              loadingGroups={loadingGroups}
              externalSearchQuery={searchQuery}
              onRefreshGroups={fetchGroups}
              onSelectGroup={(groupId) => navigate(`/groups/${groupId}`)}
              onOpenCreateGroup={() => setCreateGroupOpen(true)}
            />
          }
        />
        <Route
          path="/groups/:groupId"
          element={
            <GroupDetailsPage
              currentUser={user}
              refreshNonce={refreshNonce}
              onRefreshGroups={fetchGroups}
              onOpenAddExpense={(groupId, expenseToEdit) =>
                openAddExpenseModal(groupId, expenseToEdit)
              }
            />
          }
        />
        <Route
          path="/activity"
          element={
            <ActivityPage
              currentUser={user}
              groups={groups}
              refreshNonce={refreshNonce}
              searchQuery={searchQuery}
            />
          }
        />
        <Route
          path="/profile"
          element={
            <ProfilePage
              activeTab="profile"
              currentUser={user}
              refreshNonce={refreshNonce}
              onLogout={logout}
            />
          }
        />
        <Route
          path="/settings"
          element={
            <ProfilePage
              activeTab="settings"
              currentUser={user}
              refreshNonce={refreshNonce}
              onLogout={logout}
            />
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <CreateGroupModal
        open={createGroupOpen}
        currentUser={user}
        onClose={() => setCreateGroupOpen(false)}
        onGroupCreated={async () => {
          await fetchGroups();
          setRefreshNonce((n) => n + 1);
        }}
      />

      <AddExpenseModal
        open={expenseModalState.open}
        groups={groups}
        initialGroupId={expenseModalState.initialGroupId}
        initialExpense={expenseModalState.initialExpense}
        currentUser={user}
        onClose={() => setExpenseModalState({ open: false })}
        onSaved={async () => {
          await fetchGroups();
          setRefreshNonce((n) => n + 1);
        }}
      />
    </AppShell>
  );
}

function Main() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#010736] flex flex-col items-center justify-center">
        <div className="w-10 h-10 border-3 border-[#22396F] border-t-[#34D399] rounded-full animate-spin mb-4" />
        <p className="text-xs text-[#FCF1D0]/60 font-mono tracking-wider uppercase">Restoring Session...</p>
      </div>
    );
  }

  return user ? <ShellView /> : <AuthScreen />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Main />
      </AuthProvider>
    </BrowserRouter>
  );
}
