import { ClientsBrowser } from '@/components/clients/clients-browser';
import { PageTitle } from '@/components/ui';
import { getSnapshot } from '@/lib/data';
import { clientOptions } from '@/lib/options';

export default async function ClientsPage() {
  const snap = await getSnapshot();
  return (
    <div className="max-w-4xl">
      <PageTitle title="Clients" sub={`${snap.core.clients.length} clients in 2. DDS Clients`} />
      <ClientsBrowser clients={clientOptions(snap)} />
    </div>
  );
}
