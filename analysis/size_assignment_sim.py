# How often does each method pick the same size as true tape measurements? ANSUR II, men's kameez example chart.
import csv, json, sys, numpy as np
rows = list(csv.DictReader(open(sys.argv[1], encoding='latin-1')))
k = {c.strip().lstrip('﻿').lower(): c for c in rows[0]}
g = lambda n: np.array([float(r[k[n]]) for r in rows])
H = g('stature') / 10; W = g('weightkg') / 10
T = {'chest': g('chestcircumference') / 10, 'waist': g('waistcircumference') / 10, 'hip': g('buttockcircumference') / 10}
chart = json.load(open(sys.argv[2]))
def size(b, i):
    best = None
    for z in chart['sizes']:
        s = sum(chart['weights'].get(m, 1) * max(lo - b[m][i], 0, b[m][i] - hi) for m, (lo, hi) in z['body'].items() if m in b)
        if best is None or s < best[0]: best = (s, z['name'])
    return best[1]
n = len(H); rng = np.random.default_rng(0); idx = rng.permutation(n); tr, te = idx[: n // 2], idx[n // 2:]
X = np.c_[np.ones(n), H, W]
pred = {m: X @ np.linalg.lstsq(X[tr], v[tr], rcond=None)[0] for m, v in T.items()}
true = [size(T, i) for i in te]
def acc(b): return np.mean([size(b, i) == t for i, t in zip(te, true)])
print('n test', len(te), 'size distribution', {z: true.count(z) for z in set(true)})
print('height+weight only:', round(acc(pred), 3), ' rmse', {m: round(float(np.sqrt(np.mean((pred[m][te] - T[m][te]) ** 2))), 1) for m in T})
for sd in [1, 2, 3, 4, 5]:
    noisy = {m: v + rng.normal(0, sd, n) for m, v in T.items()}
    blend = {m: (noisy[m] / sd**2 + pred[m] / 3.5**2) / (1 / sd**2 + 1 / 3.5**2) for m in T}
    print(f'photo with {sd} cm error: alone {acc(noisy):.3f}  blended with H+W {acc(blend):.3f}')
order = [z['name'] for z in chart['sizes']]
def within1(b): return np.mean([abs(order.index(size(b, i)) - order.index(t)) <= 1 for i, t in zip(te, true)])
print('height+weight only, right size or one size off:', round(within1(pred), 3))
noisy = {m: v + rng.normal(0, 3, n) for m, v in T.items()}
print('photo 3 cm blended, right or one off:', round(within1({m: (noisy[m] / 9 + pred[m] / 3.5**2) / (1 / 9 + 1 / 3.5**2) for m in T}), 3))
