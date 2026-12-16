/// <reference types="node" />
/**
 * End to end on real photos: JPEG decode -> two-pass detection -> refinement -> measurements, all in the
 * TypeScript port, with the two TFLite models executed by the Python test bridge (poc/scripts/run_model.py).
 * Compares with the Python reference fixtures. Run with:
 *   PARITY_DIR=... E2E_FRONT=front.jpg E2E_SIDE=side.jpg npx jest e2e
 */
import {execFileSync} from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import {decodeJpeg, exifOrientation} from '../src/measure/photo';
import {Models} from '../src/measure/perception';
import {measurePhotos} from '../src/measure/run';
import {CHARTS} from '../src/measure/pipeline';
import {RGB} from '../src/measure/image';

const {PARITY_DIR, E2E_FRONT, E2E_SIDE} = process.env;
const d = PARITY_DIR && E2E_FRONT && E2E_SIDE ? describe : describe.skip;
const POC = path.resolve(__dirname, '../../poc');
const PY = path.join(POC, '.venv/bin/python');

function bridge(name: 'movenet' | 'deeplab', input: Uint8Array | Float32Array): Float32Array {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dm-'));
  const src = path.join(dir, 'in.bin'), dst = path.join(dir, 'out.bin');
  fs.writeFileSync(src, Buffer.from(input.buffer, input.byteOffset, input.byteLength));
  execFileSync(PY, [path.join(POC, 'scripts/run_model.py'), name, src, dst], {stdio: 'pipe'});
  const b = fs.readFileSync(dst);
  fs.rmSync(dir, {recursive: true});
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
}
const models: Models = {movenet: x => bridge('movenet', x), deeplab: x => bridge('deeplab', x)};

d('end to end on real photos', () => {
  const man = PARITY_DIR ? JSON.parse(fs.readFileSync(path.join(PARITY_DIR, 'parity.json'), 'utf8')) : {};
  const pyRgb = (tag: string): RGB => {
    const shape = man.arrays[`${tag}_rgb`].shape;
    const b = fs.readFileSync(path.join(PARITY_DIR!, `${tag}_rgb.bin`));
    return {w: shape[1], h: shape[0], data: new Uint8Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))};
  };
  const input = {height: man.height, sex: man.sex, weight: man.weight, heightMeasured: true, fit: 'regular', hem: 'kameez_to_knee', paincha: 'plain', charts: CHARTS};

  test('same decoded photos: TypeScript pipeline matches Python within 0.5 cm', async () => {
    const r = await measurePhotos(pyRgb('front'), pyRgb('side'), input, models);
    const exp = man.expected.body_cm as Record<string, number>;
    const diffs = Object.entries(exp).map(([k, v]) => [k, Math.abs(r.body_cm[k] - v)] as const);
    console.log('max |TS - Python| cm:', Math.max(...diffs.map(x => x[1])).toFixed(2), 'time', r.ms, 'ms');
    for (const [k, dlt] of diffs) expect([k, dlt <= 0.5]).toEqual([k, true]);
  }, 120000);

  test('JPEG decoding on the phone path gives the same measurements within 1.5 cm', async () => {
    const f = fs.readFileSync(E2E_FRONT!), s = fs.readFileSync(E2E_SIDE!);
    expect(exifOrientation(new Uint8Array(f))).toBeGreaterThanOrEqual(1);
    const fi = decodeJpeg(new Uint8Array(f)), si = decodeJpeg(new Uint8Array(s));
    expect(Math.max(fi.w, fi.h)).toBe(1024);
    const r = await measurePhotos(fi, si, input, models);
    const exp = man.expected.body_cm as Record<string, number>;
    for (const k of ['height', 'shoulder', 'sleeve', 'chest', 'waist', 'hip', 'kameez_length', 'inseam']) {
      expect([k, Math.abs(r.body_cm[k] - exp[k]) <= 1.5]).toEqual([k, true]);
    }
  }, 120000);
});
