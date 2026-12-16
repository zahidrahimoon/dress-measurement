/**
 * Person mask + keypoints, ported from poc/dressmeasure/perception.py.
 * The two TFLite models are passed in as functions so this file stays pure (testable in Jest):
 *   movenet(uint8 256x256x3) -> Float32Array 17x3 (y, x, score in [0,1])
 *   deeplab(float32 257x257x3 in [-1,1]) -> Float32Array 257x257x21 logits
 * Keypoints come back in MediaPipe's 33-point numbering, like the Python version.
 */
import {Gray, RGB, resizeGray, resizeRGB, squareCrop} from './image';
import {Mask, closing, dilate, fillHoles, label, opening} from './morph';

export type Models = {
  movenet: (input: Uint8Array) => Float32Array | Promise<Float32Array>;
  deeplab: (input: Float32Array) => Float32Array | Promise<Float32Array>;
};
export type Detection = {mask: Mask; kp: number[][]; vis: number[]; people: number};

const PERSON = 15;
const PRIOR_RATIO = 2.25;
const COCO_TO_MP: [number, number][] = [[0, 0], [5, 11], [6, 12], [7, 13], [8, 14], [9, 15], [10, 16], [11, 23], [12, 24], [13, 25], [14, 26], [15, 27], [16, 28]];

export async function runMovenet(crop: RGB, models: Models): Promise<{kp: number[][]; sc: number[]}> {
  const x = resizeRGB(crop, 256, 256);
  const k = await models.movenet(x.data);
  const s = crop.w;
  const kp: number[][] = [], sc: number[] = [];
  for (let i = 0; i < 17; i++) {
    kp.push([k[i * 3 + 1] * s, k[i * 3] * s]);
    sc.push(k[i * 3 + 2]);
  }
  return {kp, sc};
}

/** Person probability on the 257x257 model grid. */
export async function deeplabProb(crop: RGB, models: Models): Promise<Gray> {
  const x = resizeRGB(crop, 257, 257);
  const inp = new Float32Array(x.data.length);
  for (let i = 0; i < inp.length; i++) inp[i] = x.data[i] / 127.5 - 1;
  const logits = await models.deeplab(inp);
  const n = 257 * 257;
  const p = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const o = i * 21;
    let mx = -Infinity;
    for (let c = 0; c < 21; c++) if (logits[o + c] > mx) mx = logits[o + c];
    let sum = 0;
    for (let c = 0; c < 21; c++) sum += Math.exp(logits[o + c] - mx);
    p[i] = Math.exp(logits[o + PERSON] - mx) / sum;
  }
  return {w: 257, h: 257, data: p};
}

/** Upsample the 257x257 probability to the crop size and threshold at 0.5. */
export function probToMask(p: Gray, size: number): Mask {
  const up = resizeGray(p, size, size);
  const data = new Uint8Array(size * size);
  for (let i = 0; i < data.length; i++) data[i] = up.data[i] > 0.5 ? 1 : 0;
  return {w: size, h: size, data};
}

/** Thick lines along the limbs (no end caps, like Pillow's wide lines) and a torso quad shrunk 15%. */
export function skeleton(w: number, h: number, kp: number[][], vis: number[], width: number): Mask {
  const data = new Uint8Array(w * h);
  const half = Math.max(2, Math.trunc(width)) / 2;
  const seg = (a: number[], b: number[]) => {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const len2 = dx * dx + dy * dy;
    const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0]) - half)), x1 = Math.min(w - 1, Math.ceil(Math.max(a[0], b[0]) + half));
    const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1]) - half)), y1 = Math.min(h - 1, Math.ceil(Math.max(a[1], b[1]) + half));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const px = x - a[0], py = y - a[1];
        const t = len2 ? (px * dx + py * dy) / len2 : 0;
        if (t < 0 || t > 1) continue;
        const ex = px - t * dx, ey = py - t * dy;
        if (ex * ex + ey * ey <= half * half) data[y * w + x] = 1;
      }
    }
  };
  const limbs = [[5, 7], [7, 9], [6, 8], [8, 10], [11, 13], [13, 15], [12, 14], [14, 16], [5, 6], [11, 12]];
  for (const [a, b] of limbs) if (vis[a] > 0.2 && vis[b] > 0.2) seg(kp[a], kp[b]);
  if (Math.min(vis[0], vis[5], vis[6]) > 0.2) seg(kp[0], [(kp[5][0] + kp[6][0]) / 2, (kp[5][1] + kp[6][1]) / 2]);
  if (Math.min(vis[5], vis[6], vis[11], vis[12]) > 0.2) {
    const quad = [kp[5], kp[6], kp[12], kp[11]];
    const c = [(quad[0][0] + quad[1][0] + quad[2][0] + quad[3][0]) / 4, (quad[0][1] + quad[1][1] + quad[2][1] + quad[3][1]) / 4];
    const q = quad.map(p => [c[0] + 0.85 * (p[0] - c[0]), c[1] + 0.85 * (p[1] - c[1])]);
    const ys = q.map(p => p[1]);
    for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(h - 1, Math.ceil(Math.max(...ys))); y++) {
      const xs: number[] = [];
      for (let i = 0; i < 4; i++) {
        const a = q[i], b = q[(i + 1) % 4];
        if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) xs.push(a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1]));
      }
      xs.sort((u, v) => u - v);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        for (let x = Math.max(0, Math.ceil(xs[i])); x <= Math.min(w - 1, Math.floor(xs[i + 1])); x++) data[y * w + x] = 1;
      }
    }
  }
  return {w, h, data};
}

/** Every step-th sample (deterministic; same as Python _subsample). */
function subsample(px: Float32Array, n = 20000): Float32Array {
  const count = px.length / 3;
  const step = Math.max(1, Math.ceil(count / n));
  const m = Math.ceil(count / step);
  const out = new Float32Array(m * 3);
  for (let i = 0, j = 0; i < count; i += step, j++) out.set(px.subarray(i * 3, i * 3 + 3), j * 3);
  return out;
}

/** k-means on RGB rows; initial centres spread evenly in brightness order (same as Python). */
export function kmeans(x: Float32Array, k: number, iters = 8): Float64Array {
  const n = x.length / 3;
  const order = Array.from({length: n}, (_, i) => i);
  const bright = (i: number) => x[i * 3] + x[i * 3 + 1] + x[i * 3 + 2];
  order.sort((a, b) => bright(a) - bright(b) || a - b);
  const c = new Float64Array(k * 3);
  const step = k > 1 ? (n - 1) / (k - 1) : 0; // np.linspace(0, n-1, k): j*step, last element exact
  for (let j = 0; j < k; j++) {
    const idx = order[Math.trunc(j === k - 1 ? n - 1 : j * step)];
    c[j * 3] = x[idx * 3]; c[j * 3 + 1] = x[idx * 3 + 1]; c[j * 3 + 2] = x[idx * 3 + 2];
  }
  const lab = new Int32Array(n);
  for (let it = 0; it < iters; it++) {
    for (let i = 0; i < n; i++) {
      let best = 0, bd = Infinity;
      for (let j = 0; j < k; j++) {
        const d0 = x[i * 3] - c[j * 3], d1 = x[i * 3 + 1] - c[j * 3 + 1], d2 = x[i * 3 + 2] - c[j * 3 + 2];
        const d = d0 * d0 + d1 * d1 + d2 * d2;
        if (d < bd) { bd = d; best = j; }
      }
      lab[i] = best;
    }
    const sum = new Float64Array(k * 3), cnt = new Int32Array(k);
    for (let i = 0; i < n; i++) {
      const j = lab[i];
      cnt[j]++;
      sum[j * 3] += x[i * 3]; sum[j * 3 + 1] += x[i * 3 + 1]; sum[j * 3 + 2] += x[i * 3 + 2];
    }
    for (let j = 0; j < k; j++) if (cnt[j]) for (let ch = 0; ch < 3; ch++) c[j * 3 + ch] = sum[j * 3 + ch] / cnt[j];
  }
  return c;
}

function minDist(c: Float64Array, r: number, g: number, b: number): number {
  let bd = Infinity;
  for (let j = 0; j < c.length / 3; j++) {
    const d0 = r - c[j * 3], d1 = g - c[j * 3 + 1], d2 = b - c[j * 3 + 2];
    const d = d0 * d0 + d1 * d1 + d2 * d2;
    if (d < bd) bd = d;
  }
  return bd;
}

/** GrabCut-style refinement of the rough model outline (see Python _refine). */
export function refine(crop: RGB, coarse: Mask, kp: number[][], vis: number[]): Mask {
  const {w, h} = coarse;
  const bodyH = crop.w / 1.3;
  const sureFg = skeleton(w, h, kp, vis, 0.025 * bodyH);
  const both: Mask = {w, h, data: new Uint8Array(w * h)};
  for (let i = 0; i < w * h; i++) both.data[i] = coarse.data[i] | sureFg.data[i];
  const near = dilate(both, Math.max(1, Math.trunc(0.05 * bodyH)));
  const sureBg = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      sureBg[i] = !near.data[i] || y < 2 || y >= h - 2 || x < 2 || x >= w - 2 ? 1 : 0;
      if (sureBg[i]) sureFg.data[i] = 0;
    }
  }
  let nf = 0, nb = 0;
  for (let i = 0; i < w * h; i++) { if (sureFg.data[i]) nf++; if (sureBg[i]) nb++; }
  const fg = new Float32Array(nf * 3), bg = new Float32Array(nb * 3);
  for (let i = 0, a = 0, b = 0; i < w * h; i++) {
    if (sureFg.data[i]) { fg[a++] = crop.data[i * 3]; fg[a++] = crop.data[i * 3 + 1]; fg[a++] = crop.data[i * 3 + 2]; }
    if (sureBg[i]) { bg[b++] = crop.data[i * 3]; bg[b++] = crop.data[i * 3 + 1]; bg[b++] = crop.data[i * 3 + 2]; }
  }
  const cf = kmeans(subsample(fg), 6), cb = kmeans(subsample(bg), 6);
  const out = new Uint8Array(sureFg.data);
  for (let i = 0; i < w * h; i++) {
    if (sureFg.data[i] || sureBg[i]) continue;
    const r = crop.data[i * 3], g = crop.data[i * 3 + 1], b = crop.data[i * 3 + 2];
    const df = minDist(cf, r, g, b), db = minDist(cb, r, g, b);
    out[i] = (coarse.data[i] ? df < PRIOR_RATIO * db : PRIOR_RATIO * df < db) ? 1 : 0;
  }
  return closing(opening({w, h, data: out}, 2), 2);
}

/** Fast keypoints only (one MoveNet pass on the whole frame), for live pose checks before capture. */
export async function quickPose(rgb: RGB, models: Models): Promise<{kp: number[][]; vis: number[]}> {
  const p = squareCrop(rgb, rgb.w / 2, rgb.h / 2, Math.max(rgb.w, rgb.h));
  const m = await runMovenet(p.crop, models);
  const kp = Array.from({length: 33}, () => [0, 0]);
  const vis = new Array(33).fill(0);
  for (const [c, i] of COCO_TO_MP) { kp[i] = [m.kp[c][0] + p.x0, m.kp[c][1] + p.y0]; vis[i] = m.sc[c]; }
  return {kp, vis};
}

/** Full detection on one photo (same steps as Python detect()). */
export async function detect(rgb: RGB, models: Models): Promise<Detection> {
  const {w, h} = rgb;
  const p1 = squareCrop(rgb, w / 2, h / 2, Math.max(h, w));
  const m1 = await runMovenet(p1.crop, models);
  const good = m1.sc.map(s => s > 0.2);
  if (good.filter(Boolean).length < 8) throw new Error('no person detected');
  const pts = m1.kp.map(p => [p[0] + p1.x0, p[1] + p1.y0]).filter((_, i) => good[i]);
  const lo = [Math.min(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1]))];
  const hi = [Math.max(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1]))];
  const bodyH = hi[1] - lo[1];
  const top = lo[1] - 0.18 * bodyH, bottom = hi[1] + 0.06 * bodyH;
  const side = Math.max(bottom - top, hi[0] - lo[0]) * 1.12;
  const {crop, x0, y0} = squareCrop(rgb, (lo[0] + hi[0]) / 2, (top + bottom) / 2, side);
  const m2 = await runMovenet(crop, models);
  const coarse = probToMask(await deeplabProb(crop, models), crop.w);
  const m = refine(crop, coarse, m2.kp, m2.sc);

  let mask: Mask = {w, h, data: new Uint8Array(w * h)};
  const sx0 = Math.max(x0, 0), sy0 = Math.max(y0, 0);
  const sx1 = Math.min(x0 + crop.w, w), sy1 = Math.min(y0 + crop.h, h);
  for (let y = sy0; y < sy1; y++) for (let x = sx0; x < sx1; x++) mask.data[y * w + x] = m.data[(y - y0) * crop.w + (x - x0)];
  const {labels, sizes} = label(mask);
  if (!sizes.length) throw new Error('no person outline found');
  const biggest = sizes.indexOf(Math.max(...sizes)) + 1;
  for (let i = 0; i < w * h; i++) mask.data[i] = labels[i] === biggest ? 1 : 0;
  mask = fillHoles(mask);
  const people = sizes.filter(s => s > 0.15 * Math.max(...sizes)).length;

  const kp = Array.from({length: 33}, () => [0, 0]);
  const vis = new Array(33).fill(0);
  for (const [c, i] of COCO_TO_MP) {
    kp[i] = [m2.kp[c][0] + x0, m2.kp[c][1] + y0];
    vis[i] = m2.sc[c];
  }
  return {mask, kp, vis, people};
}
