import { LogOut } from 'lucide-react';
import type { ReactNode } from 'react';
import { logout } from '@/lib/actions';
import { Nav, type NavItem } from './nav';

export function Shell({ items, who, children, extra }: { items: NavItem[]; who: string; children: ReactNode; extra?: ReactNode }) {
  return (
    <div className="min-h-screen bg-[#f5f8ff] md:flex">
      <aside className="sticky top-0 z-30 border-b border-[#dce8fa] bg-white/95 backdrop-blur-md md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col md:border-b-0 md:border-r md:bg-white">
        {/* Brand lockup */}
        <div className="flex items-center justify-between px-4 py-3 md:border-b md:border-[#ebf2fc] md:px-5 md:py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-brand-600 to-brand-800 font-display text-sm font-bold text-white shadow-[0_4px_12px_rgba(29,78,216,0.28)]">
              DE
            </div>
            <div className="min-w-0 leading-tight">
              <div className="font-display text-sm font-bold tracking-tight text-[#0b1f44] whitespace-nowrap">DDS Expo</div>
              <div className="truncate text-xs text-[#54709e]">{who}</div>
            </div>
          </div>
          <form action={logout} className="md:hidden">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#dce8fa] px-2.5 py-1.5 text-xs font-medium text-[#35507c] transition-colors hover:bg-brand-50 hover:text-brand-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </form>
        </div>

        {/* Navigation */}
        <div className="px-3 pb-2.5 md:flex-1 md:overflow-y-auto md:px-3.5 md:py-4">
          <Nav items={items} />
        </div>

        {/* Sidebar footer utilities */}
        <div className="hidden border-t border-[#ebf2fc] bg-[#fafcff] p-4 md:block">
          {extra && <div className="mb-2.5">{extra}</div>}
          <form action={logout}>
            <button
              type="submit"
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#4b648f] transition-colors duration-150 hover:bg-red-50 hover:text-red-700"
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" />
              <span>Sign out</span>
            </button>
          </form>
        </div>
      </aside>

      <main className="min-w-0 flex-1">
        <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 md:px-8 md:py-8 lg:px-10">
          {children}
        </div>
      </main>
    </div>
  );
}
