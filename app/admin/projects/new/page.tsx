import { NewProject, type ProductOption } from '@/components/projects/new-project';
import { PageTitle } from '@/components/ui';
import { CATEGORIES } from '@/lib/config';
import { getSnapshot } from '@/lib/data';
import { activeEmployees } from '@/lib/metrics';
import { clientOptions } from '@/lib/options';

export default async function NewProjectPage({ searchParams }: { searchParams: Promise<{ client?: string }> }) {
  const sp = await searchParams;
  const snap = await getSnapshot();
  const products: ProductOption[] = CATEGORIES.map((c) => {
    const p = snap.core.products.find((x) => x.id === c.productId);
    return { id: c.productId, name: c.name, code: c.code, billing: p?.billing || '', deliverables: p?.deliverables || [] };
  });
  const employees = activeEmployees(snap.core.employees).map((e) => ({ id: e.id, name: e.name })).sort((a, b) => a.name.localeCompare(b.name));
  return (
    <div className="max-w-4xl">
      <PageTitle title="New project" sub="Creates the project in 3. DDS Projects with its deliverables, linked to the client" />
      <NewProject clients={clientOptions(snap)} products={products} employees={employees} preset={sp.client} />
    </div>
  );
}
