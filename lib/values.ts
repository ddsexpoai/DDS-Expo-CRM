// Turning form text into monday column values.
import { digits } from './util';

export const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v);
export const rel = (ids: (string | number)[]) => ({ item_ids: [...new Set(ids.map(Number).filter(Boolean))] });
export function phoneValue(raw: string) {
  let d = digits(raw);
  if (d.length === 10) d = '91' + d;
  return d ? { phone: d, countryShortName: 'IN' } : null;
}
export function hourValue(v: string) {
  const m = /^(\d{1,2}):(\d{2})/.exec(v || '');
  return m ? { hour: Number(m[1]), minute: Number(m[2]) } : null;
}
export function maxNum(values: string[], re: RegExp) {
  return values.reduce((m, v) => {
    const x = re.exec(v || '');
    return x ? Math.max(m, Number(x[1])) : m;
  }, 0);
}
