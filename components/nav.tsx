'use client';

import {
  ArrowLeft,
  Bell,
  Building2,
  CheckCircle2,
  ClipboardList,
  ClipboardPlus,
  Cpu,
  FolderKanban,
  LayoutDashboard,
  ListChecks,
  Megaphone,
  NotebookPen,
  Package,
  Settings,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export type NavItem = { href: string; label: string; count?: number; heading?: string };

function iconFor(href: string, label: string) {
  if (label.startsWith('←')) return ArrowLeft;
  if (href === '/admin') return LayoutDashboard;
  if (href.startsWith('/admin/reminders')) return Bell;
  if (href.startsWith('/admin/verify')) return CheckCircle2;
  if (href.startsWith('/admin/check')) return ListChecks;
  if (href.startsWith('/admin/catalog')) return Package;
  if (href.startsWith('/admin/clients')) return Building2;
  if (href.startsWith('/admin/projects')) return FolderKanban;
  if (href.startsWith('/admin/worklog')) return NotebookPen;
  if (href.startsWith('/admin/employees') || href.startsWith('/admin/team')) return Users;
  if (href.startsWith('/admin/leads')) return Megaphone;
  if (href.startsWith('/admin/accounts')) return Wallet;
  if (href.startsWith('/admin/ai')) return Cpu;
  if (href.startsWith('/admin/settings')) return Settings;
  if (href === '/me/submit') return ClipboardPlus;
  if (href === '/me' && label.startsWith('Add work')) return UserPlus;
  if (href === '/me') return ClipboardList;
  return LayoutDashboard;
}

export function Nav({ items }: { items: NavItem[] }) {
  const path = usePathname();
  return (
    <nav aria-label="Primary" className="flex gap-1 overflow-x-auto pb-0.5 md:flex-col md:gap-1 md:overflow-visible md:pb-0">
      {items.map((it) => {
        const active = it.href === '/admin' || it.href === '/me' ? path === it.href : path.startsWith(it.href);
        const Icon = iconFor(it.href, it.label);
        const cleanLabel = it.label.replace(/^←\s*/, '');
        return (
          <div key={it.href} className="shrink-0 md:shrink">
            {it.heading && (
              <div className="hidden px-3 pb-1 pt-3 text-[10.5px] font-semibold uppercase tracking-wider text-[#8aa0c4] first:pt-0 md:block">{it.heading}</div>
            )}
            <Link
              href={it.href}
              className={`group flex items-center justify-between gap-2.5 rounded-lg px-3 py-2 text-[13.5px] font-medium whitespace-nowrap transition-all duration-150 ease-out ${
                active
                  ? 'bg-brand-600 text-white shadow-[0_2px_10px_rgba(29,78,216,0.26)]'
                  : 'text-[#35507c] hover:bg-brand-50/90 hover:text-brand-700 md:hover:translate-x-0.5'
              }`}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <Icon className={`h-4 w-4 shrink-0 transition-transform duration-150 ${active ? 'text-white' : 'text-[#6c86b0] group-hover:text-brand-600'}`} />
                <span className="truncate">{cleanLabel}</span>
              </span>
              {!!it.count && (
                <span className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${active ? 'bg-white/20 text-white' : 'bg-brand-100 text-brand-700'}`}>
                  {it.count}
                </span>
              )}
            </Link>
          </div>
        );
      })}
    </nav>
  );
}
