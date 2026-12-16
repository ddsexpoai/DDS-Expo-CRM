import 'server-only';

const API = 'https://api.monday.com/v2';

export class MondayError extends Error {
  code: string;
  constructor(message: string, code = '') {
    super(message);
    this.code = code;
  }
}

export const isMock = () => process.env.MOCK_DATA === '1' || !process.env.MONDAY_API_TOKEN;

function token(): string {
  const t = process.env.MONDAY_API_TOKEN;
  if (!t) throw new MondayError('MONDAY_API_TOKEN is not set in the Vercel settings.', 'CONFIG');
  return t;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** One GraphQL request to monday. Retries briefly on rate limits; explains the daily limit plainly. */
export async function gql<T = any>(query: string, variables?: Record<string, unknown>): Promise<T> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: token() },
      body: JSON.stringify({ query, variables: variables || {} }),
      cache: 'no-store',
    });
    let body: any = {};
    try {
      body = await res.json();
    } catch {
      body = {};
    }
    const errors: any[] | null = body.errors || (body.error_message ? [{ message: body.error_message }] : null);
    if (errors && errors.length) {
      const msg = errors.map((e) => e.message).join('; ');
      const code = String(errors[0]?.extensions?.code || body.error_code || '');
      if (/DAILY_LIMIT/i.test(msg + code))
        throw new MondayError("Monday's daily API limit is used up for today. Saving works again after 5:30 am IST.", 'DAILY_LIMIT');
      if (/complexity|rate limit|maxConcurrency|RATE_LIMIT|COMPLEXITY/i.test(msg + code) && attempt < 2) {
        await sleep(4000 * (attempt + 1));
        continue;
      }
      throw new MondayError(msg, code);
    }
    if (!res.ok) {
      if (res.status === 429 && attempt < 2) {
        await sleep(4000 * (attempt + 1));
        continue;
      }
      throw new MondayError(`Monday answered ${res.status}. Try again in a minute.`, String(res.status));
    }
    return body.data as T;
  }
  throw new MondayError('Monday is busy. Try again in a minute.', 'BUSY');
}

/** Column value fields used everywhere: plain text, linked items, link and hour values. */
export const CVF =
  'id text ... on BoardRelationValue { linked_item_ids } ... on LinkValue { url url_text } ... on HourValue { hour minute }';

type Spec = { key: string; board: number; fields: string; limit?: number };

/** Read several boards in one request (each board paged if it has more rows than the limit). */
export async function readBoards(specs: Spec[], extra = ''): Promise<Record<string, any[]>> {
  const q =
    'query {' +
    specs
      .map((s) => `${s.key}: boards(ids: [${s.board}]) { items_page(limit: ${s.limit ?? 500}) { cursor items { ${s.fields} } } }`)
      .join(' ') +
    ' ' + extra + '}';
  const d = await gql<Record<string, any[]>>(q);
  const out: Record<string, any[]> = { __raw: [d] };
  for (const s of specs) {
    const page = d[s.key]?.[0]?.items_page;
    const items: any[] = [...(page?.items || [])];
    let cursor: string | null = page?.cursor || null;
    while (cursor) {
      const n = await gql<any>(
        `query ($c: String!) { next_items_page(limit: ${s.limit ?? 500}, cursor: $c) { cursor items { ${s.fields} } } }`,
        { c: cursor },
      );
      items.push(...n.next_items_page.items);
      cursor = n.next_items_page.cursor;
    }
    out[s.key] = items;
  }
  return out;
}

/** Upload a file into a file column (appends to files already there). */
export async function uploadFile(itemId: string, columnId: string, file: File): Promise<void> {
  const fd = new FormData();
  fd.append('query', `mutation ($file: File!) { add_file_to_column(item_id: ${Number(itemId)}, column_id: "${columnId}", file: $file) { id } }`);
  fd.append('map', JSON.stringify({ image: 'variables.file' }));
  fd.append('image', file, file.name);
  const res = await fetch(API + '/file', { method: 'POST', headers: { Authorization: token() }, body: fd, cache: 'no-store' });
  const body: any = await res.json().catch(() => ({}));
  if (body.errors || body.error_message || !res.ok) {
    const msg = body.errors?.[0]?.message || body.error_message || `status ${res.status}`;
    if (/DAILY_LIMIT/i.test(msg)) throw new MondayError("Monday's daily API limit is used up for today.", 'DAILY_LIMIT');
    throw new MondayError('The file could not be uploaded: ' + msg, 'FILE');
  }
}

/** JSON-encode column values for a GraphQL string argument. */
export function cv(values: Record<string, unknown>): string {
  return JSON.stringify(JSON.stringify(values));
}

/** Run up to 20 mutations in one request, using aliases. */
export async function batchMutations(parts: string[]): Promise<any> {
  const results: any = {};
  for (let i = 0; i < parts.length; i += 20) {
    const chunk = parts.slice(i, i + 20);
    const d = await gql('mutation {' + chunk.map((p, j) => `m${i + j}: ${p}`).join(' ') + '}');
    Object.assign(results, d);
  }
  return results;
}
