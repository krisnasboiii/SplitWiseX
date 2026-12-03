import { useState } from 'react';
import type { User } from '../../types';

interface AvatarProps {
  user?: User | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  ring?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-12 w-12 text-base',
  xl: 'h-16 w-16 text-xl',
};

export function Avatar({ user, size = 'md', ring = false, className = '' }: AvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const initials = user?.initials ?? '??';
  const showImage = Boolean(user?.avatarUrl) && !imgFailed;

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#22396F] font-display font-semibold text-[#FCF1D0] select-none ${SIZE_CLASSES[size]} ${
        ring ? 'ring-2 ring-[#0D1C42]' : 'border border-[#FCF1D0]/15'
      } ${className}`}
      title={user ? `${user.fullName} (@${user.username})` : undefined}
    >
      {showImage ? (
        <img
          src={user!.avatarUrl!}
          alt={user!.fullName}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span aria-hidden="true">{initials}</span>
      )}
    </div>
  );
}

interface AvatarStackProps {
  users: User[];
  max?: number;
  size?: 'xs' | 'sm' | 'md';
}

export function AvatarStack({ users, max = 4, size = 'sm' }: AvatarStackProps) {
  const visible = users.slice(0, max);
  const overflow = users.length - visible.length;

  return (
    <div className="flex items-center -space-x-2">
      {visible.map((user) => (
        <Avatar key={user.id} user={user} size={size} ring />
      ))}
      {overflow > 0 && (
        <div
          className={`relative inline-flex shrink-0 items-center justify-center rounded-full bg-[#22396F] font-mono font-medium text-[#FCF1D0] ring-2 ring-[#0D1C42] ${SIZE_CLASSES[size]}`}
          aria-label={`${overflow} more ${overflow === 1 ? 'member' : 'members'}`}
        >
          +{overflow}
        </div>
      )}
    </div>
  );
}
