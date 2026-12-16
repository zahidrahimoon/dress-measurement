/**
 * Binary morphology matching scipy.ndimage defaults (cross structuring element, outside = 0).
 * n iterations of a cross dilation = dilation by a city-block (L1) ball of radius n, so both
 * dilation and erosion are done with a two-pass L1 distance transform in O(pixels).
 */
export type Mask = {w: number; h: number; data: Uint8Array}; // 1 = person

const BIG = 1 << 29;

/** City-block distance from each pixel to the nearest pixel where src === target.
 * If outsideIsTarget, the area beyond the image border counts as target (distance 1 from edge pixels). */
function l1Distance(m: Mask, target: 0 | 1, outsideIsTarget: boolean): Int32Array {
  const {w, h, data} = m;
  const d = new Int32Array(w * h);
  for (let i = 0; i < w * h; i++) d[i] = data[i] === target ? 0 : BIG;
  if (outsideIsTarget) {
    for (let x = 0; x < w; x++) { d[x] = Math.min(d[x], 1); d[(h - 1) * w + x] = Math.min(d[(h - 1) * w + x], 1); }
    for (let y = 0; y < h; y++) { d[y * w] = Math.min(d[y * w], 1); d[y * w + w - 1] = Math.min(d[y * w + w - 1], 1); }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      let v = d[i];
      if (x > 0 && d[i - 1] + 1 < v) v = d[i - 1] + 1;
      if (y > 0 && d[i - w] + 1 < v) v = d[i - w] + 1;
      d[i] = v;
    }
  }
  for (let y = h - 1; y >= 0; y--) {
    for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x;
      let v = d[i];
      if (x < w - 1 && d[i + 1] + 1 < v) v = d[i + 1] + 1;
      if (y < h - 1 && d[i + w] + 1 < v) v = d[i + w] + 1;
      d[i] = v;
    }
  }
  return d;
}

export function dilate(m: Mask, n: number): Mask {
  const d = l1Distance(m, 1, false);
  const out = new Uint8Array(m.w * m.h);
  for (let i = 0; i < out.length; i++) out[i] = d[i] <= n ? 1 : 0;
  return {w: m.w, h: m.h, data: out};
}

export function erode(m: Mask, n: number): Mask {
  const d = l1Distance(m, 0, true);
  const out = new Uint8Array(m.w * m.h);
  for (let i = 0; i < out.length; i++) out[i] = d[i] > n ? 1 : 0;
  return {w: m.w, h: m.h, data: out};
}

export const opening = (m: Mask, n: number) => dilate(erode(m, n), n);
export const closing = (m: Mask, n: number) => erode(dilate(m, n), n);

/** 4-connected components of the 1-pixels. Returns labels (0 = background) and component sizes. */
export function label(m: Mask): {labels: Int32Array; sizes: number[]} {
  const {w, h, data} = m;
  const labels = new Int32Array(w * h);
  const sizes: number[] = [];
  const stack = new Int32Array(w * h);
  let next = 0;
  for (let s = 0; s < w * h; s++) {
    if (!data[s] || labels[s]) continue;
    next++;
    let sp = 0, count = 0;
    stack[sp++] = s;
    labels[s] = next;
    while (sp) {
      const i = stack[--sp];
      count++;
      const x = i % w, y = (i - x) / w;
      if (x > 0 && data[i - 1] && !labels[i - 1]) { labels[i - 1] = next; stack[sp++] = i - 1; }
      if (x < w - 1 && data[i + 1] && !labels[i + 1]) { labels[i + 1] = next; stack[sp++] = i + 1; }
      if (y > 0 && data[i - w] && !labels[i - w]) { labels[i - w] = next; stack[sp++] = i - w; }
      if (y < h - 1 && data[i + w] && !labels[i + w]) { labels[i + w] = next; stack[sp++] = i + w; }
    }
    sizes.push(count);
  }
  return {labels, sizes};
}

/** Holes = background regions not connected (4-way) to the image border; they become 1. */
export function fillHoles(m: Mask): Mask {
  const {w, h, data} = m;
  const reach = new Uint8Array(w * h);
  const stack = new Int32Array(w * h);
  let sp = 0;
  const push = (i: number) => { if (!data[i] && !reach[i]) { reach[i] = 1; stack[sp++] = i; } };
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  while (sp) {
    const i = stack[--sp];
    const x = i % w, y = (i - x) / w;
    if (x > 0) push(i - 1);
    if (x < w - 1) push(i + 1);
    if (y > 0) push(i - w);
    if (y < h - 1) push(i + w);
  }
  const out = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) out[i] = data[i] || !reach[i] ? 1 : 0;
  return {w, h, data: out};
}
