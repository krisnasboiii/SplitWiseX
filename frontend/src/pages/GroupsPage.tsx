import React from 'react';
import { FolderPlus, Search, Users } from 'lucide-react';

interface GroupsPageProps {
  onOpenCreateGroup: () => void;
}

export function GroupsPage({ onOpenCreateGroup }: GroupsPageProps) {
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
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#22396F] hover:bg-[#2c498e] text-xs font-semibold text-[#FCF1D0] shadow-md transition-colors self-start cursor-pointer"
        >
          <FolderPlus className="w-4 h-4 text-[#34D399]" />
          <span>New Group</span>
        </button>
      </div>

      {/* Empty State */}
      <div className="rounded-2xl bg-[#0D1C42] border border-[#22396F]/50 p-12 text-center shadow-xl">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-[#010736] border border-[#22396F]/60 flex items-center justify-center text-[#34D399] mb-4">
          <Users className="w-7 h-7" />
        </div>
        <h2 className="font-display text-lg font-bold text-[#FCF1D0]">You are not in any groups yet</h2>
        <p className="text-xs text-[#FCF1D0]/60 max-w-md mx-auto mt-2 mb-6 leading-relaxed">
          In Phase 4, we will implement full group creation, registered member search, and real-time database queries to populate this view.
        </p>
        <button
          onClick={onOpenCreateGroup}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#22396F] hover:bg-[#2c498e] text-xs font-semibold text-[#FCF1D0] transition-colors cursor-pointer"
        >
          <FolderPlus className="w-4 h-4 text-[#34D399]" />
          <span>Create a Group</span>
        </button>
      </div>
    </div>
  );
}
