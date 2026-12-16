import type { ClientOption } from '@/components/projects/client-search';
import { indexes } from './metrics';
import type { Snapshot } from './types';

export function clientOptions(snap: Snapshot): ClientOption[] {
  const idx = indexes(snap);
  return snap.core.clients
    .map((c) => ({
      id: c.id, name: c.name, cid: c.cid, contact: c.contact, phone: c.phone, city: c.city, businessType: c.businessType,
      projects: (idx.projectsByClient.get(c.id) || []).map((p) => ({ name: p.name, category: p.category, status: p.status })),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
