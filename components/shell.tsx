import type { ReactNode } from 'react';
import { logout } from '@/lib/actions';
import { Nav, type NavItem } from './nav';

export function Shell({ items, who, children, extra }: { items: NavItem[]; who: string; children: ReactNode; extra?: ReactNode }) {
  return (
    <div className="md:flex">
      <aside className="border-b border-slate-200 bg-white md:sticky md:top-0 md:h-screen md:w-56 md:shrink-0 md:border-b-0 md:border-r">
        <div className="flex items-center justify-between px-4 py-3 md:block">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-sm font-bold text-white">D</span>
            <div className="leading-tight">
              <div className="text-sm font-semibold">DDS Expo</div>
              <div className="text-xs text-slate-500">{who}</div>
            </div>
          </div>
          <form action={logout} className="md:hidden">
            <button className="text-xs text-slate-500 hover:text-slate-800">Sign out</button>
          </form>
        </div>
        <div className="px-2 pb-2 md:px-3">
          <Nav items={items} />
        </div>
        <div className="hidden px-4 pt-4 md:block">
          {extra}
          <form action={logout} className="mt-3">
            <button className="text-xs text-slate-500 hover:text-slate-800">Sign out</button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-6 lg:p-8">{children}</main>
    </div>
  );
}
