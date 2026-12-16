/**
 * Measurements from two views + height/sex/weight; size allocation; ease. Port of
 * poc/dressmeasure/{config,pipeline,sizing,ease}.py. All numbers marked UNCALIBRATED there are the same here.
 */
import priors from './data/priors.json';
import menChart from './data/men_kameez_example.json';
import womenChart from './data/women_kameez_example.json';
import trouserChart from './data/trouser_example.json';
import jacketChart from './data/men_jacket_example.json';
import * as G from './geometry';
import {Detection} from './perception';

export const GIRTH_FACTORS: Record<string, number> = {chest: 1.09, waist: 1.06, hip: 1.07, thigh: 1.05};
export const SHOULDER_FACTOR = 1.23;
export const SLEEVE_FACTOR = 1.14;
export const IMAGE_SIGMA: Record<string, number> = {chest: 3, waist: 3, hip: 3, thigh: 3.5, shoulder: 2, sleeve: 2, inseam: 2};
export const ARMHOLE_RATIO = 0.44;
export const SPEC: Record<string, [string, number, string]> = {
  height: ['standard', 2, 'high'],
  kameez_length: ['standard', 2, 'medium-high'],
  shoulder: ['tight', 1.5, 'high'],
  sleeve: ['standard', 2, 'high'],
  chest: ['standard', 3, 'medium'],
  waist: ['standard', 3, 'medium'],
  hip: ['standard', 3, 'medium'],
  neck: ['tight', 1.5, 'low'],
  armhole: ['tight', 1.5, 'low'],
  bicep: ['standard', 2, 'medium'],
  wrist: ['tight', 1, 'high'],
  shalwar_length: ['standard', 2, 'medium-high'],
  inseam: ['standard', 2, 'medium'],
  thigh: ['standard', 3, 'medium'],
  ankle: ['tight', 1, 'high'],
};
export const ALWAYS_FLAG = new Set(['neck', 'armhole']);
export const KAMEEZ = ['kameez_to_hip', 'kameez_to_knee', 'kameez_to_ankle'];

export type Sex = 'male' | 'female';
export type Calibration = Partial<Record<Sex, Record<string, [number, number]>>>;
export type MeasureValue = {cm: number; in: number; tier?: string; target_mae_cm?: number; confidence?: string; check?: boolean; source?: string; notes?: string[]};
export type MeasureResult = {
  measurements: Record<string, MeasureValue>;
  notes: string[];
  image_raw: Record<string, number>;
  body_cm: Record<string, number>;
  lines: G.Lines;
};

type PriorTable = {coef: number[]; rmse: number};
const P = priors as unknown as {sex: Record<Sex, {hw: Record<string, PriorTable>; h: Record<string, PriorTable>; levels: Record<string, number>}>};

export function prior(sex: Sex, name: string, h: number, w: number | null): [number, number] {
  const s = P.sex[sex];
  if (w) {
    const p = s.hw[name];
    return [p.coef[0] + p.coef[1] * h + p.coef[2] * w, p.rmse];
  }
  const p = s.h[name];
  return [p.coef[0] + p.coef[1] * h, p.rmse];
}

const blend = (img: number, sImg: number, pri: number, sPri: number) => {
  const wi = 1 / sImg ** 2, wp = 1 / sPri ** 2;
  return (img * wi + pri * wp) / (wi + wp);
};
const r1 = (x: number) => Math.round(x * 10) / 10;

export function checkViews(f: Detection, s: Detection): string[] {
  const notes: string[] = [];
  if (f.people > 1 || s.people > 1) notes.push('more than one person detected: only the largest is measured');
  const need = [G.L_SH, G.R_SH, G.L_HIP, G.R_HIP, G.L_KN, G.R_KN, G.L_AN, G.R_AN, G.L_WR, G.R_WR];
  if (need.some(i => f.vis[i] < 0.5)) notes.push('front photo: some joints not clearly visible (full body, feet in frame)');
  const fw = Math.abs(f.kp[G.L_SH][0] - f.kp[G.R_SH][0]);
  const sw = Math.abs(s.kp[G.L_SH][0] - s.kp[G.R_SH][0]);
  if (sw > 0.5 * fw) notes.push('side photo does not look like a true 90-degree side view');
  for (const [wr, hip] of [[G.L_WR, G.L_HIP], [G.R_WR, G.R_HIP]]) {
    if (Math.abs(f.kp[wr][0] - f.kp[hip][0]) < 0.25 * fw) {
      notes.push('arms are too close to the body: use an A-pose (arms 30-45 degrees out)');
      break;
    }
  }
  return notes;
}

/** Hard reasons to retake the photos (the result would be unreliable). Softer issues stay in checkViews notes. */
export function retakeReasons(f: Detection, s: Detection): string[] {
  const out: string[] = [];
  if (f.people > 1 || s.people > 1) out.push('more than one person in a photo');
  const edges = (d: Detection) => {
    const {w, h, data} = d.mask;
    const row = (y: number) => { for (let x = 0; x < w; x++) if (data[y * w + x]) return true; return false; };
    return row(0) || row(1) || row(h - 1) || row(h - 2);
  };
  if (edges(f)) out.push('front photo: head or feet cut off at the edge');
  if (edges(s)) out.push('side photo: head or feet cut off at the edge');
  const need = [G.L_SH, G.R_SH, G.L_HIP, G.R_HIP, G.L_AN, G.R_AN];
  if (need.some(i => f.vis[i] < 0.3)) out.push('front photo: shoulders, hips or feet not clearly visible');
  const pairs = [[G.L_SH, G.R_SH], [G.L_HIP, G.R_HIP], [G.L_AN, G.R_AN]];
  if (pairs.some(([a, b]) => Math.max(s.vis[a], s.vis[b]) < 0.3)) out.push('side photo: shoulders, hips or feet not clearly visible');
  const fw = Math.abs(f.kp[G.L_SH][0] - f.kp[G.R_SH][0]);
  const sw = Math.abs(s.kp[G.L_SH][0] - s.kp[G.R_SH][0]);
  if (sw > 0.5 * fw) out.push('side photo is not a true side view: turn 90 degrees');
  if ([[G.L_WR, G.L_HIP], [G.R_WR, G.R_HIP]].some(([wr, hip]) => Math.abs(f.kp[wr][0] - f.kp[hip][0]) < 0.25 * fw)) {
    out.push('front photo: arms touch the body, hold them 20-45 degrees out');
  }
  const frac = (d: Detection) => new G.View(d.mask, d.kp).pxHeight / d.mask.h;
  const ff = frac(f), sf = frac(s);
  if (Math.abs(ff - sf) / ff > 0.05) out.push('person looks a different size in the two photos: keep the same spot and distance');
  return out;
}

/** Live pose check for auto-capture, from a quick MoveNet pass on a small preview frame (MediaPipe numbering).
 * Returns what still needs fixing; empty means ready to capture. Thresholds are starting points, not tuned. */
export function poseCheck(kp: number[][], vis: number[], w: number, h: number, which: 'front' | 'side'): string[] {
  const tips: string[] = [];
  const v = (i: number) => vis[i] > 0.3;
  const both = (a: number, b: number) => (which === 'front' ? v(a) && v(b) : v(a) || v(b));
  if (!v(0) || !both(G.L_SH, G.R_SH) || !both(G.L_HIP, G.R_HIP) || !both(G.L_AN, G.R_AN)) return ['Whole body in the frame, head to feet'];
  const ank = (a: number, b: number) => (v(a) && v(b) ? Math.max(kp[a][1], kp[b][1]) : v(a) ? kp[a][1] : kp[b][1]);
  const noseY = kp[0][1], footY = ank(G.L_AN, G.R_AN);
  if (noseY < 0.07 * h) tips.push('Head too close to the top edge');
  if (footY > 0.95 * h) tips.push('Feet too close to the bottom edge');
  const fill = (footY - noseY) / h;
  if (fill < 0.55) tips.push('Too far: step closer');
  else if (fill > 0.8) tips.push('Too close: step back');
  const cx = (kp[G.L_HIP][0] + kp[G.R_HIP][0]) / 2;
  if (cx < 0.3 * w || cx > 0.7 * w) tips.push('Stand in the middle of the frame');
  const torso = Math.abs((kp[G.L_HIP][1] + kp[G.R_HIP][1]) / 2 - (kp[G.L_SH][1] + kp[G.R_SH][1]) / 2);
  const shW = Math.abs(kp[G.L_SH][0] - kp[G.R_SH][0]);
  if (which === 'front') {
    if (shW < 0.45 * torso) tips.push('Face the camera');
    else {
      const ang = (sh: number, wr: number) => Math.abs((Math.atan2(kp[wr][0] - kp[sh][0], kp[wr][1] - kp[sh][1]) * 180) / Math.PI);
      const a = [ang(G.L_SH, G.L_WR), ang(G.R_SH, G.R_WR)];
      if (!v(G.L_WR) || !v(G.R_WR)) tips.push('Both hands visible, away from the body');
      else if (a.some(x => x < 15)) tips.push('Arms out a little more (A-pose)');
      else if (a.some(x => x > 50)) tips.push('Arms lower (A-pose, about 30 degrees)');
    }
  } else if (shW > 0.35 * torso) tips.push('Turn sideways (90 degrees)');
  return tips;
}

export function measureViews(front: G.View, side: G.View, heightCm: number, sex: Sex, weightKg: number | null,
  heightMeasured = true, calibration: Calibration = {}): MeasureResult {
  const levels = P.sex[sex].levels;
  const {out: img, notes, lines} = G.measure(front, side, heightCm, levels, GIRTH_FACTORS);
  const h = heightCm, w = weightKg || null;
  const flags: Record<string, string[]> = {};
  const info: Record<string, string> = {};
  const body: Record<string, number> = {height: h};
  img.shoulder = img.shoulder_joints * SHOULDER_FACTOR;
  img.sleeve = img.sleeve * SLEEVE_FACTOR;
  for (const name of ['chest', 'waist', 'hip', 'thigh', 'shoulder', 'sleeve', 'inseam']) {
    const [pv, ps] = prior(sex, name, h, w);
    if (name in img) {
      body[name] = blend(img[name], IMAGE_SIGMA[name], pv, ps);
      if (Math.abs(img[name] - pv) > 2.5 * Math.hypot(IMAGE_SIGMA[name], ps)) {
        (flags[name] ||= []).push(`photo (${img[name].toFixed(1)}) and body-size estimate (${pv.toFixed(1)}) disagree`);
      }
      info[name] = 'photo + height/weight estimate';
    } else {
      body[name] = pv;
      (flags[name] ||= []).push('not measured from photo; estimated from height/weight');
    }
  }
  for (const name of ['neck', 'wrist', 'bicep', 'ankle']) {
    body[name] = prior(sex, name, h, w)[0];
    info[name] = 'estimated from height/weight (no photo method yet)';
  }
  body.armhole = ARMHOLE_RATIO * body.chest;
  info.armhole = 'placeholder rule from chest';
  for (const k of KAMEEZ) body[k] = img[k];
  body.kameez_length = img.kameez_to_knee;
  if ('waist_below_shoulder' in img) body.shalwar_length = img.kameez_to_ankle - img.waist_below_shoulder;

  const cal = calibration[sex] || {};
  for (const [k, [slope, icpt]] of Object.entries(cal)) if (k in body) body[k] = slope * body[k] + icpt;
  if (!Object.keys(cal).length) notes.push('no local calibration loaded: numbers are uncalibrated defaults');
  if (!heightMeasured) notes.push('height is self-reported: every measurement scales with it');
  if (!w) notes.push('no weight given: girth estimates are less accurate');

  const measurements: Record<string, MeasureValue> = {};
  for (const [k, [tier, target, conf]] of Object.entries(SPEC)) {
    if (!(k in body)) continue;
    const f = flags[k] || [];
    const check = ALWAYS_FLAG.has(k) || f.length > 0;
    measurements[k] = {cm: r1(body[k]), in: r1(body[k] / 2.54), tier, target_mae_cm: target,
      confidence: check ? 'low' : conf, check, source: info[k] || 'photo', notes: f};
  }
  for (const k of KAMEEZ) measurements[k] = {cm: r1(body[k]), in: r1(body[k] / 2.54)};
  const image_raw: Record<string, number> = {};
  for (const [k, v] of Object.entries(img)) image_raw[k] = Math.round(v * 100) / 100;
  const body_cm: Record<string, number> = {};
  for (const [k, v] of Object.entries(body)) body_cm[k] = r1(v);
  return {measurements, notes, image_raw, body_cm, lines};
}

// ---------- ease and style (layer 2 and 3) ----------
export const EASE: Record<Sex, Record<string, Record<string, number>>> = {
  female: {fitted: {chest: 6, waist: 6, hip: 7, bicep: 3, neck: 2}, regular: {chest: 10, waist: 10, hip: 10, bicep: 5, neck: 2}, loose: {chest: 15, waist: 15, hip: 15, bicep: 7, neck: 2}},
  male: {slim: {chest: 9, waist: 9, hip: 9, bicep: 4, neck: 2}, regular: {chest: 13, waist: 13, hip: 13, bicep: 6, neck: 2}, loose: {chest: 18, waist: 18, hip: 18, bicep: 8, neck: 2}},
};
export const PAINCHA: Record<string, number> = {churidar: 20, plain: 27, patiala: 38};

export function garment(body: Record<string, number>, sex: Sex, fit = 'regular', hem = 'kameez_to_knee', paincha = 'plain') {
  const table = EASE[sex];
  const e = table[fit] || table.regular;
  const g: Record<string, number> = {};
  for (const [k, v] of Object.entries(e)) if (k in body) g[k] = r1(body[k] + v);
  if (hem in body) g.kameez_length = r1(body[hem]);
  for (const k of ['shoulder', 'sleeve', 'armhole', 'shalwar_length']) if (k in body) g[k] = r1(body[k]);
  if ('wrist' in body) g.cuff = r1(body.wrist + 4);
  g.paincha = PAINCHA[paincha] ?? PAINCHA.plain;
  return {fit: fit in table ? fit : 'regular', hem, paincha_style: paincha, cm: g};
}

// ---------- size allocation ----------
export type SizeChart = {name: string; title: string; note: string; primary: string; weights: Record<string, number>;
  special_if_outside_cm: number; sizes: {name: string; body: Record<string, number[]>}[]};
export const CHARTS: SizeChart[] = [menChart, womenChart, trouserChart, jacketChart] as SizeChart[];
export type Allocation = {size: string; nearest: string; special: boolean; primary: string; fit_notes: string[]; diff_cm: Record<string, number>; chart: string};

export function allocate(body: Record<string, number>, chart: SizeChart): Allocation {
  let best: [number, string, Record<string, number>] | null = null;
  for (const size of chart.sizes) {
    const perKey: Record<string, number> = {};
    let score = 0;
    for (const [key, [lo, hi]] of Object.entries(size.body)) {
      if (!(key in body)) continue;
      const v = body[key];
      const d = v < lo ? lo - v : v > hi ? v - hi : 0;
      perKey[key] = d === 0 ? 0 : r1(v > hi ? d : -d);
      score += (chart.weights[key] ?? 1) * d;
    }
    if (best === null || score < best[0]) best = [score, size.name, perKey];
  }
  const [, name, perKey] = best!;
  const tol = chart.special_if_outside_cm ?? 4;
  const special = Object.values(perKey).some(v => Math.abs(v) > tol);
  const fit: string[] = [];
  for (const [key, d] of Object.entries(perKey)) {
    if (d > 0) fit.push(`${key} ${d} cm above size ${name}`);
    else if (d < 0) fit.push(`${key} ${-d} cm below size ${name}`);
  }
  return {size: special ? 'special' : name, nearest: name, special, primary: chart.primary, fit_notes: fit, diff_cm: perKey, chart: chart.name};
}
