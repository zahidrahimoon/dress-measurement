/**
 * Orders, rosters and saved measurements on the phone (port of poc/dressmeasure/store.py).
 * Photos are never stored: only numbers. Persistence goes through a small key-value adapter
 * (AsyncStorage on the device, a Map in tests).
 */
import {Allocation, MeasureResult, Sex, SPEC, KAMEEZ} from './pipeline';

export type Person = {
  id: number; code: string; name: string; dept: string | null; sex: Sex | null;
  height_cm: number | null; weight_kg: number | null; status: 'pending' | 'measured';
  measurements: Record<string, number> | null; size: string | null; size_auto: string | null; nearest: string | null;
  size_diff: Record<string, number> | null; fit_notes: string[] | null; checks: string[] | null;
  consent_at: string | null; measured_at: string | null;
};
export type Order = {id: number; client: string; title: string; chart: string; created: string; people: Person[]};
export type KV = {getItem(k: string): Promise<string | null>; setItem(k: string, v: string): Promise<void>};

const KEY = 'dressmeasure_orders_v1';
export const FIELDS = [...Object.keys(SPEC), ...KAMEEZ];
const now = () => new Date().toISOString().slice(0, 19);

export class Store {
  constructor(private kv: KV) {}

  async all(): Promise<Order[]> {
    const raw = await this.kv.getItem(KEY);
    return raw ? JSON.parse(raw) : [];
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

  createOrder(client: string, title: string, chart: string) {
    return this.update(orders => {
      const o: Order = {id: Store.nextId(orders), client, title, chart, created: now(), people: []};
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
      size: null, size_auto: null, nearest: null, size_diff: null, fit_notes: null, checks: null, consent_at: null, measured_at: null};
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

  saveMeasurement(orderId: number, personId: number, sex: Sex, height: number, weight: number | null, result: MeasureResult, alloc: Allocation) {
    return this.update(orders => {
      const p = orders.find(x => x.id === orderId)?.people.find(x => x.id === personId);
      if (!p) throw new Error('person not found');
      const m: Record<string, number> = {};
      for (const [k, v] of Object.entries(result.measurements)) m[k] = v.cm;
      Object.assign(p, {
        status: 'measured', sex, height_cm: height, weight_kg: weight, measurements: m, size: alloc.size, size_auto: alloc.size,
        nearest: alloc.nearest, size_diff: alloc.diff_cm, fit_notes: [...alloc.fit_notes, ...result.notes],
        checks: Object.entries(result.measurements).filter(([, v]) => v.check).map(([k]) => k), consent_at: now(), measured_at: now(),
      });
    });
  }

  setSize(orderId: number, personId: number, size: string) {
    return this.update(orders => {
      const p = orders.find(x => x.id === orderId)?.people.find(x => x.id === personId);
      if (p) p.size = size;
    });
  }
}

/** Counts by size and department, with a spare allowance (e.g. 3% for exchanges). */
export function summary(o: Order, sparePct = 3) {
  const bySize: Record<string, number> = {}, byDept: Record<string, Record<string, number>> = {};
  let measured = 0, special = 0, checks = 0;
  for (const p of o.people) {
    if (p.status !== 'measured' || !p.size) continue;
    measured++;
    bySize[p.size] = (bySize[p.size] || 0) + 1;
    const d = (byDept[p.dept || '-'] ||= {});
    d[p.size] = (d[p.size] || 0) + 1;
    if (p.size === 'special') special++;
    if (p.checks?.length) checks++;
  }
  const toMake: Record<string, number> = {};
  for (const [k, v] of Object.entries(bySize)) if (k !== 'special') toMake[k] = Math.ceil(v * (1 + sparePct / 100));
  return {people: o.people.length, measured, pending: o.people.length - measured, special, with_checks: checks,
    by_size: bySize, by_dept: byDept, to_make: toMake, spare_pct: sparePct};
}

const csvCell = (v: unknown) => {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function exportCsv(o: Order, diffKeys: string[]): string {
  const head = ['code', 'name', 'dept', 'sex', 'status', 'consent_at', 'size', 'size_auto', 'nearest_size',
    ...diffKeys.map(k => `${k}_vs_nearest_cm`), 'needs_check', ...FIELDS.map(f => `${f}_cm`), 'notes', 'measured_at'];
  const rows = o.people.map(p => {
    const m = p.measurements || {}, d = p.size_diff || {};
    return [p.code, p.name, p.dept, p.sex, p.status, p.consent_at, p.size, p.size_auto, p.nearest,
      ...diffKeys.map(k => d[k] ?? ''), (p.checks || []).join(';'), ...FIELDS.map(f => m[f] ?? ''),
      (p.fit_notes || []).join(' | '), p.measured_at];
  });
  return [head, ...rows].map(r => r.map(csvCell).join(',')).join('\n') + '\n';
}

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
    return [`${p.code} · ${p.name}${p.dept ? ' · ' + p.dept : ''}`, `  Size ${p.size} (nearest ${p.nearest || '-'})`, ...lines,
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
