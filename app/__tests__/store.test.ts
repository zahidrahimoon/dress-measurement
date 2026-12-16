/** On-phone orders: roster import, measurement save, override, summary, CSV, tailor cards. */
import {cutPlanCsv, exceptions, exceptionsCsv, exportCsv, learningCsv, parseCsv, Store, summary, tailorCards} from '../src/measure/store';

const mem = () => { const m = new Map<string, string>(); return {getItem: async (k: string) => m.get(k) ?? null, setItem: async (k: string, v: string) => { m.set(k, v); }}; };
test('csv parser handles quotes and CRLF', () => {
  expect(parseCsv('a,b\r\n"x, y","say ""hi"""\n')).toEqual([['a', 'b'], ['x, y', 'say "hi"']]);
});

test('order flow: garment items, try-on outcome, cut plan, exceptions', async () => {
  const s = new Store(mem());
  const oid = await s.createOrder('ABC Bank', 'Uniforms 2027', ['men_kameez_example', 'trouser_example']);
  const added = await s.importRoster(oid, 'code,name,dept,sex,height_cm,weight_kg\nE1,Ali,Ops,M,172,70\nE2,Sara,HR,F,160,55\nE2,dup,HR,F,160,55\n');
  expect(added).toBe(2);
  let o = await s.getOrder(oid);
  expect(o.people.map(p => p.sex)).toEqual(['male', 'female']);
  expect(summary(o).pending).toBe(2);
  await s.saveSizing(oid, 1, {sex: 'male', height: 172, weight: 70, method: 'photo', checks: ['neck', 'waist'],
    measurements: {chest: 104, waist: 84}, sizes: {
      men_kameez_example: {size: 'XL', auto: 'L', nearest: 'L', diff: {}, outcome: 'changed'},
      trouser_example: {size: '32', auto: '32', nearest: '32', diff: {}, outcome: 'not_tried'}}});
  await s.setSize(oid, 1, 'trouser_example', '34');
  expect((await s.findByCode(oid, ' e1 '))?.name).toBe('Ali');
  o = await s.getOrder(oid);
  const p = o.people[0];
  expect([p.status, p.method, p.sizes!.men_kameez_example.size, p.sizes!.trouser_example.size]).toEqual(['measured', 'photo', 'XL', '34']);
  expect(p.consent_at).toBeTruthy();
  const sm = summary(o);
  expect(sm.items[0].by_size).toEqual({XL: 1});
  expect(sm.items[0].by_dept).toEqual({Ops: {XL: 1}});
  expect(sm.items[0].to_make).toEqual({XL: 2});
  expect([sm.items[0].tried, sm.items[0].kept_first]).toEqual([1, 0]);
  expect(summary(o, 0).items[0].to_make).toEqual({XL: 1});
  expect(exceptions(o)[0].reasons).toEqual(["Trouser / shalwar: 34 not confirmed by try-on", 'check with tape: waist']);
  const csv = parseCsv(exportCsv(o));
  expect(csv[0].slice(0, 12)).toEqual(['code', 'name', 'dept', 'sex', 'height_cm', 'weight_kg', 'status', 'method', 'consent_at',
    'men_kameez_example_size', 'men_kameez_example_predicted', 'men_kameez_example_tryon']);
  expect(csv).toHaveLength(3);
  const plan = parseCsv(cutPlanCsv(o));
  expect(plan[0]).toEqual(['item', 'size', 'people', 'to_make_incl_3pct_spare', 'dept:HR', 'dept:Ops']);
  expect(plan[1]).toEqual(["Men's kameez / shirt", 'XL', '1', '2', '0', '1']);
  expect(parseCsv(exceptionsCsv(o))).toHaveLength(2);
  expect(tailorCards(o)).toContain('E1 · Ali');
  await s.addOutcomes([{chart: 'men_kameez_example', sex: 'male', method: 'hw', height: 172, weight: 70, primary_cm: 99, predicted: 'M', kept: 'L', at: 'now'}]);
  expect(parseCsv(learningCsv(await s.outcomes()))[1]).toEqual(['men_kameez_example', 'male', 'hw', '172', '70', '99', 'M', 'L', 'now']);
});

test('orders saved by the first version still load', async () => {
  const kv = mem();
  await kv.setItem('dressmeasure_orders_v1', JSON.stringify([{id: 1, client: 'A', title: 'B', chart: 'men_kameez_example', created: '', people: [
    {id: 1, code: 'E1', name: 'Ali', status: 'measured', size: 'XL', size_auto: 'L', nearest: 'L', size_diff: {chest: 2}}]}]));
  const o = await new Store(kv).getOrder(1);
  expect(o.items).toEqual(['men_kameez_example']);
  expect(o.people[0].sizes).toEqual({men_kameez_example: {size: 'XL', auto: 'L', nearest: 'L', diff: {chest: 2}}});
});
