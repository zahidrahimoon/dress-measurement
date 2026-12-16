/**
 * Person mask + keypoints -> body dimensions in cm. Line-by-line port of poc/dressmeasure/geometry.py.
 * Keypoints use MediaPipe's 33-point numbering (pixel x, y).
 */
import {pyRound} from './image';
import {Mask} from './morph';

export const L_SH = 11, R_SH = 12, L_EL = 13, R_EL = 14, L_WR = 15, R_WR = 16;
export const L_HIP = 23, R_HIP = 24, L_KN = 25, R_KN = 26, L_AN = 27, R_AN = 28;

export class View {
  top: number;
  bottom: number;
  constructor(public mask: Mask, public kp: number[][]) {
    let top = -1, bottom = -1;
    for (let y = 0; y < mask.h; y++) {
      let s = 0;
      for (let x = 0; x < mask.w; x++) s += mask.data[y * mask.w + x];
      if (s > 2) { if (top < 0) top = y; bottom = y; }
    }
    if (top < 0) throw new Error('empty person mask');
    this.top = top;
    this.bottom = bottom;
  }
  get pxHeight() { return this.bottom - this.top + 1; }
  y(a: number, b: number) { return (this.kp[a][1] + this.kp[b][1]) / 2; }
  x(a: number, b: number) { return (this.kp[a][0] + this.kp[b][0]) / 2; }
  at(x: number, y: number) { return this.mask.data[y * this.mask.w + x]; }
}

export function ellipsePerimeter(a: number, b: number) {
  const h = ((a - b) / (a + b)) ** 2;
  return Math.PI * (a + b) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
}

export type Run = [number, number];

export function runAt(m: Mask, yIn: number, xIn: number): Run | null {
  const y = pyRound(yIn);
  if (y < 0 || y >= m.h) return null;
  const row = m.data.subarray(y * m.w, (y + 1) * m.w);
  const rx = pyRound(xIn);
  let x: number;
  if (rx >= 0 && rx < m.w && row[rx]) x = rx;
  else {
    let best = -1, bd = Infinity;
    for (let i = 0; i < m.w; i++) if (row[i] && Math.abs(i - xIn) < bd) { bd = Math.abs(i - xIn); best = i; }
    if (best < 0) return null;
    x = best;
  }
  let left = x, right = x;
  while (left > 0 && row[left - 1]) left--;
  while (right < m.w - 1 && row[right + 1]) right++;
  return [left, right];
}

function polyX(points: number[][], y: number): number | null {
  for (let i = 0; i + 1 < points.length; i++) {
    const [x0, y0] = points[i], [x1, y1] = points[i + 1];
    if (Math.min(y0, y1) <= y && y <= Math.max(y0, y1) && y1 !== y0) return x0 + ((x1 - x0) * (y - y0)) / (y1 - y0);
  }
  return null;
}

/** [left, right, leftClipped, rightClipped] */
export type Span = [number, number, boolean, boolean];

export function torsoSpan(v: View, y: number): Span | null {
  const cx = v.x(L_HIP, R_HIP);
  const r = runAt(v.mask, y, cx);
  if (!r) return null;
  let [left, right] = r;
  let cl = false, cr = false;
  for (const arm of [[L_SH, L_EL, L_WR], [R_SH, R_EL, R_WR]]) {
    const ax = polyX(arm.map(i => v.kp[i]), y);
    if (ax === null) continue;
    if (ax < cx && left < ax) { left = Math.trunc(ax); cl = true; }
    if (ax > cx && right > ax) { right = Math.trunc(ax); cr = true; }
  }
  return [left, right, cl, cr];
}

export function torsoWidth(v: View, y: number): [number | null, boolean] {
  const s = torsoSpan(v, y);
  return s ? [s[1] - s[0] + 1, s[2] || s[3]] : [null, false];
}

export function armHalfWidth(v: View, arm: number[], yFrom: number): number | null {
  const pts = arm.map(i => v.kp[i]);
  const cx = v.x(L_HIP, R_HIP);
  for (let y = Math.trunc(yFrom); y < Math.trunc(v.kp[arm[2]][1]); y++) {
    const ax = polyX(pts, y);
    if (ax === null) continue;
    const ra = runAt(v.mask, y, ax), rt = runAt(v.mask, y, cx);
    if (ra && rt && (ra[0] !== rt[0] || ra[1] !== rt[1])) return (ra[1] - ra[0] + 1) / 2;
  }
  return null;
}

export function chestSpan(v: View, y: number, halfArms: (number | null)[]): Span | null {
  const sp = torsoSpan(v, y);
  if (!sp) return null;
  let [left, right] = sp;
  const [, , cl, cr] = sp;
  if (cl && halfArms[0]) left += halfArms[0];
  if (cr && halfArms[1]) right -= halfArms[1];
  return [left, right, cl && !halfArms[0], cr && !halfArms[1]];
}

function median(a: number[]) {
  const s = [...a].sort((p, q) => p - q);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export function band(fn: (y: number) => number | null | undefined, y0: number, half: number): number | null {
  const vals: number[] = [];
  for (let y = Math.trunc(y0 - half); y <= Math.trunc(y0 + half); y++) {
    const v = fn(y);
    if (v) vals.push(v);
  }
  return vals.length ? median(vals) : null;
}

export function levelY(v: View, frac: number) {
  const ys = v.y(L_SH, R_SH), yh = v.y(L_HIP, R_HIP);
  return ys + frac * (yh - ys);
}

export function crotchY(v: View): number | null {
  const cx = pyRound(v.x(L_HIP, R_HIP));
  for (let y = Math.trunc(v.y(L_HIP, R_HIP)); y < v.bottom; y++) {
    if (!v.at(cx - 1, y) && !v.at(cx, y) && !v.at(cx + 1, y)) return y;
  }
  return null;
}

function segLen(kp: number[][], idx: number[]) {
  let s = 0;
  for (let i = 0; i + 1 < idx.length; i++) s += Math.hypot(kp[idx[i]][0] - kp[idx[i + 1]][0], kp[idx[i]][1] - kp[idx[i + 1]][1]);
  return s;
}

/** numpy.arange(start, stop): start, start+1, ... while < stop */
function arange(start: number, stop: number) {
  const n = Math.max(0, Math.ceil(stop - start));
  return Array.from({length: n}, (_, i) => start + i);
}

export type Lines = Record<string, [number, number, number]>;
export type Raw = Record<string, number>;

export function measure(front: View, side: View, heightCm: number, levels: Record<string, number>, factors: Record<string, number>) {
  const fs = heightCm / front.pxHeight;
  const ss = heightCm / side.pxHeight;
  const H = front.pxHeight;
  const out: Raw = {};
  const notes: string[] = [];
  const lines: Lines = {};

  out.height_check = front.pxHeight * fs;
  out.side_height_ratio = side.pxHeight / front.pxHeight;
  out.shoulder_joints = Math.hypot(front.kp[L_SH][0] - front.kp[R_SH][0], front.kp[L_SH][1] - front.kp[R_SH][1]) * fs;
  const arms = [segLen(front.kp, [L_SH, L_EL, L_WR]), segLen(front.kp, [R_SH, R_EL, R_WR])];
  out.sleeve = ((arms[0] + arms[1]) / 2) * fs;
  if (Math.abs(arms[0] - arms[1]) / Math.max(...arms) > 0.12) notes.push('left/right arm lengths differ >12%: check pose');
  const ySh = front.y(L_SH, R_SH);
  const floor = front.bottom;
  out.kameez_to_hip = (front.y(L_HIP, R_HIP) - ySh) * fs;
  out.kameez_to_knee = (front.y(L_KN, R_KN) - ySh) * fs;
  out.kameez_to_ankle = (front.y(L_AN, R_AN) - ySh) * fs;
  const cy = crotchY(front);
  if (cy !== null) out.inseam = (floor - cy) * fs;
  else notes.push('no gap between legs found: inseam not measured (stand with feet apart)');

  const girth = (name: string, yFrontIn: number, ySideIn: number, pick: 'arm_corrected' | 'min' | 'max') => {
    let yFront = yFrontIn, ySide = ySideIn;
    const half = 0.01 * H;
    if (pick === 'min' || pick === 'max') {
      const win = pick === 'min' ? 0.04 : 0.03;
      const ws: [number, number][] = [];
      for (const y of arange(yFront - win * H, yFront + win * H)) {
        const [w, c] = torsoWidth(front, y);
        if (w && !c) ws.push([w, y]);
      }
      let yBest = yFront;
      if (ws.length) {
        // tuple order like Python min()/max(): by width, then by row
        const cmp = (p: [number, number], q: [number, number]) => p[0] - q[0] || p[1] - q[1];
        ws.sort(cmp);
        yBest = (pick === 'min' ? ws[0] : ws[ws.length - 1])[1];
      }
      ySide = ySide + (yBest - yFront) * (side.pxHeight / front.pxHeight);
      yFront = yBest;
    }
    const yW = yFront;
    let span = (y: number) => torsoSpan(front, y);
    if (pick === 'arm_corrected') {
      const ha = [armHalfWidth(front, [L_SH, L_EL, L_WR], yFront), armHalfWidth(front, [R_SH, R_EL, R_WR], yFront)];
      span = (y: number) => chestSpan(front, y, ha);
    }
    const w = band(y => { const sp = span(y); return sp && sp[1] - sp[0] + 1; }, yW, half);
    const sp = span(yW);
    const clipped = !!(sp && (sp[2] || sp[3]));
    const scx = side.x(L_HIP, R_HIP);
    const d = band(y => { const r = runAt(side.mask, y, scx); return r && r[1] - r[0] + 1; }, ySide, half);
    if (!w || !d) { notes.push(`${name}: could not read width/depth`); return; }
    out[`${name}_width`] = w * fs;
    out[`${name}_depth`] = d * ss;
    out[`${name}_below_shoulder`] = (yFront - ySh) * fs;
    if (sp) lines[name] = [yW, sp[0], sp[1]];
    out[name] = ellipsePerimeter((w * fs) / 2, (d * ss) / 2) * factors[name];
    if (clipped) notes.push(`${name}: arms touch the body, width clipped (raise arms to A-pose)`);
  };
  girth('chest', levelY(front, levels.chest), levelY(side, levels.chest), 'arm_corrected');
  girth('waist', levelY(front, levels.waist), levelY(side, levels.waist), 'min');
  girth('hip', levelY(front, levels.hip), levelY(side, levels.hip), 'max');

  if (cy !== null) {
    const y = cy + 0.02 * H;
    const lx = front.kp[L_KN][0] * 0.3 + front.x(L_HIP, L_HIP) * 0.7;
    const r = runAt(front.mask, y, lx);
    const ys = side.top + ((y - front.top) * side.pxHeight) / front.pxHeight;
    const rs = runAt(side.mask, ys, side.x(L_KN, R_KN));
    if (r && rs) out.thigh = ellipsePerimeter(((r[1] - r[0] + 1) * fs) / 2, ((rs[1] - rs[0] + 1) * ss) / 2) * factors.thigh;
    lines.crotch = [cy, front.x(L_HIP, R_HIP) - 0.05 * H, front.x(L_HIP, R_HIP) + 0.05 * H];
  }
  return {out, notes, lines};
}
