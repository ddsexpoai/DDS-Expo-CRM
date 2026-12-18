import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArchiveButton, FilesViewer, ItemEditor, MoveGroup } from '@/components/crm/editor';
import { Card, PageTitle } from '@/components/ui';
import { ACCOUNT_URL } from '@/lib/config';
import { getSnapshot } from '@/lib/data';
import { BOARD_ID, FIELDS, type BoardKey } from '@/lib/fields';
import { BOARD_LABEL, getRecord, relOptions } from '@/lib/records';

export default async function ItemPage({ params }: { params: Promise<{ board: string; id: string }> }) {
  const { board, id } = await params;
  if (!(board in FIELDS)) notFound();
  const b = board as BoardKey;
  const snap = await getSnapshot();
  const rec = getRecord(b, id, snap);
  if (!rec) notFound();
  return (
    <div className="max-w-5xl space-y-6">
      <PageTitle
        title={rec.title}
        sub={<>{BOARD_LABEL[b]}{rec.parentLabel ? ` · ${rec.parentLabel}` : ''} · <Link className="link" href={rec.back}>Back</Link></>}
        action={<a className="btn-ghost" href={`${ACCOUNT_URL}/boards/${BOARD_ID[b]}/pulses/${id}`} target="_blank" rel="noreferrer">Open in Monday</a>}
      />
      {rec.files && (
        <Card title="Files">
          <FilesViewer ids={[id]} autoload big />
        </Card>
      )}
      <Card title="All fields">
        <ItemEditor board={b} itemId={id} fields={FIELDS[b]} values={rec.values} options={relOptions(snap)} />
      </Card>
      <Card title="Group and archive">
        <div className="flex flex-wrap items-end justify-between gap-4">
          {rec.groups ? <MoveGroup board={b} itemId={id} groups={rec.groups} current={rec.group || ''} /> : <span className="text-sm text-[#5d77a3]">This item has no groups to move between.</span>}
          <ArchiveButton board={b} itemId={id} what={`“${rec.title}”`} after={rec.back} />
        </div>
      </Card>
    </div>
  );
}
