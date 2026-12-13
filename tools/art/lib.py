"""Cut figures off a flat magenta sheet, find their eyes and feet."""
import sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
def key(im):
    a=np.asarray(im.convert('RGB')).astype(float); r,g,b=a[...,0],a[...,1],a[...,2]
    bg=np.median(a[:12].reshape(-1,3),axis=0); m=np.minimum(r,b)-g; M=min(bg[0],bg[2])-bg[1]
    al=1-np.clip((m-0.10*M)/(0.80*M),0,1); al=np.where(m<0.16*M,1,al)
    out=np.where(al[...,None]>0.02,(a-bg*(1-al[...,None]))/np.maximum(al[...,None],.02),0).clip(0,255)
    edge=nd.binary_dilation(al<.98,iterations=3)&(al>0)
    sp=np.minimum(out[...,0],out[...,2])-out[...,1]; lim=np.maximum(sp,0)*edge
    out[...,0]-=lim*.9; out[...,2]-=lim
    return np.dstack([out.clip(0,255),al*255]).astype('uint8')
def key2(im): # only the backdrop itself goes: pixels close to its colour that reach the border (or fill a real gap); purple feathers inside stay
    a=np.asarray(im.convert('RGB')).astype(float); bg=np.median(a[:12].reshape(-1,3),axis=0); D=np.sqrt(((a-bg)**2).sum(-1))
    near=D<110; lab,n=nd.label(near); edge=set(np.unique(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]]))-{0}; back=np.isin(lab,list(edge))
    tight=D<52; l2,n2=nd.label(tight&~back); sz=nd.sum(np.ones(D.shape),l2,range(1,n2+1)) if n2 else []
    for i,q in enumerate(sz):
        if q>40: back|=nd.binary_dilation(l2==i+1,iterations=2)&near
    core=back&(D<60); dist=nd.distance_transform_edt(~core); al=np.ones(D.shape); al[core]=0
    band=(~core)&(dist<=3.2); fg=nd.distance_transform_edt(~((dist>3.2)),return_indices=True)[1]; F=a[fg[0],fg[1]] # colour of the nearest safe feather
    t=((a-bg)*(F-bg)).sum(-1)/np.maximum(((F-bg)**2).sum(-1),1); al=np.where(band,np.clip(t,0,1),al); al[al<.06]=0; al[al>.94]=1
    out=np.where(al[...,None]>0.02,(a-bg*(1-al[...,None]))/np.maximum(al[...,None],.02),F).clip(0,255)
    k=np.clip(1-dist/4.0,0,1)[...,None]*band[...,None]; out=out*(1-k)+F*k*.97
    return np.dstack([out.clip(0,255),al*255]).astype('uint8')
def figures(rgba,n):
    al=rgba[...,3]>40; lab,k=nd.label(nd.binary_dilation(al,iterations=2)); sz=nd.sum(al,lab,range(1,k+1)); ids=np.argsort(sz)[::-1][:n]+1
    boxes=[]
    for i in ids: ys,xs=np.where((lab==i)&al); boxes.append((xs.min(),ys.min(),xs.max()+1,ys.max()+1,i))
    return sorted(boxes),lab

from PIL import ImageDraw
def eyes(a,head=(0.0,0.5),minr=8,maxr=40,thr=78,it=2):
    h=a.shape[0]; rgb=a[...,:3].astype(float); L=rgb@[.3,.59,.11]; al=a[...,3]>200
    m=(L<thr)&al; m[int(h*head[1]):]=0; m[:int(h*head[0])]=0
    m=nd.binary_opening(m,iterations=it); lab,n=nd.label(m); c=[]
    for i in range(1,n+1):
        ys,xs=np.where(lab==i); w=xs.max()-xs.min()+1; hh=ys.max()-ys.min()+1; A=len(xs)
        if not(minr*2<=w<=maxr*2 and minr*2<=hh<=maxr*2.2): continue
        fill=A/(w*hh*.785); asp=w/hh
        if asp<.55 or asp>1.6 or fill<.55: continue
        c.append(dict(x=(xs.min()+xs.max())/2,y=(ys.min()+ys.max())/2,rx=w/2,ry=hh/2,f=fill))
    best=None
    for i in range(len(c)):
        for j in range(i+1,len(c)):
            p,q=sorted((c[i],c[j]),key=lambda t:t['x']); dx=q['x']-p['x']; dy=abs(q['y']-p['y'])
            if dx<30 or dx>240 or dy>dx*.45: continue
            s=abs(p['ry']-q['ry'])/20+dy/60+(2-p['f']-q['f'])
            if best is None or s<best[0]: best=(s,p,q)
    return best and [best[1],best[2]]

def feet(a): # centre x and bottom of the feet (lowest 9% of the figure)
    al=a[...,3]>60; ys,xs=np.where(al); y1=ys.max()+1; y0=ys.min(); h=y1-y0; s=al[int(y1-h*.075):y1]; xx=np.where(s.any(0))[0]; return (xx.min()+xx.max())/2,(xx.max()-xx.min()),y1,h
def frames(sheet,n=3):
    r=(key2 if 'plum' in sheet else key)(Image.open(sheet)); bx,lab=figures(r,n); out=[]
    for b in bx:
        c=r[b[1]:b[3],b[0]:b[2]].copy(); l=lab[b[1]:b[3],b[0]:b[2]]; c[(l!=b[4])&(l>0)]=0; out.append(c)
    return out
