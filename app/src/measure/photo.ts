/** Pure photo decoding (no native modules): base64 -> bytes, EXIF orientation, JPEG -> upright RGB. */
import * as jpeg from 'jpeg-js';
import {RGB, rotate, thumbnail} from './image';

export const MAX_SIDE = 1024; // same working size as poc/dressmeasure/perception.py

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const B64_LOOKUP = (() => {
  const t = new Uint8Array(256);
  for (let i = 0; i < B64.length; i++) t[B64.charCodeAt(i)] = i;
  return t;
})();

export function base64ToBytes(b64: string): Uint8Array {
  const s = b64.replace(/[^A-Za-z0-9+/]/g, '');
  const n = Math.floor((s.length * 3) / 4);
  const out = new Uint8Array(n);
  let o = 0;
  for (let i = 0; i < s.length; i += 4) {
    const a = B64_LOOKUP[s.charCodeAt(i)], b = B64_LOOKUP[s.charCodeAt(i + 1)];
    const c = B64_LOOKUP[s.charCodeAt(i + 2)], d = B64_LOOKUP[s.charCodeAt(i + 3)];
    out[o++] = (a << 2) | (b >> 4);
    if (i + 2 < s.length) out[o++] = ((b & 15) << 4) | (c >> 2);
    if (i + 3 < s.length) out[o++] = ((c & 3) << 6) | d;
  }
  return out.subarray(0, o);
}

/** EXIF orientation tag (1 = upright, 3 = 180, 6 = 90 clockwise, 8 = 270 clockwise); 1 if absent. */
export function exifOrientation(b: Uint8Array): number {
  if (b[0] !== 0xff || b[1] !== 0xd8) return 1;
  let p = 2;
  while (p + 4 < b.length) {
    if (b[p] !== 0xff) return 1;
    const marker = b[p + 1];
    const len = (b[p + 2] << 8) | b[p + 3];
    if (marker === 0xe1 && b[p + 4] === 0x45 && b[p + 5] === 0x78 && b[p + 6] === 0x69 && b[p + 7] === 0x66) {
      const t = p + 10; // TIFF header
      const le = b[t] === 0x49;
      const u16 = (i: number) => (le ? b[i] | (b[i + 1] << 8) : (b[i] << 8) | b[i + 1]);
      const u32 = (i: number) => (le ? (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16)) + b[i + 3] * 16777216 : b[i] * 16777216 + ((b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]));
      const ifd = t + u32(t + 4);
      const n = u16(ifd);
      for (let i = 0; i < n; i++) {
        const e = ifd + 2 + i * 12;
        if (u16(e) === 0x0112) return u16(e + 8);
      }
      return 1;
    }
    if (marker === 0xda) return 1; // start of image data: no EXIF before it
    p += 2 + len;
  }
  return 1;
}

/** JPEG bytes -> upright RGB, longest side <= MAX_SIDE. */
export function decodeJpeg(bytes: Uint8Array): RGB {
  const raw = jpeg.decode(bytes, {useTArray: true, formatAsRGBA: false, maxMemoryUsageInMB: 512});
  let img: RGB = {w: raw.width, h: raw.height, data: raw.data as Uint8Array};
  img = thumbnail(img, MAX_SIDE); // shrink first: rotation and models then work on fewer pixels
  const o = exifOrientation(bytes);
  if (o === 3) img = rotate(img, 180);
  else if (o === 6) img = rotate(img, 90);
  else if (o === 8) img = rotate(img, 270);
  return img;
}

