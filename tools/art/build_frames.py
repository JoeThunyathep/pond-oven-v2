# build all customer frames + js/rig-data.js
"""Build every customer frame and js/rig-data.js from the painted art.

    uv run --with Pillow --with numpy --with scipy python tools/art/build_frames.py

Base moods come from git (commit b0c5c1d), Granny Sali and all gesture frames from art-src/sheets/. Frames are scaled by the eye-to-feet distance
and lined up on the feet, so hello and cheer sit on the same spot as the standing pose. Look at tools/out/frames.png after a run."""
import os, json, math, pathlib
from lib import *
from klah_rivets import rivets, happy_eye
W=str(pathlib.Path(__file__).resolve().parents[2])+'/'; D=W+'art-src/sheets/'; A=W+'assets/img/'; OUT=W+'tools/out/'; os.makedirs(OUT,exist_ok=True)
import subprocess,io
def orig(name): # the untouched art from git, so this script can run again and again
    return np.array(Image.open(io.BytesIO(subprocess.check_output(['git','-C',W,'show','b0c5c1d:assets/img/'+name]))).convert('RGBA'))
def glints(a,e,deep=0): # deep: also clear highlights that run into the white of the eye, out to this share of the iris (Uncle Na's stars)
    # four-point star highlights → one round highlight + a small dot
    a=a.copy(); H,Wd=a.shape[:2]; yy,xx=np.mgrid[0:H,0:Wd]
    for q in e:
        rx,ry=q['rx'],q['ry']; d=((xx-q['x'])/(rx*.98))**2+((yy-q['y'])/(ry*.98))**2; ins=d<1
        L=a[...,:3]@np.array([.3,.59,.11]); dark=ins&(L<95)
        if dark.sum()<30: continue
        hi=ins&(L>105); lab,n=nd.label(nd.binary_dilation(hi,iterations=1)); core=np.zeros_like(hi)
        for i in range(1,n+1): # only islands inside the iris (the white of the eye touches the rim)
            m=lab==i
            if d[m].max()<.80: core|=m
        if deep: core|=hi&(d<deep)
        core=nd.binary_dilation(core,iterations=2)&ins
        if core.any():
            idx=nd.distance_transform_edt(~(dark&~core),return_indices=True)[1]; fill=a[idx[0],idx[1],:3].astype(float); fill=nd.gaussian_filter(np.where(core[...,None],fill,a[...,:3]).astype(float),(1.6,1.6,0)); a[...,:3]=np.where(core[...,None],fill,a[...,:3])
        def dot(cx,cy,r,al):
            g=np.clip(r+.5-np.hypot(xx-cx,yy-cy),0,1)[...,None]*al*ins[...,None]; a[...,:3]=a[...,:3]*(1-g)+np.array([255,252,244])*g
        r=min(rx,ry); dot(q['x']-.22*rx,q['y']-.30*ry,r*.30,1); dot(q['x']+.28*rx,q['y']+.34*ry,r*.13,.85)
    return a.clip(0,255).astype('uint8')
def lid(a,q): # feather colour right around the eye (no brow, no white of the eye)
    H,Wd=a.shape[:2]; yy,xx=np.mgrid[0:H,0:Wd]; d=np.hypot((xx-q['x'])/q['rx'],(yy-q['y'])/q['ry']); m=(d>1.55)&(d<2.05)&(yy<q['y']+q['ry']*.7)&(a[...,3]>220); p=a[m][:,:3].astype(float)
    if len(p)<20: return [.8,.7,.6]
    c=np.median(p,0); k=np.abs(p-c).sum(1); p=p[k<=np.percentile(k,50)]; return [round(float(v)/255,3) for v in p.mean(0)]
rig={}
def put(key,fn,a,e,ax=None,u=720,wings=None,wr=None,save=True):
    h,w=a.shape[:2]; r=dict(u=u,ax=round(ax if ax is not None else w/2,1),fy=round(h-6,1))
    if e: r['e']=[[round(q['x'],1),round(q['y'],1),round(q['rx'],1),round(q['ry'],1)] for q in e]; r['lid']=[lid(a,q) for q in e]; ey=(e[0]['y']+e[1]['y'])/2
    else: ey=None
    rig[key]=(r,ey,a,wings,wr)
    if save: Image.fromarray(a).save(A+fn,quality=90,method=6)
def resize(a,k,kx=None): # premultiplied; kx widens or narrows on its own
    kx=kx or k
    f=a.astype(float); f[...,:3]*=f[...,3:]/255; im=[Image.fromarray(f[...,i].astype('float32')).resize((round(a.shape[1]*kx),round(a.shape[0]*k)),Image.LANCZOS) for i in range(4)]
    o=np.dstack([np.array(i) for i in im]); al=o[...,3:].clip(0,255); o[...,:3]=np.where(al>0,o[...,:3]*255/np.maximum(al,1e-3),0); o[...,3:]=al; return o.clip(0,255).astype('uint8')
NECK=dict(na=236,foo=300,hoi=232,klah=268,mali=235,sali=285) # px row where the head turns, 720-high art
def neck(key,r,ey,name,gd):
    y=NECK.get(name,352 if gd else 250); e=r.get('e'); x=(e[0][0]+e[1][0])/2 if e else r['ax']; r['nk']=[round(x,1),y+(r['fy']-714 if True else 0),46 if gd else 34]
def build(name,gd=False):
    base={}
    if name=='sali':
        fr=dict(zip(['neutral','happy','meh'],frames(D+'mood-sali.webp'))); H0=fr['neutral'].shape[0]; k=712/H0
        n=resize(fr['neutral'],k); cx,_,_,_=feet(n); half=max(cx,n.shape[1]-cx)+4; cw=int(math.ceil(half*2))
        for m,a in fr.items():
            a=resize(a,k); c,_,_,_=feet(a); o=np.zeros((720,cw,4),'uint8'); x=int(round(cw/2-c)); y=720-a.shape[0]-4; x0=max(0,x); o[y:y+a.shape[0],x0:x0+min(a.shape[1]-(x0-x),cw-x0)]=a[:,x0-x:x0-x+cw-x0]; base[m]=o
    elif gd: base['neutral']=orig(f'cust-{name}.webp')
    else:
        for m in ['neutral','happy','meh']: base[m]=orig(f'cust-{name}-{m}.webp')
    bn=base['neutral']; be=eyes(bn); bf=feet(bn); bw=bn.shape[1]
    for m,a in base.items():
        e=eyes(a)
        if name=='klah': a=rivets(a if m!='happy' else happy_eye(a),m) # round rivets, no four-point stars; his sheet is already done
        a=glints(a,e,.62 if name=='na' else 0) if not gd and name!='sali' else a
        put(f'{name}-{m}',(f'cust-{name}.webp' if gd else f'cust-{name}-{m}.webp'),a,e,save=not gd)
    sh=D+f'wave-{name}.webp'
    if os.path.exists(sh):
        fs=frames(sh); es=[eyes(a,minr=5) for a in fs]; by=bf[2]-(be[0]['y']+be[1]['y'])/2; ks=[]
        for a,e in zip(fs[:2],es[:2]):
            if e: ks.append(by/(feet(a)[2]-(e[0]['y']+e[1]['y'])/2))
        kh=bf[3]/feet(fs[0])[3]; ks=[q for q in ks if abs(q/kh-1)<.07]; k=sum(ks)/len(ks) if ks else kh
        # the small guests came out slimmer than their standing pose: match the width of the head at eye height (hat, bow and headphones sit higher or lower)
        def headw(a,y): r=np.where(a[int(y)-3:int(y)+4,:,3].min(0)>60)[0]; return r.max()-r.min() if len(r) else 1
        kx=k
        if gd:
            r=[headw(bn,be[0]['y']-34)/(headw(a,e[0]['y']-34/k)*k) for a,e in zip(fs[:1],es[:1]) if e]; kx=k*min(1.24,max(1,sum(r)/len(r))) if r else k; print('   width x',round(kx/k,3))
        for m,a in zip(['wave1','wave2','cheer'],fs):
            a=resize(a,k,kx); p=np.zeros((a.shape[0]+6,a.shape[1]+4,4),'uint8'); p[2:-4,2:-2]=a; a=p; e=eyes(a) if m!='cheer' else None
            if e: a=glints(a,e,.62 if name=='na' else 0)
            f=feet(a); ax=f[0]-(bf[0]-bw/2); put(f'{name}-{m}',f'cust-{name}-{m}.webp',a,e,ax=ax)
        print(name,'k',round(k,3),[ (round(x,3)) for x in ks],[a.shape for a in fs])
    for key,(r,ey,a,w,wr) in list(rig.items()):
        if key.startswith(name+'-') and 'nk' not in r: r['fy']=round(feet(a)[2]-2.0,1); neck(key,r,ey,name,gd)
# ── the player's duck chefs: two sheets each (hero-mood-<id>: neutral, happy, meh; hero-wave-<id>: one wing out, one wing up, both up)
HERO=dict(
  butter=dict(w=((-75,290,-140,180),(95,285,155,180)),nk=.505),
  mallard=dict(w=((-75,280,-140,165),(85,285,150,180)),nk=.47,vivid=1,lidp=0),
  berry=dict(w=((-70,285,-150,190),(95,285,155,200)),nk=.485),
  mocha=dict(w=((-75,285,-145,180),(105,280,160,175)),nk=.45,eye=((-6,-2.5,27,29),(5,0,21.5,27))),
  snow=dict(w=((-75,270,-135,170),(85,270,140,175)),nk=.5,up=478,eye=((-6,-3,27.5,30),(5.5,-.5,22,28)))) # nk = where the head turns, as a share of the neutral figure's height; w = hanging wings, shoulder to tip, px right of and above the feet
EYE_UP=455 # every duck: eyes this many px above the feet, so the bodies are the same size whatever the hat (snow has a longer neck)
def vivid(a): # the mallard's head came out a little grey: richer green, nothing else
    f=a[...,:3].astype(float); g=np.clip((f[...,1]-np.maximum(f[...,0],f[...,2])-4)/22,0,1)[...,None]; l=(f@np.array([.3,.59,.11]))[...,None]; f=f*(1-g)+((f-l)*1.5+l*1.02)*np.array([.86,1.02,1.12])*g; a=a.copy(); a[...,:3]=f.clip(0,255); return a
def unspill(im,r): # backdrop colour left between feather tips and in tiny gaps: take that share of it out of the pixel and make the pixel as much clearer
    a=np.asarray(im.convert('RGB')).astype(float); bg=np.median(a[:12].reshape(-1,3),axis=0); green=bg[1]>bg[0]
    s=((a[...,1]-np.maximum(a[...,0],a[...,2])) if green else (np.minimum(a[...,0],a[...,2])-a[...,1]))/255; al=r[...,3]/255.
    lab,n=nd.label(s>.06); strong=np.isin(lab,np.unique(lab[s>.32])) & (lab>0); near=nd.distance_transform_edt(al>.05)<9 # only next to the cut edge or where the bare backdrop shows
    m=(al>0)&(s>.015)&(strong|near); s=np.where(m,np.clip(s*1.06,0,1),0); s[s>.86]=1; c=np.where(s[...,None]<1,(a-bg*s[...,None])/np.maximum(1-s[...,None],.1),0)
    o=r.astype(float); o[...,:3]=np.where(m[...,None],c,o[...,:3]); o[...,3]=np.where(m,np.minimum(al,1-s)*255,o[...,3])
    v=o[...,:3]; sp=((v[...,1]-np.maximum(v[...,0],v[...,2])) if green else (np.minimum(v[...,0],v[...,2])-v[...,1])).clip(0)*(m|near)
    if green: v[...,1]-=sp
    else: v[...,0]-=sp*.6; v[...,2]-=sp
    return o.clip(0,255).astype('uint8')
def bleed(p): # see-through edge pixels (and the empty ones behind them) carry the colour of the nearest solid pixel: no purple or green thread in the rim
    al=p[...,3]; solid=nd.binary_erosion(al>236,iterations=1); i=nd.distance_transform_edt(~solid,return_distances=False,return_indices=True); near=p[i[0],i[1],:3].astype(float)
    k=np.clip((236-al.astype(float))/90,0,1)[...,None]; o=p.copy(); o[...,:3]=(p[...,:3]*(1-k)+near*k).clip(0,255); return o
EYE=((-5,0,26,27),(5,1,21,25.5)) # the whole painted eye (white and lid line too) next to the iris that eyes() finds: dx, dy, rx, ry. The blink has to cover all of it
def whole_eyes(a,e,o): # → rig ellipses and the feather colour just above each eye
    out=[]; lids=[]; H,Wd=a.shape[:2]; yy,xx=np.mgrid[0:H,0:Wd]
    for q,(dx,dy,rx,ry) in zip(e,o.get('eye',EYE)):
        x,y=q['x']+dx,q['y']+dy; out.append([round(float(v),1) for v in (x,y,rx,ry)]); d=np.hypot((xx-x)/rx,(yy-y)/ry); v=a[(d>1.16)&(d<1.5)&(yy<y+ry*.25)&(a[...,3]>220)][:,:3].astype(float); L=v@np.array([.3,.59,.11]); v=v[L>np.percentile(L,o.get('lidp',35))]
        lids.append(np.median(v,0)/255)
    c=sum(lids)/2; return out,[[round(float(v),3) for v in c*.5+l*.5] for l in lids]
def hero_frames(f): # every gap goes too: a patch of backdrop between a wing and the body never touches the border
    r=unspill(Image.open(f),key2(Image.open(f))); bx,lab=figures(r,3); out=[]
    for b in bx: c=r[b[1]:b[3],b[0]:b[2]].copy(); l=lab[b[1]:b[3],b[0]:b[2]]; c[(l!=b[4])]=0; out.append(c)
    return out
def hero(name,o):
    fs=dict(zip(['neutral','happy','meh','wave1','wave2','cheer'],hero_frames(D+f'hero-mood-{name}.webp')+hero_frames(D+f'hero-wave-{name}.webp')))
    up=lambda a,e:feet(a)[2]-(e[0]['y']+e[1]['y'])/2
    es={m:eyes(a,minr=14,maxr=48,it=3,thr=o.get('thr',78)) for m,a in fs.items() if m!='cheer'}; assert all(es.values()),(name,{m:bool(e) for m,e in es.items()})
    E=o.get('up',EYE_UP); k0=E/up(fs['neutral'],es['neutral']); kw=E/((up(fs['wave1'],es['wave1'])+up(fs['wave2'],es['wave2']))/2); fx0=None
    print('hero',name,'scale',round(k0,3),round(kw,3),'eye height per frame',{m:round(up(fs[m],e)*(k0 if m in('neutral','happy','meh') else kw)) for m,e in es.items()})
    for m,a in fs.items():
        a=resize(vivid(a) if o.get('vivid') else a,k0 if m in('neutral','happy','meh') else kw); c=feet(a)[0]; h,w=a.shape[:2]; H=max(720,h+8); half=int(math.ceil(max(c,w-c)))+4
        p=np.zeros((H,half*2,4),'uint8'); x=int(round(half-c)); y=H-h-4; p[y:y+h,x:x+w]=a; p=bleed(p); e=eyes(p,head=(0,.62),minr=10,maxr=36,thr=o.get('thr',78)) if m!='cheer' else None
        if e: p=glints(p,e)
        put(f'hero-{name}-{m}',f'hero-{name}-{m}.webp',p,e,ax=feet(p)[0],save=False); Image.fromarray(p).save(A+f'hero-{name}-{m}.webp',quality=90,method=6,exact=True); r=rig[f'hero-{name}-{m}'][0]; r['fy']=round(feet(p)[2]-2.0,1)
        if e: r['e'],r['lid']=whole_eyes(p,e,o); r['es']=[1.2,1.2]
        if m in ('neutral','happy','meh'): r['w']=[[round(r['ax']+q[0]),round(r['fy']-q[1]),round(r['ax']+q[2]),round(r['fy']-q[3])] for q in o['w']]; r['wr']=26
        top=feet(p)[2]-feet(resize(fs['neutral'],k0))[3]
        r['nk']=[round((e[0]['x']+e[1]['x'])/2 if e else r['ax'],1),round(top+(H-4-top)*o['nk'],1),34]
names=['na','sali','klah','mali','foo','hoi']; g=['g-'+k for k in 'sunny berry moss momo bobby snowy ash avocado biscuit plum puddle rosie'.split()]
for n in names: build(n)
for n in g: build(n,True)
for n,o in HERO.items():
    if os.path.exists(D+f'hero-mood-{n}.webp') and os.path.exists(D+f'hero-wave-{n}.webp'): hero(n,o)
out={}
for k,(r,*_) in rig.items():
    if k.startswith('g-') and k.endswith('neutral'):
        x=r['ax']; r['w']=[[round(x-104),430,round(x-150),520],[round(x+104),430,round(x+150),520]]; r['wr']=34
    out[k]=r
open(W+'js/rig-data.js','w').write('// Generated from the art (eye centres + radii, lid colours, neck and feet per frame, art pixels). r20\nexport const RIG = {\n'+',\n'.join(f'  {json.dumps(k)}: {json.dumps(v,separators=(",",":"))}' for k,v in out.items())+'\n};\n')
fs=[f'{n}-{m}' for n in names for m in ['neutral','wave1','wave2','cheer'] if f'{n}-{m}' in rig]; cell=250
sh=Image.new('RGB',(8*cell,-(-len(fs)//8)*cell),(205,220,205)); dd=ImageDraw.Draw(sh)
for i,k in enumerate(fs):
    r,_,a,*_=rig[k]; im=Image.fromarray(a); s=230/760; im=im.resize((round(im.width*s),round(im.height*s))); x=i%8*cell+125-round(r['ax']*s); y=i//8*cell+240-round(r['fy']*s); sh.paste(im,(x,y),im)
    for e in r.get('e',[]): dd.ellipse((x+(e[0]-e[2])*s,y+(e[1]-e[3])*s,x+(e[0]+e[2])*s,y+(e[1]+e[3])*s),outline=(255,0,0))
    dd.line((i%8*cell+125,i//8*cell+236,i%8*cell+125,i//8*cell+248),fill=(0,0,255)); dd.text((i%8*cell+3,i//8*cell+2),k,fill=(0,0,0))
sh.save(OUT+'frames.png')

# the duck chefs, every frame: eyes and neck marked, then clean on dark, light and coral, then at game size (230 px)
HF=['neutral','happy','meh','wave1','wave2','cheer']; hs=[n for n in HERO if f'hero-{n}-neutral' in rig]
if hs:
    cw,ch=330,390; sh=Image.new('RGB',(cw*6,(ch+250)*len(hs)),(225,120,100)); dd=ImageDraw.Draw(sh); bgs=[(34,26,30),(255,250,240),(224,112,92)]
    for j,n in enumerate(hs):
        for i,m in enumerate(HF):
            r,_,a,*_=rig[f'hero-{n}-{m}']; im=Image.fromarray(a); y0=j*(ch+250)
            for s,cx,fy,bg,box in [(370/720,i*cw+cw//2,y0+ch-8,(205,220,205),(i*cw,y0,i*cw+cw,y0+ch)),(230/720,i*cw+cw//2,y0+ch+242,bgs[i%3],(i*cw,y0+ch,i*cw+cw,y0+ch+250))]:
                dd.rectangle(box,fill=bg); t=im.resize((round(im.width*s),round(im.height*s)),Image.LANCZOS); x=cx-round(r['ax']*s); y=fy-round(r['fy']*s); sh.paste(t,(x,y),t)
                if s>.4:
                    for e in r.get('e',[]): dd.ellipse((x+(e[0]-e[2])*s,y+(e[1]-e[3])*s,x+(e[0]+e[2])*s,y+(e[1]+e[3])*s),outline=(255,0,0))
                    for w in r.get('w',[]): dd.line((x+w[0]*s,y+w[1]*s,x+w[2]*s,y+w[3]*s),fill=(0,0,255))
                    q=r['nk']; dd.line((x+q[0]*s-40,y+q[1]*s,x+q[0]*s+40,y+q[1]*s),fill=(0,0,255))
    sh.save(OUT+'heroes.png')
