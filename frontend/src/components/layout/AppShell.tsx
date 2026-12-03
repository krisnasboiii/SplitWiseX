import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Activity,
  FolderPlus,
  Home,
  LogOut,
  Plus,
  Receipt,
  Search,
  Settings,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import type { User } from '../../types';
import { BrandLogo } from '../ui/BrandLogo';
import { Avatar } from '../ui/Avatar';

export type AppNavScreen = 'home' | 'groups' | 'group_details' | 'activity' | 'profile' | 'settings';

interface AppShellProps {
  activeScreen: AppNavScreen;
  currentUser: User;
  onNavigate: (screen: 'home' | 'groups' | 'activity' | 'profile' | 'settings') => void;
  onOpenAddExpense?: () => void;
  onOpenCreateGroup?: () => void;
  onRequestLogout: () => void;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  children: ReactNode;
}

export function AppShell({
  activeScreen,
  currentUser,
  onNavigate,
  onOpenAddExpense,
  onOpenCreateGroup,
  onRequestLogout,
  searchQuery = '',
  onSearchChange,
  children,
}: AppShellProps) {
  const [fabOpen, setFabOpen] = useState(false);
  const fabContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!fabOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (fabContainerRef.current && !fabContainerRef.current.contains(e.target as Node)) {
        setFabOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFabOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [fabOpen]);

  const desktopNavItems: {
    id: 'home' | 'groups' | 'activity' | 'profile' | 'settings';
    label: string;
    icon: typeof Home;
  }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'groups', label: 'My Groups', icon: Users },
    { id: 'activity', label: 'Activity', icon: Activity },
    { id: 'profile', label: 'Profile', icon: UserIcon },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const mobileNavItems: {
    id: 'home' | 'groups' | 'activity' | 'profile';
    label: string;
    icon: typeof Home;
  }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'groups', label: 'Groups', icon: Users },
    { id: 'activity', label: 'Activity', icon: Activity },
    { id: 'profile', label: 'Profile', icon: UserIcon },
  ];

  const isNavActive = (id: string) => {
    if (id === 'groups' && activeScreen === 'group_details') return true;
    return activeScreen === id;
  };

  const highContrast = currentUser.contrastMode === 'high';
  const compact = currentUser.density === 'compact';

  return (
    <div
      data-contrast={currentUser.contrastMode || 'standard'}
      data-density={currentUser.density || 'comfortable'}
      className="min-h-dvh bg-[#010736] text-[#FCF1D0] lg:flex selection:bg-[#22396F] selection:text-[#FCF1D0]"
    >
      {/* Desktop Fixed Left Sidebar */}
      <aside
        aria-label="Primary navigation"
        className={`hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col lg:border-r lg:bg-[#0D1C42] ${
          highContrast ? 'lg:border-[#FCF1D0]/22' : 'lg:border-[#FCF1D0]/10'
        }`}
      >
        <div className="flex h-20 items-center px-6">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="rounded-lg text-left cursor-pointer"
            aria-label="Go to SplitWiseX Home"
          >
            <BrandLogo size="md" />
          </button>
        </div>

        <nav className="flex-1 space-y-1.5 px-3 py-2" aria-label="Sidebar menu">
          {desktopNavItems.map((item) => {
            const Icon = item.icon;
            const active = isNavActive(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors active:scale-[0.98] whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#22396F] text-[#FCF1D0] shadow-md shadow-[#22396F]/30 font-semibold'
                    : 'text-[#FCF1D0]/65 hover:bg-[#22396F]/35 hover:text-[#FCF1D0]'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#34D399]' : ''}`} aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Desktop Current User Profile Widget */}
        <div className="border-t border-[#FCF1D0]/10 p-4">
          <div className="flex items-center justify-between gap-2.5 rounded-xl bg-[#010736]/65 border border-[#22396F]/40 px-3 py-2.5">
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              aria-label={`Open profile for ${currentUser.fullName}`}
              className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer group"
            >
              <Avatar user={currentUser} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-[#FCF1D0] group-hover:text-[#34D399] transition-colors">
                  {currentUser.fullName}
                </p>
                <p className="truncate font-mono text-[10px] text-[#FCF1D0]/50">@{currentUser.username}</p>
              </div>
            </button>
            <button
              type="button"
              onClick={onRequestLogout}
              aria-label="Sign out"
              title="Sign out"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#FCF1D0]/50 transition-colors hover:bg-[#22396F]/60 hover:text-[#F87171] cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 flex h-[52px] items-center justify-between border-b border-[#FCF1D0]/10 bg-[#0D1C42] px-4 lg:hidden">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          aria-label="Go to Home"
          className="flex items-center cursor-pointer"
        >
          <BrandLogo size="sm" />
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate(activeScreen === 'settings' ? 'profile' : 'settings')}
            aria-label="Open settings"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[#FCF1D0]/75 hover:bg-[#22396F]/40 cursor-pointer"
          >
            <Settings className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            aria-label="Open profile"
            className="flex items-center gap-1.5 cursor-pointer"
          >
            <Avatar user={currentUser} size="xs" />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 lg:pl-64">
        <div
          className={`hidden lg:flex h-16 items-center justify-between border-b bg-[#0D1C42]/50 px-8 backdrop-blur-md sticky top-0 z-20 ${
            highContrast ? 'border-[#FCF1D0]/22' : 'border-[#FCF1D0]/10'
          }`}
        >
          <div className="relative w-80">
            <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-[#FCF1D0]/40" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange?.(e.target.value)}
              placeholder="Search groups, expenses, activity..."
              className="w-full pl-9 pr-4 py-1.5 rounded-xl bg-[#010736]/70 border border-[#22396F]/60 text-xs text-[#FCF1D0] placeholder-[#FCF1D0]/30 focus:border-[#34D399] focus:outline-none focus:ring-1 focus:ring-[#34D399]"
            />
          </div>

          <div className="flex items-center gap-3">
            {onOpenCreateGroup && (
              <button
                type="button"
                onClick={onOpenCreateGroup}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#010736]/60 hover:bg-[#22396F]/40 border border-[#22396F]/50 text-xs font-semibold text-[#FCF1D0] transition-colors active:scale-[0.98] cursor-pointer"
              >
                <FolderPlus className="w-3.5 h-3.5 text-[#34D399]" />
                <span>New Group</span>
              </button>
            )}
            {onOpenAddExpense && (
              <button
                type="button"
                onClick={onOpenAddExpense}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#22396F] hover:bg-[#2c498e] border border-[#22396F] text-xs font-semibold text-[#FCF1D0] shadow-sm transition-colors active:scale-[0.98] cursor-pointer"
              >
                <Receipt className="w-3.5 h-3.5 text-[#34D399]" />
                <span>Add Expense</span>
              </button>
            )}
          </div>
        </div>

        <div
          className={`mx-auto max-w-5xl px-4 pb-28 sm:px-6 lg:px-8 ${
            compact ? 'pt-4 lg:py-5' : 'pt-6 lg:py-8'
          }`}
        >
          {children}
        </div>
      </main>

      {/* Mobile Fixed Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed right-0 bottom-0 left-0 z-30 grid h-[60px] grid-cols-4 border-t border-[#FCF1D0]/10 bg-[#0D1C42] lg:hidden"
      >
        {mobileNavItems.map((item) => {
          const Icon = item.icon;
          const active =
            isNavActive(item.id) || (item.id === 'profile' && activeScreen === 'settings');
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                active ? 'text-[#FCF1D0]' : 'text-[#FCF1D0]/50 hover:text-[#FCF1D0]/80'
              }`}
            >
              <Icon className={`h-5 w-5 ${active ? 'text-[#34D399]' : ''}`} aria-hidden="true" />
              <span className="text-[10px] font-medium leading-none">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Floating Action Button (FAB +) */}
      <div
        ref={fabContainerRef}
        className="fixed right-4 bottom-20 z-30 flex flex-col items-end gap-2.5 lg:right-8 lg:bottom-8"
      >
        {fabOpen && (
          <div
            role="menu"
            aria-label="Quick actions"
            className="mb-1 flex flex-col gap-2 rounded-2xl border border-[#22396F]/60 bg-[#0D1C42] p-2 shadow-2xl shadow-[#010736]"
          >
            {onOpenAddExpense && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setFabOpen(false);
                  onOpenAddExpense();
                }}
                className="flex min-h-[42px] items-center gap-3 rounded-xl px-4 py-2 text-xs font-semibold text-[#FCF1D0] transition-colors hover:bg-[#22396F] whitespace-nowrap cursor-pointer"
              >
                <Receipt className="h-4 w-4 text-[#34D399]" aria-hidden="true" />
                <span>Add Expense</span>
              </button>
            )}
            {onOpenCreateGroup && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setFabOpen(false);
                  onOpenCreateGroup();
                }}
                className="flex min-h-[42px] items-center gap-3 rounded-xl px-4 py-2 text-xs font-semibold text-[#FCF1D0] transition-colors hover:bg-[#22396F] whitespace-nowrap cursor-pointer"
              >
                <FolderPlus className="h-4 w-4 text-[#FCF1D0]/80" aria-hidden="true" />
                <span>Create Group</span>
              </button>
            )}
          </div>
        )}

        <button
          type="button"
          aria-expanded={fabOpen}
          aria-haspopup="menu"
          onClick={() => setFabOpen((prev) => !prev)}
          className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#22396F] to-[#0D1C42] text-[#FCF1D0] shadow-xl shadow-[#010736] transition-transform duration-200 border border-[#34D399]/40 hover:scale-105 active:scale-95 cursor-pointer ${
            fabOpen ? 'rotate-45' : ''
          }`}
          aria-label={fabOpen ? 'Close quick actions' : 'Open quick actions'}
        >
          {fabOpen ? <X className="h-5 w-5" /> : <Plus className="h-5 w-5 text-[#34D399]" />}
        </button>
      </div>
    </div>
  );
}
