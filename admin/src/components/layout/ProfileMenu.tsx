'use client';

import { Menu } from '@base-ui/react/menu';
import { ChevronDown, KeyRound, LogOut, UserRound } from 'lucide-react';
import { useRouter } from 'next/navigation';

import { getRoleLabel } from '@civic/domain';

import { useAuthStore } from '../../store/authStore';
import Avatar from '../ui/Avatar';

interface ProfileMenuProps {
  name?: string | null;
  role?: string | null;
}

const ITEM_CLASS =
  'flex cursor-pointer items-center gap-2.5 rounded-control px-3 py-2 text-sm font-medium text-ink outline-none data-[highlighted]:bg-primary-soft data-[highlighted]:text-primary';

/** The signed-in admin in the top bar, with their profile, password and sign-out. */
export default function ProfileMenu({ name, role }: ProfileMenuProps) {
  const router = useRouter();
  const logout = useAuthStore((state: { logout: () => Promise<void> }) => state.logout);

  const signOut = async () => {
    await logout();
    router.push('/login');
  };

  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={`Account menu for ${name || 'Admin'}`}
        className="flex h-10 shrink-0 items-center gap-2 rounded-full border border-border bg-surface py-1 pl-1 pr-2.5 transition-colors hover:border-border-strong/60 data-[popup-open]:border-primary"
      >
        <Avatar name={name || 'Admin'} tone="saffron" size="xs" className="!rounded-full" />
        <span className="hidden max-w-32 truncate text-sm font-semibold text-ink lg:block">{name || 'Admin'}</span>
        <ChevronDown size={14} strokeWidth={2} aria-hidden="true" className="text-ink-subtle" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner side="bottom" align="end" sideOffset={8} className="z-50">
          <Menu.Popup className="min-w-56 rounded-card border border-border bg-surface-raised p-1.5 shadow-elevation-3 outline-none transition-[opacity,transform] duration-[var(--duration-short-3)] data-[ending-style]:opacity-0 data-[starting-style]:-translate-y-1 data-[starting-style]:opacity-0">
            <div className="px-3 pb-2 pt-1.5">
              <p className="truncate text-sm font-bold text-ink">{name || 'Admin'}</p>
              <p className="truncate text-caption text-ink-subtle">{getRoleLabel(role ?? undefined)}</p>
            </div>
            <Menu.Separator className="mx-1 my-1 h-px bg-divider" />
            <Menu.Item className={ITEM_CLASS} onClick={() => router.push('/dashboard/profile')}>
              <UserRound size={16} strokeWidth={1.75} aria-hidden="true" />
              My profile
            </Menu.Item>
            <Menu.Item className={ITEM_CLASS} onClick={() => router.push('/change-password')}>
              <KeyRound size={16} strokeWidth={1.75} aria-hidden="true" />
              Change password
            </Menu.Item>
            <Menu.Separator className="mx-1 my-1 h-px bg-divider" />
            <Menu.Item
              className={`${ITEM_CLASS} text-danger data-[highlighted]:bg-danger-soft data-[highlighted]:text-danger`}
              onClick={signOut}
            >
              <LogOut size={16} strokeWidth={1.75} aria-hidden="true" />
              Sign out
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
