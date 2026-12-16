/// <reference types="node" />
/**
 * The on-device TypeScript pipeline must match the Python reference on the same inputs.
 * Fixtures come from:  python poc/scripts/dump_parity.py front.jpg side.jpg DIR --height .. --sex .. --weight ..
 * Run with:            PARITY_DIR=DIR npx jest parity
 * Skipped when PARITY_DIR is not set (the fixtures are derived from photos and are not committed).
 */
import * as fs from 'fs';
import * as path from 'path';
import {View} from '../src/measure/geometry';
import {resizeRGB, RGB} from '../src/measure/image';
import {Mask} from '../src/measure/morph';
import {probToMask, refine, Detection} from '../src/measure/perception';
import {checkViews, measureViews, Sex} from '../src/measure/pipeline';

const DIR = process.env.PARITY_DIR;
const d = DIR ? describe : describe.skip;

type Man = {height: number; sex: Sex; weight: number; arrays: Record<string, {shape: number[]; dtype: string}>;
  front_people: number; side_people: number;
  expected: {image_raw: Record<string, number>; body_cm: Record<string, number>; notes: string[]; check_views: string[]}};

function load(man: Man, name: string): {shape: number[]; data: Uint8Array | Float32Array} {
  const meta = man.arrays[name];
  const buf = fs.readFileSync(path.join(DIR!, `${name}.bin`));
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  return {shape: meta.shape, data: meta.dtype === 'float32' ? new Float32Array(ab) : new Uint8Array(ab)};
}
const rgb = (a: {shape: number[]; data: Uint8Array | Float32Array}): RGB => ({w: a.shape[1], h: a.shape[0], data: a.data as Uint8Array});
const mask = (a: {shape: number[]; data: Uint8Array | Float32Array}): Mask => ({w: a.shape[1], h: a.shape[0], data: a.data as Uint8Array});
const pts = (a: {data: Uint8Array | Float32Array}, n: number) => Array.from({length: n}, (_, i) => [a.data[i * 2], a.data[i * 2 + 1]]);
function iou(a: Mask, b: Mask) {
  let i = 0, u = 0;
  for (let k = 0; k < a.data.length; k++) { if (a.data[k] && b.data[k]) i++; if (a.data[k] || b.data[k]) u++; }
  return i / u;
}

d('parity with the Python pipeline', () => {
  const man: Man = DIR ? JSON.parse(fs.readFileSync(path.join(DIR, 'parity.json'), 'utf8')) : ({} as Man);

  for (const tag of ['front', 'side']) {
    test(`${tag}: model input resize matches Pillow`, () => {
      const crop = rgb(load(man, `${tag}_crop`));
      for (const [n, ref] of [[256, `${tag}_crop256`], [257, `${tag}_crop257`]] as const) {
        const ours = resizeRGB(crop, n, n).data, theirs = load(man, ref).data;
        let maxd = 0, sum = 0;
        for (let i = 0; i < ours.length; i++) { const e = Math.abs(ours[i] - theirs[i]); maxd = Math.max(maxd, e); sum += e; }
        expect(maxd).toBeLessThanOrEqual(2);
        expect(sum / ours.length).toBeLessThan(0.2);
      }
    });

    test(`${tag}: probability upsample + threshold matches`, () => {
      const p = load(man, `${tag}_prob257`);
      const coarse = mask(load(man, `${tag}_coarse`));
      const ours = probToMask({w: 257, h: 257, data: p.data as Float32Array}, coarse.w);
      expect(iou(ours, coarse)).toBeGreaterThan(0.995);
    });

    test(`${tag}: outline refinement matches`, () => {
      const crop = rgb(load(man, `${tag}_crop`));
      const coarse = mask(load(man, `${tag}_coarse`));
      const kp = pts(load(man, `${tag}_kp_crop`), 17);
      const sc = Array.from(load(man, `${tag}_sc_crop`).data);
      const ours = refine(crop, coarse, kp, sc);
      expect(iou(ours, mask(load(man, `${tag}_refined`)))).toBeGreaterThan(0.99);
    });
  }

  test('measurements from the same masks and joints match', () => {
    const view = (tag: string) => new View(mask(load(man, `${tag}_mask`)), pts(load(man, `${tag}_kp33`), 33));
    const r = measureViews(view('front'), view('side'), man.height, man.sex, man.weight, true, {});
    for (const [k, v] of Object.entries(man.expected.body_cm)) expect(Math.abs(r.body_cm[k] - v)).toBeLessThanOrEqual(0.11);
    for (const [k, v] of Object.entries(man.expected.image_raw)) expect(Math.abs(r.image_raw[k] - v)).toBeLessThanOrEqual(0.011);
    expect(r.notes).toEqual(man.expected.notes);
  });

  test('view checks match', () => {
    const det = (tag: string): Detection => ({mask: mask(load(man, `${tag}_mask`)), kp: pts(load(man, `${tag}_kp33`), 33),
      vis: Array.from(load(man, `${tag}_vis`).data), people: tag === 'front' ? man.front_people : man.side_people});
    expect(checkViews(det('front'), det('side'))).toEqual(man.expected.check_views);
  });
});
