/** On-device measuring core: same checks as poc/tests/test_geometry.py and test_station.py. */
import * as G from '../src/measure/geometry';
import {dilate, erode, fillHoles, label, Mask} from '../src/measure/morph';
import {allocate, CHARTS, garment, measureViews, poseCheck, SPEC} from '../src/measure/pipeline';
import {resizeRGB, rotate, squareCrop, pyRound} from '../src/measure/image';
import {kmeans} from '../src/measure/perception';

const H_CM = 170, TOP = 100, BOTTOM = 899, CM = H_CM / 800, CROTCH = 560;

function canvas(): Mask {
  return {w: 1000, h: 1000, data: new Uint8Array(1000 * 1000)};
}
function rect(m: Mask, x0: number, y0: number, x1: number, y1: number) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) m.data[y * m.w + x] = 1;
}
function line(m: Mask, a: number[], b: number[], width: number) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  for (let t = 0; t <= len; t += 0.5) {
    const x = a[0] + ((b[0] - a[0]) * t) / len, y = a[1] + ((b[1] - a[1]) * t) / len;
    for (let dy = -width / 2; dy <= width / 2; dy++) for (let dx = -width / 2; dx <= width / 2; dx++) m.data[Math.round(y + dy) * m.w + Math.round(x + dx)] = 1;
  }
}
function kpFront() {
  const kp = Array.from({length: 33}, () => [0, 0]);
  kp[G.L_SH] = [405, 250]; kp[G.R_SH] = [595, 250];
  kp[G.L_EL] = [330, 380]; kp[G.R_EL] = [670, 380];
  kp[G.L_WR] = [280, 500]; kp[G.R_WR] = [720, 500];
  kp[G.L_HIP] = [450, 500]; kp[G.R_HIP] = [550, 500];
  kp[G.L_KN] = [450, 700]; kp[G.R_KN] = [550, 700];
  kp[G.L_AN] = [450, 870]; kp[G.R_AN] = [550, 870];
  return kp;
}
function frontView() {
  const m = canvas();
  rect(m, 470, 100, 530, 220); // head
  rect(m, 400, 220, 599, CROTCH);
  rect(m, 400, CROTCH, 495, BOTTOM);
  rect(m, 505, CROTCH, 599, BOTTOM);
  const k = kpFront();
  for (const [a, b] of [[G.L_SH, G.L_EL], [G.L_EL, G.L_WR], [G.R_SH, G.R_EL], [G.R_EL, G.R_WR]]) line(m, k[a], k[b], 30);
  return new G.View(m, k);
}
function sideView() {
  const m = canvas();
  rect(m, 470, 100, 530, 220);
  rect(m, 440, 220, 559, BOTTOM);
  return new G.View(m, kpFront().map(p => [500, p[1]]));
}

describe('geometry on a synthetic body', () => {
  test('ellipse of a circle', () => expect(G.ellipsePerimeter(10, 10)).toBeCloseTo(2 * Math.PI * 10, 9));
  test('extent', () => {
    const v = frontView();
    expect([v.top, v.bottom]).toEqual([TOP, BOTTOM]);
  });
  test('widths, depths and girths', () => {
    const {out} = G.measure(frontView(), sideView(), H_CM, {chest: 0.3, waist: 0.6, hip: 0.9}, {chest: 1, waist: 1, hip: 1, thigh: 1});
    const w = 200 * CM, d = 120 * CM;
    for (const k of ['chest', 'waist', 'hip']) {
      expect(Math.abs(out[`${k}_width`] - w)).toBeLessThan(0.5);
      expect(Math.abs(out[`${k}_depth`] - d)).toBeLessThan(0.5);
      expect(Math.abs(out[k] - G.ellipsePerimeter(w / 2, d / 2))).toBeLessThan(1);
    }
  });
  test('lengths', () => {
    const {out} = G.measure(frontView(), sideView(), H_CM, {chest: 0.3, waist: 0.6, hip: 0.9}, {chest: 1, waist: 1, hip: 1, thigh: 1});
    expect(Math.abs(out.inseam - (BOTTOM - CROTCH) * CM)).toBeLessThan(0.5);
    expect(out.kameez_to_knee).toBeCloseTo((700 - 250) * CM, 1);
    const arm = Math.hypot(75, 130) + Math.hypot(50, 120);
    expect(out.sleeve).toBeCloseTo(arm * CM, 1);
  });
  test('pipeline gives all 15 measurements, neck and armhole flagged', () => {
    const r = measureViews(frontView(), sideView(), H_CM, 'male', 70);
    for (const k of Object.keys(SPEC)) expect(r.measurements[k]).toBeDefined();
    expect(r.measurements.neck.check && r.measurements.armhole.check).toBe(true);
    expect(r.measurements.neck.cm).toBeGreaterThan(30);
    expect(r.measurements.height.cm).toBe(H_CM);
  });
});

describe('morphology (scipy semantics)', () => {
  const dot = (): Mask => { const m = {w: 9, h: 9, data: new Uint8Array(81)}; m.data[4 * 9 + 4] = 1; return m; };
  test('dilation by 2 is a diamond of 13 pixels', () => {
    expect(dilate(dot(), 2).data.reduce((a, b) => a + b, 0)).toBe(13);
  });
  test('erosion treats outside as background', () => {
    const full = {w: 5, h: 5, data: new Uint8Array(25).fill(1)};
    expect(erode(full, 1).data.reduce((a, b) => a + b, 0)).toBe(9);
  });
  test('labels and hole filling', () => {
    const m = {w: 7, h: 7, data: new Uint8Array(49)};
    for (let i = 1; i < 6; i++) { m.data[1 * 7 + i] = m.data[5 * 7 + i] = m.data[i * 7 + 1] = m.data[i * 7 + 5] = 1; }
    m.data[0] = 1;
    expect(label(m).sizes.sort()).toEqual([1, 16]);
    expect(fillHoles(m).data[3 * 7 + 3]).toBe(1);
  });
});

describe('image helpers', () => {
  test('python rounding', () => expect([pyRound(0.5), pyRound(1.5), pyRound(2.5), pyRound(-0.5)]).toEqual([0, 2, 2, 0]));
  test('square crop pads white', () => {
    const img = {w: 2, h: 2, data: new Uint8Array(12)};
    const {crop, x0} = squareCrop(img, 1, 1, 4);
    expect(x0).toBe(-1);
    expect(crop.data[0]).toBe(255);
    expect(crop.data[(1 * 4 + 1) * 3]).toBe(0);
  });
  test('resize keeps a flat colour', () => {
    const img = {w: 10, h: 6, data: new Uint8Array(180).fill(77)};
    expect(new Set(resizeRGB(img, 4, 3).data)).toEqual(new Set([77]));
  });
  test('rotate 90 moves the top-left pixel to the top-right', () => {
    const img = {w: 2, h: 1, data: Uint8Array.from([9, 9, 9, 0, 0, 0])};
    const r = rotate(img, 90);
    expect([r.w, r.h, r.data[0]]).toEqual([1, 2, 9]);
  });
  test('kmeans finds two colour groups', () => {
    const x = Float32Array.from([0, 0, 0, 1, 1, 1, 250, 250, 250, 251, 251, 251]);
    const c = kmeans(x, 2);
    expect(Math.round(c[0])).toBe(1);
    expect(Math.round(c[3])).toBe(251);
  });
});

describe('sizing and ease', () => {
  const men = CHARTS.find(c => c.name === 'men_kameez_example')!;
  test('inside a range', () => expect(allocate({chest: 96, waist: 82, hip: 98, neck: 39}, men).size).toBe('M'));
  test('between sizes prefers chest', () => {
    const a = allocate({chest: 104, waist: 84, hip: 100, neck: 40}, men);
    expect(a.size).toBe('L');
    expect(a.fit_notes.some(n => n.includes('waist'))).toBe(true);
  });
  test('far outside is special', () => {
    const a = allocate({chest: 140, waist: 130, hip: 140, neck: 50}, men);
    expect([a.size, a.nearest]).toEqual(['special', '3XL']);
  });
  test('ease adds to girths', () => {
    const g = garment({chest: 100, waist: 85, wrist: 17, kameez_to_knee: 90}, 'male', 'regular');
    expect(g.cm.chest).toBe(113);
    expect(g.cm.cuff).toBe(21);
    expect(g.cm.kameez_length).toBe(90);
  });
});

describe('live pose check (auto-capture)', () => {
  // standing person in a 720x1280 portrait frame, MediaPipe numbering
  const base = () => {
    const kp = Array.from({length: 33}, () => [0, 0]);
    const vis = new Array(33).fill(0);
    const set = (i: number, x: number, y: number) => { kp[i] = [x, y]; vis[i] = 0.9; };
    set(0, 360, 200);
    set(G.L_SH, 460, 300); set(G.R_SH, 260, 300);
    set(G.L_HIP, 400, 620); set(G.R_HIP, 320, 620);
    set(G.L_AN, 400, 1100); set(G.R_AN, 320, 1100);
    set(G.L_WR, 460 + 160, 300 + 330); set(G.R_WR, 260 - 160, 300 + 330); // arms about 26 degrees out
    return {kp, vis, set};
  };
  test('good A-pose passes', () => {
    const {kp, vis} = base();
    expect(poseCheck(kp, vis, 720, 1280, 'front')).toEqual([]);
  });
  test('arms down, too far, feet missing', () => {
    let b = base();
    b.set(G.L_WR, 465, 640); b.set(G.R_WR, 255, 640);
    expect(poseCheck(b.kp, b.vis, 720, 1280, 'front')).toEqual(['Arms out a little more (A-pose)']);
    b = base();
    b.vis[G.L_AN] = 0.1;
    expect(poseCheck(b.kp, b.vis, 720, 1280, 'front')).toEqual(['Whole body in the frame, head to feet']);
    b = base();
    const small = b.kp.map(([x, y]) => [360 + (x - 360) * 0.6, 640 + (y - 640) * 0.6]);
    expect(poseCheck(small, b.vis, 720, 1280, 'front')).toContain('Too far: step closer');
  });
  test('side view needs a 90 degree turn', () => {
    const b = base();
    expect(poseCheck(b.kp, b.vis, 720, 1280, 'side')).toEqual(['Turn sideways (90 degrees)']);
    b.set(G.L_SH, 365, 300); b.set(G.R_SH, 355, 300);
    expect(poseCheck(b.kp, b.vis, 720, 1280, 'side')).toEqual([]);
  });
});
