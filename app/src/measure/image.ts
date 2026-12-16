/**
 * Minimal image helpers for on-device measuring. Images are RGB, 8-bit, row-major, interleaved.
 * resize() reproduces Pillow's BILINEAR resampling (triangle filter widened when shrinking),
 * so the models see the same input as in the Python reference (poc/dressmeasure/perception.py).
 */
export type RGB = {w: number; h: number; data: Uint8Array};
export type Gray = {w: number; h: number; data: Float32Array};

/** Python's round(): halves go to the even neighbour. */
export function pyRound(x: number): number {
  const f = Math.floor(x);
  const d = x - f;
  if (d > 0.5) return f + 1;
  if (d < 0.5) return f;
  return f % 2 === 0 ? f : f + 1;
}

type Coeffs = {start: Int32Array; size: Int32Array; k: Float64Array; ksize: number};

function coeffs(inSize: number, outSize: number): Coeffs {
  const scale = inSize / outSize;
  const filterscale = Math.max(scale, 1);
  const support = filterscale; // bilinear support = 1
  const ksize = Math.ceil(support) * 2 + 1;
  const start = new Int32Array(outSize);
  const size = new Int32Array(outSize);
  const k = new Float64Array(outSize * ksize);
  for (let xx = 0; xx < outSize; xx++) {
    const center = (xx + 0.5) * scale;
    let xmin = Math.trunc(center - support + 0.5);
    if (xmin < 0) xmin = 0;
    let xmax = Math.trunc(center + support + 0.5);
    if (xmax > inSize) xmax = inSize;
    xmax -= xmin;
    let ww = 0;
    for (let x = 0; x < xmax; x++) {
      const t = Math.abs((x + xmin - center + 0.5) / filterscale);
      const w = t < 1 ? 1 - t : 0;
      k[xx * ksize + x] = w;
      ww += w;
    }
    for (let x = 0; x < xmax; x++) if (ww !== 0) k[xx * ksize + x] /= ww;
    start[xx] = xmin;
    size[xx] = xmax;
  }
  return {start, size, k, ksize};
}

/** Pillow-compatible BILINEAR resize of an n-channel image (horizontal pass, then vertical). */
function resizeChannels(src: Uint8Array | Float32Array, w: number, h: number, c: number, ow: number, oh: number, round: boolean): Float32Array {
  let cur: Float32Array = src instanceof Float32Array ? src : Float32Array.from(src);
  let cw = w;
  if (ow !== w) {
    const {start, size, k, ksize} = coeffs(w, ow);
    const tmp = new Float32Array(ow * h * c);
    for (let y = 0; y < h; y++) {
      const row = y * cw * c;
      for (let x = 0; x < ow; x++) {
        const s0 = row + start[x] * c, n = size[x], ko = x * ksize, o = (y * ow + x) * c;
        for (let ch = 0; ch < c; ch++) {
          let acc = 0;
          for (let i = 0, p = s0 + ch; i < n; i++, p += c) acc += k[ko + i] * cur[p];
          tmp[o + ch] = round ? (acc <= 0 ? 0 : acc >= 255 ? 255 : Math.round(acc)) : acc;
        }
      }
    }
    cur = tmp;
    cw = ow;
  }
  if (oh !== h) {
    const {start, size, k, ksize} = coeffs(h, oh);
    const tmp = new Float32Array(ow * oh * c);
    const stride = cw * c;
    for (let y = 0; y < oh; y++) {
      const s0 = start[y] * stride, n = size[y], ko = y * ksize, o = y * stride;
      for (let x = 0; x < stride; x++) {
        let acc = 0;
        for (let i = 0, p = s0 + x; i < n; i++, p += stride) acc += k[ko + i] * cur[p];
        tmp[o + x] = round ? (acc <= 0 ? 0 : acc >= 255 ? 255 : Math.round(acc)) : acc;
      }
    }
    cur = tmp;
  }
  return cur;
}

export function resizeRGB(img: RGB, ow: number, oh: number): RGB {
  if (ow === img.w && oh === img.h) return img;
  const out = resizeChannels(img.data, img.w, img.h, 3, ow, oh, true);
  return {w: ow, h: oh, data: Uint8Array.from(out)};
}

export function resizeGray(img: Gray, ow: number, oh: number): Gray {
  return {w: ow, h: oh, data: resizeChannels(img.data, img.w, img.h, 1, ow, oh, false)};
}

/** Shrink so the longest side is at most maxSide (keeps aspect; like PIL thumbnail). */
export function thumbnail(img: RGB, maxSide: number): RGB {
  const m = Math.max(img.w, img.h);
  if (m <= maxSide) return img;
  const r = maxSide / m;
  // PIL.thumbnail rounds each side and keeps at least 1 px
  const ow = Math.max(1, Math.round(img.w * r));
  const oh = Math.max(1, Math.round(img.h * r));
  return resizeRGB(img, ow, oh);
}

/** Square crop centred on (cx, cy); outside the photo is filled white. */
export function squareCrop(img: RGB, cx: number, cy: number, side: number): {crop: RGB; x0: number; y0: number} {
  const x0 = pyRound(cx - side / 2);
  const y0 = pyRound(cy - side / 2);
  const s = pyRound(side);
  const data = new Uint8Array(s * s * 3).fill(255);
  const sx0 = Math.max(x0, 0), sy0 = Math.max(y0, 0);
  const sx1 = Math.min(x0 + s, img.w), sy1 = Math.min(y0 + s, img.h);
  for (let y = sy0; y < sy1; y++) {
    const src = (y * img.w + sx0) * 3;
    data.set(img.data.subarray(src, src + (sx1 - sx0) * 3), ((y - y0) * s + (sx0 - x0)) * 3);
  }
  return {crop: {w: s, h: s, data}, x0, y0};
}

/** Rotate clockwise by 90, 180 or 270 degrees (camera sensor orientation). */
export function rotate(img: RGB, deg: 0 | 90 | 180 | 270): RGB {
  if (deg === 0) return img;
  const {w, h, data} = img;
  const ow = deg === 180 ? w : h, oh = deg === 180 ? h : w;
  const out = new Uint8Array(w * h * 3);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let nx: number, ny: number;
      if (deg === 90) { nx = h - 1 - y; ny = x; }
      else if (deg === 180) { nx = w - 1 - x; ny = h - 1 - y; }
      else { nx = y; ny = w - 1 - x; }
      const s = (y * w + x) * 3, d = (ny * ow + nx) * 3;
      out[d] = data[s]; out[d + 1] = data[s + 1]; out[d + 2] = data[s + 2];
    }
  }
  return {w: ow, h: oh, data: out};
}
