import Link from 'next/link';
import { ModuleEditor, NewModule, NewTask, TaskRow } from '@/components/ai/ai-forms';
import { ArchiveButton } from '@/components/crm/editor';
import { Badge, Card, Empty, PageTitle, People, Progress, Stat } from '@/components/ui';
import { AI_GROUPS } from '@/lib/config';
import { getSnapshot } from '@/lib/data';
import { activeEmployees, aiProgress, indexes } from '@/lib/metrics';
import { fmtDate, inr, todayIST } from '@/lib/util';

export default async function AiPage() {
  const snap = await getSnapshot();
  const idx = indexes(snap);
  const employees = activeEmployees(snap.core.employees)
    .map((e) => ({ id: e.id, name: e.name }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const name = (id: string) => idx.employeeById.get(id)?.name || '';
  const today = todayIST();
  const all = snap.extra.ai;
  const totals = all.reduce(
    (t, m) => {
      const p = aiProgress(m);
      return { amount: t.amount + (m.amount || 0), tasks: t.tasks + p.amount, paid: t.paid + p.paid };
    },
    { amount: 0, tasks: 0, paid: 0 },
  );

  return (
    <div className="space-y-6">
      <PageTitle
        title="AI Works"
        sub="DDS Expo's own AI modules, saved in 8. DDS Expo AI Works"
        action={<NewModule employees={employees} />}
      />

      <div className="grid grid-cols-2 gap-3.5 md:grid-cols-4">
        <div className="animate-enter stagger-1">
          <Stat label="Modules" value={all.length} sub={`${all.filter((m) => m.stage === 'Live').length} live`} tone="blue" />
        </div>
        <div className="animate-enter stagger-2">
          <Stat label="Module amounts" value={inr(totals.amount)} />
        </div>
        <div className="animate-enter stagger-3">
          <Stat label="Task amounts" value={inr(totals.tasks)} />
        </div>
        <div className="animate-enter stagger-4">
          <Stat label="Paid out on tasks" value={inr(totals.paid)} tone="green" />
        </div>
      </div>

      {AI_GROUPS.map((g) => {
        const mods = all.filter((m) => m.groupId === g.group);
        return (
          <Card key={g.group} title={`${g.name} (${mods.length})`} pad={false}>
            {mods.length ? (
              <div className="divide-y divide-[#e2ecfa]">
                {mods.map((m) => {
                  const p = aiProgress(m);
                  const late = m.target && m.target < today && !['Live', 'Dropped'].includes(m.stage);
                  return (
                    <div key={m.id} className="p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display text-base font-semibold text-[#0b1f44]">{m.name}</span>
                            <Badge>{m.stage}</Badge>
                            {m.priority && <Badge>{m.priority}</Badge>}
                          </div>
                          <div className="mt-1 text-xs text-[#54709e]">
                            <span className="font-mono">{m.mid}</span> · lead {m.leadIds.map(name).join(', ') || 'not set'} · {fmtDate(m.start)} →{' '}
                            <span className={late ? 'font-semibold text-red-600' : ''}>{fmtDate(m.target)}</span>
                            {m.tools ? ` · ${m.tools}` : ''}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-mono text-base font-semibold tabular-nums text-[#0b1f44]">
                            {m.amount ? inr(m.amount) : '–'}
                          </div>
                          <div className="font-mono text-xs tabular-nums text-[#5d77a3]">
                            tasks {inr(p.amount)} · paid {inr(p.paid)}
                          </div>
                        </div>
                      </div>
                      {m.contribution && (
                        <p className="mt-2.5 text-sm text-[#2c436b]">
                          <span className="font-semibold text-[#0f2557]">Our contribution: </span>
                          {m.contribution}
                        </p>
                      )}
                      <div className="mt-3.5 grid items-center gap-3 sm:grid-cols-[1fr_auto]">
                        <Progress pct={p.pct} label={`${p.done} of ${p.total} tasks done`} />
                        <People names={[...new Set([...m.leadIds, ...m.teamIds, ...m.tasks.flatMap((t) => t.assigneeIds)])].map(name).filter(Boolean)} />
                      </div>
                      <div className="mt-4">
                        <ModuleEditor id={m.id} stage={m.stage} priority={m.priority} target={m.target} amount={m.amount} />
                      </div>
                      <div className="mt-3 flex items-center gap-3"><Link className="text-xs link" href={`/admin/item/ai/${m.id}`}>Edit all fields</Link><ArchiveButton board="ai" itemId={m.id} what={`module “${m.name}”`} /></div>
                      <div className="mt-4 divide-y divide-[#eef4fc] border-t border-[#e6effd]">
                        {m.tasks.map((t) => (
                          <TaskRow
                            key={t.id}
                            employees={employees}
                            t={{
                              id: t.id,
                              name: t.name,
                              taskId: t.taskId,
                              assignee: t.assigneeIds[0] || '',
                              due: t.due ? fmtDate(t.due) : '',
                              amount: t.amount,
                              status: t.status,
                              payment: t.payment,
                            }}
                          />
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
