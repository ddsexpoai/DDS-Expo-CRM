import 'server-only';
import { openTasksFor, indexes, OPEN_PROJECT } from './metrics';
import type { Employee, Snapshot } from './types';

export type TaskOption = { ref: string; label: string; taskId: string; where: string; workType: string; due: string; status: string };
export type ProjectOption = { id: string; name: string; deliverables: { ref: string; label: string; workType: string }[] };

export function memberTaskOptions(e: Employee, snap: Snapshot): TaskOption[] {
  const idx = indexes(snap);
  return openTasksFor(e, snap, idx).map((t) => ({
    ref: `${t.kind === 'ai' ? 'a' : 'p'}:${t.id}`, label: t.name, taskId: t.taskId, where: t.where, workType: t.workType, due: t.due, status: t.status,
  }));
}

export function otherProjectOptions(snap: Snapshot): ProjectOption[] {
  return snap.projects
    .filter((p) => OPEN_PROJECT.includes(p.status) || p.status === 'On hold')
    .map((p) => ({
      id: p.id,
      name: `${p.name} (${p.pid})`,
      deliverables: p.deliverables
        .filter((d) => !['Approved', 'Cancelled'].includes(d.status) && d.workType !== 'Payment')
        .map((d) => ({ ref: `p:${d.id}`, label: `${d.name} · ${d.taskId}`, workType: d.workType })),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
