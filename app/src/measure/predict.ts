/**
 * Predict, try on, learn. Sizes come from height + weight + sex (ANSUR II regressions), optionally refined by
 * the photo measurement. The operator records the size each person keeps after try-on; those outcomes correct
 * later predictions (a shrunk average offset on each chart's main measurement, per sex and method).
 */
import {allocate, Allocation, prior, Sex, SizeChart} from './pipeline';

const KEYS = ['chest', 'waist', 'hip', 'neck', 'thigh', 'shoulder', 'sleeve', 'inseam', 'wrist', 'bicep', 'ankle'];
const SHRINK = 20; // outcomes needed before the learned offset counts half

export type Method = 'hw' | 'photo';
/** One try-on result: what was predicted and what the person kept. */
export type Outcome = {chart: string; sex: Sex; method: Method; height: number; weight: number | null;
  primary_cm: number; predicted: string; kept: string; at: string};

/** Body measurements estimated from height and weight alone. */
export function bodyFromHW(sex: Sex, height: number, weight: number | null): Record<string, number> {
  const b: Record<string, number> = {height};
  for (const k of KEYS) b[k] = Math.round(prior(sex, k, height, weight)[0] * 10) / 10;
  return b;
}

const mid = (chart: SizeChart, size: string) => {
  const r = chart.sizes.find(z => z.name === size)?.body[chart.primary];
  return r ? (r[0] + r[1]) / 2 : null;
};

/** Learned correction (cm) for a chart's main measurement: kept-size centre minus predicted value, averaged and
 * shrunk towards 0 while there are few outcomes. */
export function learnedOffset(outcomes: Outcome[], chart: SizeChart, sex: Sex, method: Method): {cm: number; n: number} {
  const d: number[] = [];
  for (const o of outcomes) {
    if (o.chart !== chart.name || o.sex !== sex || o.method !== method || o.kept === 'special') continue;
    const m = mid(chart, o.kept);
    if (m !== null) d.push(m - o.primary_cm);
  }
  if (!d.length) return {cm: 0, n: 0};
  const mean = d.reduce((a, b) => a + b, 0) / d.length;
  return {cm: Math.round(((mean * d.length) / (d.length + SHRINK)) * 10) / 10, n: d.length};
}

export type Prediction = Allocation & {second: string | null; primary_cm: number; offset_cm: number; learned_from: number};

/** Size per chart, with the learned offset applied, plus the second choice to try if the first does not fit. */
export function predictSizes(body: Record<string, number>, charts: SizeChart[], sex: Sex, method: Method, outcomes: Outcome[]): Prediction[] {
  return charts.map(chart => {
    const off = learnedOffset(outcomes, chart, sex, method);
    // the correction is learned on the main measurement and applied in proportion to every girth the chart uses,
    // so the other ranges (waist, hip) do not cancel it
    const b = {...body};
    const k = off.cm / body[chart.primary];
    for (const key of Object.keys(chart.sizes[0].body)) if (key !== 'height' && key in b) b[key] = body[key] * (1 + k);
    const a = allocate(b, chart);
    const m = mid(chart, a.nearest);
    const second = m === null ? null : stepSize(chart, a.nearest, b[chart.primary] >= m ? 1 : -1);
    return {...a, second, primary_cm: body[chart.primary], offset_cm: off.cm, learned_from: off.n};
  });
}

/** The next size up (dir 1) or down (dir -1) on the chart's main measurement, keeping the other ranges (e.g. 40R -> 42R). */
export function stepSize(chart: SizeChart, size: string, dir: 1 | -1): string | null {
  const z = chart.sizes.find(s => s.name === size);
  if (!z) return null;
  const p = chart.primary, lo = z.body[p][0];
  const cands = chart.sizes.filter(s => (dir > 0 ? s.body[p][0] > lo : s.body[p][0] < lo));
  if (!cands.length) return null;
  const gap = Math.min(...cands.map(s => Math.abs(s.body[p][0] - lo)));
  const near = cands.filter(s => Math.abs(s.body[p][0] - lo) === gap);
  const other = (s: typeof z) => Object.entries(z.body).filter(([k]) => k !== p).reduce((a, [k, r]) => a + Math.abs((s.body[k]?.[0] ?? r[0]) - r[0]), 0);
  return near.sort((a, b) => other(a) - other(b))[0].name;
}
