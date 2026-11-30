import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AuthScreen } from './components/auth/AuthScreen';
import { AppShell, type AppNavScreen } from './components/layout/AppShell';
import { HomePage } from './pages/HomePage';
import { GroupsPage } from './pages/GroupsPage';
import { ActivityPage } from './pages/ActivityPage';
import { ProfilePage } from './pages/ProfilePage';
import { Plus, X } from 'lucide-react';

function ShellView() {
  const { user, logout } = useAuth();
  const [activeScreen, setActiveScreen] = useState<AppNavScreen>('home');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Modal placeholder states (will be wired in Phase 4 & 6)
  const [modalNotice, setModalNotice] = useState<string | null>(null);

  if (!user) return null;

  return (
    <AppShell
      activeScreen={activeScreen}
      currentUser={user}
      onNavigate={setActiveScreen}
      onOpenCreateGroup={() => setModalNotice('Create Group modal will be implemented in Phase 4: Group Management!')}
      onOpenAddExpense={() => setModalNotice('Add Expense split modal will be implemented in Phase 6: Expense Management!')}
      onRequestLogout={logout}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
    >
      {/* Notice Banner when clicking Add Expense or Create Group */}
      {modalNotice && (
        <div className="mb-6 flex items-center justify-between rounded-xl bg-[#22396F]/50 border border-[#34D399]/40 p-4 text-xs text-[#FCF1D0] shadow-lg animate-in fade-in duration-150">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#34D399] animate-ping" />
            <span>{modalNotice}</span>
          </div>
          <button
            onClick={() => setModalNotice(null)}
            className="text-[#FCF1D0]/60 hover:text-[#FCF1D0] p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Screen Routing */}
      {activeScreen === 'home' && (
        <HomePage
          currentUser={user}
          onNavigateToGroups={() => setActiveScreen('groups')}
          onOpenCreateGroup={() => setModalNotice('Create Group modal will be implemented in Phase 4: Group Management!')}
          onOpenAddExpense={() => setModalNotice('Add Expense split modal will be implemented in Phase 6: Expense Management!')}
        />
      )}

      {activeScreen === 'groups' && (
        <GroupsPage
          onOpenCreateGroup={() => setModalNotice('Create Group modal will be implemented in Phase 4: Group Management!')}
        />
      )}

      {activeScreen === 'activity' && <ActivityPage />}

      {activeScreen === 'profile' && (
        <ProfilePage currentUser={user} onLogout={logout} />
      )}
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
    <AuthProvider>
      <Main />
    </AuthProvider>
  );
}
