/** On-phone orders: roster import, measurement save, override, summary, CSV, tailor cards. */
import {exportCsv, parseCsv, Store, summary, tailorCards} from '../src/measure/store';
import {allocate, CHARTS, MeasureResult} from '../src/measure/pipeline';

const mem = () => { const m = new Map<string, string>(); return {getItem: async (k: string) => m.get(k) ?? null, setItem: async (k: string, v: string) => { m.set(k, v); }}; };
const men = CHARTS.find(c => c.name === 'men_kameez_example')!;
const fake = (chest: number): MeasureResult => ({
  measurements: {chest: {cm: chest, in: chest / 2.54, check: false}, waist: {cm: 84, in: 33}, hip: {cm: 100, in: 39},
    neck: {cm: 40, in: 15.7, check: true}}, notes: ['no local calibration loaded'], image_raw: {}, lines: {},
  body_cm: {chest, waist: 84, hip: 100, neck: 40}});

test('csv parser handles quotes and CRLF', () => {
  expect(parseCsv('a,b\r\n"x, y","say ""hi"""\n')).toEqual([['a', 'b'], ['x, y', 'say "hi"']]);
});

test('order flow', async () => {
  const s = new Store(mem());
  const oid = await s.createOrder('ABC Bank', 'Uniforms 2027', 'men_kameez_example');
  const added = await s.importRoster(oid, 'code,name,dept,sex,height_cm,weight_kg\nE1,Ali,Ops,M,172,70\nE2,Sara,HR,F,160,55\nE2,dup,HR,F,160,55\n');
  expect(added).toBe(2);
  let o = await s.getOrder(oid);
  expect(o.people.map(p => p.sex)).toEqual(['male', 'female']);
  expect(summary(o).pending).toBe(2);
  const r = fake(104);
  await s.saveMeasurement(oid, 1, 'male', 172, 70, r, allocate(r.body_cm, men));
  await s.setSize(oid, 1, 'XL');
  o = await s.getOrder(oid);
  const p = o.people[0];
  expect([p.status, p.size, p.size_auto, p.nearest]).toEqual(['measured', 'XL', 'L', 'L']);
  expect(p.checks).toEqual(['neck']);
  expect(p.consent_at).toBeTruthy();
  const sm = summary(o);
  expect(sm.by_size).toEqual({XL: 1});
  expect(sm.by_dept).toEqual({Ops: {XL: 1}});
  expect(sm.to_make).toEqual({XL: 2});
  const csv = parseCsv(exportCsv(o, ['chest', 'waist', 'hip', 'neck']));
  expect(csv[0].slice(0, 7)).toEqual(['code', 'name', 'dept', 'sex', 'status', 'consent_at', 'size']);
  expect(csv).toHaveLength(3);
  const cards = tailorCards(o);
  expect(cards).toContain('E1 · Ali');
  expect(cards).toContain('TAPE BY HAND');
  expect(cards).not.toContain('Sara');
});
