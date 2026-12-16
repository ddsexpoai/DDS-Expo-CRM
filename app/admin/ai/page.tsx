import { ModuleEditor, NewModule, NewTask, TaskRow } from '@/components/ai/ai-forms';
import { Badge, Card, Empty, PageTitle, People, Progress } from '@/components/ui';
import { AI_GROUPS } from '@/lib/config';
import { getSnapshot } from '@/lib/data';
import { activeEmployees, aiProgress, indexes } from '@/lib/metrics';
import { fmtDate, inr, todayIST } from '@/lib/util';

export default async function AiPage() {
  const snap = await getSnapshot();
  const idx = indexes(snap);
  const employees = activeEmployees(snap.core.employees).map((e) => ({ id: e.id, name: e.name })).sort((a, b) => a.name.localeCompare(b.name));
  const name = (id: string) => idx.employeeById.get(id)?.name || '';
  const today = todayIST();
  const all = snap.extra.ai;
  const totals = all.reduce((t, m) => { const p = aiProgress(m); return { amount: t.amount + (m.amount || 0), tasks: t.tasks + p.amount, paid: t.paid + p.paid }; }, { amount: 0, tasks: 0, paid: 0 });
  return (
    <div className="space-y-6">
      <PageTitle title="AI Works" sub="DDS Expo's own AI modules, saved in 8. DDS Expo AI Works" action={<NewModule employees={employees} />} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="card p-4"><div className="text-xs text-slate-500">Modules</div><div className="text-xl font-semibold">{all.length}</div><div className="text-xs text-slate-500">{all.filter((m) => m.stage === 'Live').length} live</div></div>
        <div className="card p-4"><div className="text-xs text-slate-500">Module amounts</div><div className="text-xl font-semibold">{inr(totals.amount)}</div></div>
        <div className="card p-4"><div className="text-xs text-slate-500">Task amounts</div><div className="text-xl font-semibold">{inr(totals.tasks)}</div></div>
        <div className="card p-4"><div className="text-xs text-slate-500">Paid out on tasks</div><div className="text-xl font-semibold">{inr(totals.paid)}</div></div>
      </div>
      {AI_GROUPS.map((g) => {
        const mods = all.filter((m) => m.groupId === g.group);
        return (
          <Card key={g.group} title={`${g.name} (${mods.length})`}>
            {mods.length ? (
              <div className="space-y-5">
                {mods.map((m) => {
                  const p = aiProgress(m);
                  const late = m.target && m.target < today && !['Live', 'Dropped'].includes(m.stage);
                  return (
                    <div key={m.id} className="rounded-lg border border-slate-200 p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2"><span className="font-medium">{m.name}</span><Badge>{m.stage}</Badge>{m.priority && <Badge>{m.priority}</Badge>}</div>
                          <div className="text-xs text-slate-500">{m.mid} · lead {m.leadIds.map(name).join(', ') || 'not set'} · {fmtDate(m.start)} → <span className={late ? 'font-medium text-red-600' : ''}>{fmtDate(m.target)}</span>{m.tools ? ` · ${m.tools}` : ''}</div>
                        </div>
                        <div className="text-right"><div className="text-sm font-semibold">{m.amount ? inr(m.amount) : '–'}</div><div className="text-xs text-slate-500">tasks {inr(p.amount)} · paid {inr(p.paid)}</div></div>
                      </div>
                      {m.contribution && <p className="mt-2 text-sm text-slate-700"><span className="font-medium">Our contribution: </span>{m.contribution}</p>}
                      <div className="mt-3 grid items-center gap-3 sm:grid-cols-[1fr_auto]">
                        <Progress pct={p.pct} label={`${p.done} of ${p.total} tasks done`} />
                        <People names={[...new Set([...m.leadIds, ...m.teamIds, ...m.tasks.flatMap((t) => t.assigneeIds)])].map(name).filter(Boolean)} />
                      </div>
                      <div className="mt-3"><ModuleEditor id={m.id} stage={m.stage} priority={m.priority} target={m.target} amount={m.amount} /></div>
                      <div className="mt-3 divide-y divide-slate-100 border-t border-slate-100">
                        {m.tasks.map((t) => (
                          <TaskRow key={t.id} employees={employees} t={{ id: t.id, name: t.name, taskId: t.taskId, assignee: t.assigneeIds[0] || '', due: t.due ? fmtDate(t.due) : '', amount: t.amount, status: t.status, payment: t.payment }} />
                        ))}
                      </div>
                      <NewTask moduleId={m.id} employees={employees} />
                    </div>
                  );
                })}
              </div>
            ) : (
              <Empty>No modules of this type yet.</Empty>
            )}
          </Card>
        );
      })}
    </div>
  );
}
