"""Looks at pictures that are already drawn (needs no film set).
   python3 sheet.py out/film out.jpg 19.8:21.2 [--every 3] [--cols 5]     a stretch of the film, every 3rd picture
   python3 sheet.py out/film check                                         measures: burnt or black pictures, jumps inside a shot, flashes"""
import sys,os,json,argparse
from multiprocessing import Pool
import numpy as np
from PIL import Image,ImageDraw,ImageFont
P=argparse.ArgumentParser();P.add_argument('dir');P.add_argument('out');P.add_argument('span',nargs='?');P.add_argument('--every',type=int,default=3);P.add_argument('--cols',type=int,default=5);A=P.parse_args()
f=lambda i:f'{A.dir}/pictures/{i:05d}.jpg';S=json.load(open(A.dir+'/shots.json'));name=lambda i:next((s[0] for s in S if s[1]<=i<s[2]),'?')
def small(i):
    if not os.path.exists(f(i)):return None
    im=Image.open(f(i));im.draft('RGB',(480,216));return np.asarray(im.convert('RGB').resize((160,72)),np.float32)/255
if A.out!='check':
    a,b=(round(float(x)*30) for x in A.span.split(':'));L=[i for i in range(a,b,A.every) if os.path.exists(f(i))];w=1920//A.cols;h=round(w*864/1920);m=Image.new('RGB',(w*A.cols,h*(-(-len(L)//A.cols))));F=ImageFont.load_default(15)
    for k,i in enumerate(L):
        p=Image.open(f(i));p.draft('RGB',(w,h));p=p.convert('RGB').resize((w,h));ImageDraw.Draw(p).text((6,h-20),f'{name(i)} {i/30:.2f}',font=F,fill='white',stroke_width=2,stroke_fill='black');m.paste(p,(k%A.cols*w,k//A.cols*h))
    m.save(A.out,quality=88);print(A.out,len(L),'pictures')
else:
    with Pool(2) as p:D=p.map(small,range(S[-1][2]),32)
    for n,a,b in S:
        X=[D[i] for i in range(a,b)]
        if any(x is None for x in X):print(f'{n:18s} not drawn');continue
        X=np.array(X);l=X@np.array([.2126,.7152,.0722]);burnt=(X.min(-1)>.97).mean((1,2)).max();d=np.abs(np.diff(X,axis=0)).mean((1,2,3)) if len(X)>1 else np.zeros(1);med=np.median(d);k=int(d.argmax());lum=l.mean((1,2))
        print(f'{n:18s} {a/30:6.2f}-{b/30:6.2f}  light {lum.min():.2f}-{lum.max():.2f}  burnt {burnt*100:4.1f}%  biggest step {d.max():.3f} at {(a+k+1)/30:.2f} ({d.max()/max(med,.003):.1f}x)'+('  <-- look' if d.max()>.05 and d.max()>4*med or burnt>.12 else ''))
