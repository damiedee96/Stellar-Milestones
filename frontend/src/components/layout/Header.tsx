'use client';
import { useAuthStore } from '@/store/auth.store';

export function Header() {
  const user = useAuthStore(s => s.user);
  const logout = useAuthStore(s => s.logout);

  return (
    <header className="h-14 bg-white border-b flex items-center justify-end px-6 gap-4">
      {user && (
        <>
          <span className="text-sm text-gray-600">{user.displayName}</span>
          <button onClick={logout} className="text-sm text-gray-400 hover:text-red-500 transition">
            Log out
          </button>
        </>
      )}
    </header>
  );
}
