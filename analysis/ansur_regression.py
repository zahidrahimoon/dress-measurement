import csv, sys, random
def solve(A, b):
    n=len(A); M=[row[:]+[b[i]] for i,row in enumerate(A)]
    for c in range(n):
        p=max(range(c,n),key=lambda r:abs(M[r][c])); M[c],M[p]=M[p],M[c]
        for r in range(n):
            if r!=c:
                f=M[r][c]/M[c][c]
                for k in range(c,n+1): M[r][k]-=f*M[c][k]
    return [M[i][n]/M[i][i] for i in range(n)]
def ols(X,y):
    k=len(X[0]); XtX=[[sum(x[i]*x[j] for x in X) for j in range(k)] for i in range(k)]
    Xty=[sum(x[i]*yy for x,yy in zip(X,y)) for i in range(k)]
    return solve(XtX,Xty)
def load(fn):
    with open(fn,encoding='latin-1') as f:
        r=csv.DictReader(f); rows=[{k.strip().lstrip('﻿').lower():v for k,v in d.items()} for d in r]
    return rows
preds={'H+W':['stature','weightkg'],
       'H+W+chest+waist+shoulder':['stature','weightkg','chestcircumference','waistcircumference','biacromialbreadth'],
       '+all girths':['stature','weightkg','chestcircumference','waistcircumference','biacromialbreadth','buttockcircumference','shouldercircumference']}
targets=['neckcircumference','neckcircumferencebase','bicepscircumferenceflexed','wristcircumference','thighcircumference','crotchheight','sleeveoutseam','shouldercircumference']
for fn in sys.argv[1:]:
    rows=load(fn); random.seed(0); random.shuffle(rows)
    print('\n##',fn,len(rows))
    for t in targets:
        ys=[float(r[t]) for r in rows]; mean=sum(ys)/len(ys); sd=(sum((y-mean)**2 for y in ys)/len(ys))**.5
        out=[f'{t}: mean {mean/10:.1f}cm SD {sd/10:.2f}cm']
        for name,ps in preds.items():
            if t in ps: continue
            X=[[1.0]+[float(r[p])/(10 if p=='weightkg' else 1) for p in ps] for r in rows]
            # 5-fold CV
            n=len(rows); res=[]
            for f in range(5):
                te=set(range(f*n//5,(f+1)*n//5))
                b=ols([X[i] for i in range(n) if i not in te],[ys[i] for i in range(n) if i not in te])
                res+= [ys[i]-sum(bb*xx for bb,xx in zip(b,X[i])) for i in te]
            rmse=(sum(e*e for e in res)/n)**.5; mae=sum(abs(e) for e in res)/n
            r2=1-rmse**2/sd**2; w1=sum(abs(e)<=10 for e in res)/n; w2=sum(abs(e)<=20 for e in res)/n
            out.append(f'  [{name}] R2 {r2:.2f} RMSE {rmse/10:.2f}cm MAE {mae/10:.2f}cm within1cm {w1:.0%} within2cm {w2:.0%}')
        print('\n'.join(out))
