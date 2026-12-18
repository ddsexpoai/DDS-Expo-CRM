import Link from 'next/link';
import { AddForm, ArchiveButton, ItemEditor } from '@/components/crm/editor';
import { Card, PageTitle } from '@/components/ui';
import { CATEGORIES } from '@/lib/config';
import { addCatalogItem } from '@/lib/crud';
import { getSnapshot } from '@/lib/data';
import { FIELDS } from '@/lib/fields';

export default async function CatalogPage() {
  const snap = await getSnapshot();
  const counts = Object.fromEntries(CATEGORIES.map((c) => [c.productId, snap.projects.filter((p) => p.productId === c.productId).length]));
  return (
    <div className="space-y-6">
      <PageTitle title="1. Catalog" sub="Each product's price and its standard deliverables. New projects copy this list; existing projects keep theirs." />
      {snap.core.products.map((p) => (
        <Card key={p.id} title={`${p.name} · ${p.code || 'no code'} · ${counts[p.id] || 0} projects`}>
          <ItemEditor board="products" itemId={p.id} fields={FIELDS.products} values={{ name: p.name, price: p.price, billing: p.billing, status: p.status }} cols={4} saveLabel="Save product" />
          <details className="mt-4">
            <summary className="cursor-pointer text-sm font-medium text-[#35507c]">{p.deliverables.length} standard deliverables</summary>
            <table className="tbl mt-2">
              <thead><tr><th>Deliverable</th><th>Task code</th><th>Day no.</th><th>Work type</th><th /></tr></thead>
              <tbody>
                {p.deliverables.map((d) => (
                  <tr key={d.id}>
                    <td><Link className="hover:text-brand-700" href={`/admin/item/catalogItems/${d.id}`}>{d.name}</Link></td>
                    <td className="text-[#4b648f]">{d.code}</td>
                    <td className="tabular-nums">{d.day}</td>
                    <td className="text-[#4b648f]">{d.workType}</td>
                    <td className="text-right"><ArchiveButton board="catalogItems" itemId={d.id} what={`“${d.name}” from ${p.name}`} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-3 rounded-lg bg-[#f7faff] p-3">
              <p className="mb-2 text-xs font-medium text-[#4b648f]">Add a standard deliverable</p>
              <AddForm action={addCatalogItem.bind(null, p.id)} fields={FIELDS.catalogItems} cols={4} label="Add deliverable" />
            </div>
          </details>
        </Card>
      ))}
    </div>
  );
}
