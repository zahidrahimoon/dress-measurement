/**
 * Orders, rosters and saved measurements on the phone. An order has one or more garment items (each with its own
 * size chart); every measured person gets a size per item. Outputs are for the factory: size count per item,
 * cut plan with spare, exceptions list, per-person size list.
 * Photos are never stored: only numbers. Persistence goes through a small key-value adapter
 * (AsyncStorage on the device, a Map in tests).
 */
import {CHARTS, Sex, SPEC, KAMEEZ} from './pipeline';
import {Method, Outcome} from './predict';

export type Person = {
  id: number; code: string; name: string; dept: string | null; sex: Sex | null;
  height_cm: number | null; weight_kg: number | null; status: 'pending' | 'measured';
  measurements: Record<string, number> | null; sizes: Record<string, ItemSize> | null; method?: Method;
  fit_notes: string[] | null; checks: string[] | null; consent_at: string | null; measured_at: string | null;
};
/** Size for one garment item: auto = what the app predicted, size = final (kept after try-on).
 * outcome: kept = predicted size fitted; changed = another size fitted; special = made to measure; not_tried = no try-on. */
export type ItemSize = {size: string; auto: string; nearest: string; diff: Record<string, number>;
  outcome?: 'kept' | 'changed' | 'special' | 'not_tried'};
export type Sizing = {sex: Sex; height: number; weight: number | null; method: Method; sizes: Record<string, ItemSize>;
  measurements?: Record<string, number>; checks?: string[]; notes?: string[]};
/** items: size-chart names, one per garment item in the uniform kit (e.g. shirt + trouser + jacket). */
export type Order = {id: number; client: string; title: string; items: string[]; created: string; people: Person[]};
export type KV = {getItem(k: string): Promise<string | null>; setItem(k: string, v: string): Promise<void>};

const KEY = 'dressmeasure_orders_v1';
const OUTCOMES = 'dressmeasure_outcomes_v1';
export const FIELDS = [...Object.keys(SPEC), ...KAMEEZ];
const now = () => new Date().toISOString().slice(0, 19);

export class Store {
  constructor(private kv: KV) {}

  async all(): Promise<Order[]> {
    const raw = await this.kv.getItem(KEY);
    const orders: any[] = raw ? JSON.parse(raw) : [];
    for (const o of orders) { // orders saved by the first version had one chart and one size per person
      if (!o.items) o.items = [o.chart];
      for (const p of o.people) {
        if (p.sizes === undefined) p.sizes = p.size ? {[o.items[0]]: {size: p.size, auto: p.size_auto, nearest: p.nearest, diff: p.size_diff || {}}} : null;
      }
    }
    return orders;
  }
  private async save(orders: Order[]) {
    await this.kv.setItem(KEY, JSON.stringify(orders));
  }
  private async update<T>(fn: (orders: Order[]) => T): Promise<T> {
    const orders = await this.all();
    const r = fn(orders);
    await this.save(orders);
    return r;
  }
  private static nextId(items: {id: number}[]) {
    return items.reduce((m, i) => Math.max(m, i.id), 0) + 1;
  }

  createOrder(client: string, title: string, items: string[]) {
    return this.update(orders => {
      const o: Order = {id: Store.nextId(orders), client, title, items, created: now(), people: []};
      orders.unshift(o);
      return o.id;
    });
  }
  async getOrder(id: number): Promise<Order> {
    const o = (await this.all()).find(x => x.id === id);
    if (!o) throw new Error('order not found');
    return o;
  }
  deleteOrder(id: number) {
    return this.update(orders => { const i = orders.findIndex(o => o.id === id); if (i >= 0) orders.splice(i, 1); });
  }

  private static blank(id: number, code: string, name: string): Person {
    return {id, code, name, dept: null, sex: null, height_cm: null, weight_kg: null, status: 'pending', measurements: null,
      sizes: null, fit_notes: null, checks: null, consent_at: null, measured_at: null};
  }

  /** CSV with header code,name,dept,sex,height_cm,weight_kg (extra columns ignored; duplicate codes skipped). */
  importRoster(orderId: number, text: string) {
    return this.update(orders => {
      const o = orders.find(x => x.id === orderId);
      if (!o) throw new Error('order not found');
      const rows = parseCsv(text);
      if (!rows.length) return 0;
      const head = rows[0].map(h => h.trim().toLowerCase());
      let added = 0;
      for (const r of rows.slice(1)) {
        const get = (k: string) => (head.indexOf(k) >= 0 ? (r[head.indexOf(k)] || '').trim() : '');
        const code = get('code'), name = get('name');
        if (!code && !name) continue;
        if (code && o.people.some(p => p.code === code)) continue;
        const sx = get('sex').toLowerCase();
        const p = Store.blank(Store.nextId(o.people), code, name);
        p.dept = get('dept') || null;
        p.sex = (({m: 'male', f: 'female', male: 'male', female: 'female'} as Record<string, Sex>)[sx]) || null;
        p.height_cm = num(get('height_cm'));
        p.weight_kg = num(get('weight_kg'));
        o.people.push(p);
        added++;
      }
      return added;
    });
  }

  addPerson(orderId: number, code: string, name: string, dept?: string) {
    return this.update(orders => {
      const o = orders.find(x => x.id === orderId);
      if (!o) throw new Error('order not found');
      const p = Store.blank(Store.nextId(o.people), code, name);
      p.dept = dept || null;
      o.people.push(p);
      return p.id;
    });
  }

  /** Save the sizes a person ends up with (after try-on), plus measurements if a photo was used. */
  saveSizing(orderId: number, personId: number, z: Sizing) {
    return this.update(orders => {
      const p = orders.find(x => x.id === orderId)?.people.find(x => x.id === personId);
      if (!p) throw new Error('person not found');
      Object.assign(p, {status: 'measured', sex: z.sex, height_cm: z.height, weight_kg: z.weight, method: z.method, sizes: z.sizes,
        measurements: z.measurements || null, checks: z.checks || null, fit_notes: z.notes || null, consent_at: now(), measured_at: now()});
    });
  }

  /** Try-on outcomes from every order on this phone: the data the predictions learn from. */
  async outcomes(): Promise<Outcome[]> {
    const raw = await this.kv.getItem(OUTCOMES);
    return raw ? JSON.parse(raw) : [];
  }
  async addOutcomes(list: Outcome[]) {
    if (!list.length) return;
    await this.kv.setItem(OUTCOMES, JSON.stringify([...(await this.outcomes()), ...list]));
  }

  setSize(orderId: number, personId: number, item: string, size: string) {
    return this.update(orders => {
      const p = orders.find(x => x.id === orderId)?.people.find(x => x.id === personId);
      if (p?.sizes?.[item]) p.sizes[item].size = size;
    });
  }

  findByCode(orderId: number, code: string) {
    return this.getOrder(orderId).then(o => o.people.find(p => p.code.trim().toLowerCase() === code.trim().toLowerCase()) || null);
  }
}

export const title = (chart: string) => CHARTS.find(c => c.name === chart)?.title.replace(/ \(example\)$/, '') || chart;
/** Size names of a chart in chart order, then 'special'. */
export const sizeNames = (chart: string) => [...(CHARTS.find(c => c.name === chart)?.sizes.map(z => z.name) || []), 'special'];

/** Per garment item: count by size, by department, and quantity to make with a spare allowance (rounded up).
 * Specials are counted but not added to the cut plan: they are made to measure. */
export function summary(o: Order, sparePct = 3) {
  const items = o.items.map(item => {
    const bySize: Record<string, number> = {}, byDept: Record<string, Record<string, number>> = {};
    for (const p of o.people) {
      const z = p.status === 'measured' ? p.sizes?.[item]?.size : undefined;
      if (!z) continue;
      bySize[z] = (bySize[z] || 0) + 1;
      const d = (byDept[p.dept || '-'] ||= {});
      d[z] = (d[z] || 0) + 1;
    }
    const toMake: Record<string, number> = {};
    for (const [k, v] of Object.entries(bySize)) if (k !== 'special') toMake[k] = Math.ceil(v * (1 + sparePct / 100));
    const tried = o.people.map(p => p.sizes?.[item]?.outcome).filter(x => x === 'kept' || x === 'changed');
    return {item, title: title(item), by_size: bySize, by_dept: byDept, to_make: toMake, special: bySize.special || 0,
      tried: tried.length, kept_first: tried.filter(x => x === 'kept').length};
  });
  const measured = o.people.filter(p => p.status === 'measured');
  return {people: o.people.length, measured: measured.length, pending: o.people.length - measured.length,
    special: measured.filter(p => Object.values(p.sizes || {}).some(z => z.size === 'special')).length,
    with_checks: measured.filter(p => p.checks?.length).length, exceptions: exceptions(o).length, items, spare_pct: sparePct};
}

/** People the factory must handle by hand: made-to-measure specials, sizes not confirmed by try-on, tape checks. */
export function exceptions(o: Order): {person: Person; reasons: string[]}[] {
  const out: {person: Person; reasons: string[]}[] = [];
  for (const p of o.people) {
    if (p.status !== 'measured') continue;
    const r: string[] = [];
    for (const [item, z] of Object.entries(p.sizes || {})) {
      if (z.size === 'special') r.push(`${title(item)}: special, make to measure (nearest ${z.nearest})`);
      else if (z.outcome === 'not_tried') r.push(`${title(item)}: ${z.size} not confirmed by try-on`);
    }
    const checks = (p.checks || []).filter(c => c !== 'neck' && c !== 'armhole');
    if (checks.length) r.push(`check with tape: ${checks.join(', ')}`);
    if (r.length) out.push({person: p, reasons: r});
  }
  return out;
}

const csvCell = (v: unknown) => {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** One row per person: size per item, then the body measurements (for QC or CAD). */
export function exportCsv(o: Order): string {
  const head = ['code', 'name', 'dept', 'sex', 'height_cm', 'weight_kg', 'status', 'method', 'consent_at',
    ...o.items.flatMap(i => [`${i}_size`, `${i}_predicted`, `${i}_tryon`]), 'needs_check', ...FIELDS.map(f => `${f}_cm`), 'notes', 'measured_at'];
  const rows = o.people.map(p => {
    const m = p.measurements || {}, z = p.sizes || {};
    return [p.code, p.name, p.dept, p.sex, p.height_cm, p.weight_kg, p.status, p.method, p.consent_at,
      ...o.items.flatMap(i => [z[i]?.size, z[i]?.auto, z[i]?.outcome]),
      (p.checks || []).join(';'), ...FIELDS.map(f => m[f] ?? ''), (p.fit_notes || []).join(' | '), p.measured_at];
  });
  return toCsv([head, ...rows]);
}

/** Cut plan: item, size, people, quantity to make incl. spare, then the count per department. */
export function cutPlanCsv(o: Order, sparePct = 3): string {
  const sm = summary(o, sparePct);
  const depts = [...new Set(o.people.map(p => p.dept || '-'))].sort();
  const rows: unknown[][] = [['item', 'size', 'people', `to_make_incl_${sparePct}pct_spare`, ...depts.map(d => `dept:${d}`)]];
  for (const it of sm.items) {
    for (const z of sizeNames(it.item)) {
      if (!it.by_size[z]) continue;
      rows.push([it.title, z, it.by_size[z], z === 'special' ? 'made to measure' : it.to_make[z], ...depts.map(d => it.by_dept[d]?.[z] || 0)]);
    }
    rows.push([it.title, 'TOTAL', Object.values(it.by_size).reduce((a, b) => a + b, 0), Object.values(it.to_make).reduce((a, b) => a + b, 0), ...depts.map(() => '')]);
  }
  rows.push([], ['pending (not measured yet)', sm.pending]);
  return toCsv(rows);
}

export function exceptionsCsv(o: Order): string {
  return toCsv([['code', 'name', 'dept', 'what to do'], ...exceptions(o).map(e => [e.person.code, e.person.name, e.person.dept, e.reasons.join(' | ')])]);
}

/** Every try-on outcome on this phone, for checking and improving the predictions (the pilot's main data). */
export function learningCsv(list: Outcome[]): string {
  return toCsv([['chart', 'sex', 'method', 'height_cm', 'weight_kg', 'predicted_primary_cm', 'predicted', 'kept', 'at'],
    ...list.map(o => [o.chart, o.sex, o.method, o.height, o.weight, o.primary_cm, o.predicted, o.kept, o.at])]);
}

const toCsv = (rows: unknown[][]) => rows.map(r => r.map(csvCell).join(',')).join('\n') + '\n';

export const CARD_FIELDS: [string, string][] = [['kameez_length', 'Kameez length (lambai)'], ['chest', 'Chest (chhaati)'],
  ['waist', 'Waist (kamar)'], ['hip', 'Hip'], ['shoulder', 'Shoulder (teera)'], ['sleeve', 'Sleeve (baanh)'],
  ['wrist', 'Wrist / cuff'], ['neck', 'Collar (gala)'], ['armhole', 'Armhole (baghal)'], ['bicep', 'Bicep (baazu)'],
  ['shalwar_length', 'Shalwar length'], ['thigh', 'Thigh (patt)'], ['ankle', 'Ankle (for paincha)'], ['inseam', 'Inseam'], ['height', 'Height']];

/** Plain-text tailor cards, one per measured person (to share or print). */
export function tailorCards(o: Order): string {
  const cards = o.people.filter(p => p.status === 'measured').map(p => {
    const m = p.measurements || {}, checks = new Set(p.checks || []);
    const lines = CARD_FIELDS.filter(([k]) => k in m).map(([k, label]) =>
      `  ${label.padEnd(24)} ${m[k].toFixed(1).padStart(6)} cm  ${(m[k] / 2.54).toFixed(1).padStart(5)} in${checks.has(k) ? '  TAPE BY HAND' : ''}`);
    const sizes = Object.entries(p.sizes || {}).map(([i, z]) => `${title(i)} ${z.size}`).join(', ');
    return [`${p.code} · ${p.name}${p.dept ? ' · ' + p.dept : ''}`, `  Sizes: ${sizes || '-'}`, ...lines,
      '  Paincha style: ____  Ghera: ____  Hem: ____  Tailor: ____'].join('\n');
  });
  return `${o.client} · ${o.title}: tailor cards\n\n${cards.join('\n\n') || 'No one measured yet.'}\n`;
}

function num(s: string): number | null {
  const v = parseFloat(s);
  return Number.isFinite(v) ? v : null;
}

/** Minimal RFC-4180 CSV parser (quotes, escaped quotes, CRLF). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = '', q = false;
  const t = text.replace(/^﻿/, '');
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) {
      if (c === '"' && t[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.some(x => x !== '')) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some(x => x !== '')) rows.push(row);
  return rows;
}
