import type { UserAccount } from '../types/campus';

const SIZE_CLASSES = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-12 h-12 text-base',
};

function getInitials(name: string): string {
  const cleaned = name.replace(/^(Prof\.|Dr\.)\s+/i, '').trim();
  const parts = cleaned.split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

export function UserAvatar({
  user,
  size = 'md',
}: {
  user: Pick<UserAccount, 'fullName' | 'role' | 'avatarUrl'>;
  size?: 'sm' | 'md' | 'lg';
}) {
  const sizeClass = SIZE_CLASSES[size];

  if (user.avatarUrl) {
    return (
      <img
        src={user.avatarUrl}
        alt={user.fullName}
        referrerPolicy="no-referrer"
        className={`${sizeClass} rounded-lg object-cover border ${
          user.role === 'teacher' ? 'border-amber-500/45' : 'border-rose-500/45'
        } shrink-0`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`${sizeClass} rounded-lg border flex items-center justify-center font-semibold tracking-wide shrink-0 ${
        user.role === 'teacher'
          ? 'bg-gradient-to-br from-amber-500/20 to-rose-500/15 border-amber-500/40 text-amber-300'
          : 'bg-gradient-to-br from-rose-500/20 to-fuchsia-500/15 border-rose-500/40 text-rose-200'
      }`}
    >
      {getInitials(user.fullName)}
    </div>
  );
}
