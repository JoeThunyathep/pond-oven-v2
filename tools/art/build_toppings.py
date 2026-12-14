"""Cut the ten newer pizza toppings from their sheets (art-src/sheets/toppings3-*.webp, prompt: art-src/prompt-ingredients.md).

    uv run --with Pillow --with numpy --with scipy python tools/art/build_toppings.py

Writes assets/img/toppings3-0.webp to toppings3-9.webp, cropped to the piece like the older ones, and the proof tools/out/ingredients.png:
old and new at full size, on raw and baked cheese at 30 px (turned, with the game's shadow), and piled in the bowl the game composes."""
import os, pathlib, random
from lib import *
from PIL import ImageFilter
W=str(pathlib.Path(__file__).resolve().parents[2])+'/'; D=W+'art-src/sheets/'; A=W+'assets/img/'; OUT=W+'tools/out/'; os.makedirs(OUT,exist_ok=True)
SIDE=266 # longest side; the older ones are 251 to 277
# file number: (name, sheet, cell). Cells: sheets a and b 0 1 2 = upper row, 3 4 = lower row; sheet c 0 1 = upper row, 2 3 = lower row.
# Sheet c holds the second drawing of squid, garlic, morning glory and mozzarella; the first ones on a and b are not used.
NEW={0:('ham','a',0),1:('sausage','a',1),2:('crab stick','a',2),3:('squid','c',0),4:('pumpkin','b',0),5:('lotus root','b',1),6:('garlic','c',2),7:('broccoli','b',3),8:('morning glory','c',3),9:('mozzarella','c',1)}
OLD=[f'toppings-{i}' for i in range(5)]+[f'toppings2-{i}' for i in range(5)]
def sheet(k):
    im=Image.open(D+k+'.webp').convert('RGB'); r=key2(im).astype(float); bg=np.median(np.asarray(im)[:12].reshape(-1,3),axis=0); v=r[...,:3]
    rim=nd.binary_dilation(r[...,3]<250,iterations=3) # the backdrop's colour leaves the rim
    if bg[2]>bg[0]+99: v[...,2]-=(v[...,2]-np.maximum(v[...,0],v[...,1])).clip(0)*rim
    elif bg[1]>bg[0]: v[...,1]-=(v[...,1]-np.maximum(v[...,0],v[...,2])).clip(0)*rim
    else: s=(np.minimum(v[...,0],v[...,2])-v[...,1]).clip(0)*rim; v[...,0]-=s*.6; v[...,2]-=s
    return r
def brown(r,w=13): # the painted outline came out too red on b and c: the older ones have a brown one
    v=r[...,:3]; d=nd.distance_transform_edt(r[...,3]>128); red=((v[...,0]-v[...,1]-60)/45).clip(0,1)*((v[...,0]-v[...,2]-40)/40).clip(0,1)*((w+3-d)/3).clip(0,1)*((215-v[...,0])/25).clip(0,1)
    L=(v@[.3,.59,.11])[...,None]/104; r[...,:3]=v+(np.array([150,88,58])*L-v)*red[...,None]*.8
def milk(a): # mozzarella: cream turned to clean milk white, the outline stays
    v=a[...,:3]; L=v@[.3,.59,.11]; k=((L-150)/45).clip(0,1)[...,None]; q=(247-L).clip(0); a[...,:3]=v+(np.dstack([254-q*.75,251-q*1.02,242-q*1.3])-v)*k*.85
def olive(a): # the greens of the set are warmer and quieter than this one
    v=a[...,:3]; g=((v[...,1]-v[...,0]-12)/40).clip(0,1)[...,None]; a[...,:3]=(v+g*np.array([16,-4,6])).clip(0,255)
def straw(a): # purple garlic skin looks like a peeled shallot, and the game's onion is one: papery brown instead; the yellow flesh, close to corn, turns ivory
    v=a[...,:3]; p=((v[...,2]-v[...,1]+30)/30).clip(0,1)*((v[...,0]-v[...,1]-25)/25).clip(0,1); p=p[...,None]; L=v@[.3,.59,.11]; l=L[...,None]/150; k=((L-165)/40).clip(0,1)[...,None]*(1-p); t=255-(240-L).clip(0)*1.1
    v=v+(np.dstack([t,t-7,t-28])-v)*k*.75; a[...,:3]=v+(np.array([196,142,92])*(.3+.7*l)-v)*p*.92
def stopper(a,col): # the open end of the stem is dark green, not a hole with cheese in it
    s=a[...,3]>128; h=nd.binary_fill_holes(s)&~s; al=a[...,3:]/255; m=nd.binary_dilation(h,iterations=3)[...,None]; a[...,:3]=np.where(m,a[...,:3]*al+np.array(col)*(1-al),a[...,:3]); a[...,3]=np.where(m[...,0],255,a[...,3])
def cell(r,c,k): # everything whose middle lies in the cell, so a pair or a cluster stays together
    h,w=r.shape[:2]; lab,n=nd.label(nd.binary_dilation(r[...,3]>40,iterations=2)); ids=range(1,n+1); sz=nd.sum(r[...,3]>40,lab,ids); keep=[]
    for i,(y,x) in zip(ids,nd.center_of_mass(lab>0,lab,ids)):
        if sz[i-1]>300 and c==(int(x*2/w)+2*(y>h/2) if k=='c' else int(x*3/w) if y<h/2 else 3+int(x*2/w)): keep.append(i)
    o=r.copy(); o[...,3]*=np.isin(lab,keep); ys,xs=np.where(o[...,3]>20); return o[ys.min():ys.max()+1,xs.min():xs.max()+1]
def fit(a,side):
    k=side/max(a.shape[:2]); s=(round(a.shape[1]*k),round(a.shape[0]*k)); p=a.astype('float32').copy(); p[...,:3]*=p[...,3:]/255
    o=np.dstack([np.array(Image.fromarray(p[...,i]).resize(s,Image.LANCZOS)) for i in range(4)]); al=o[...,3:].clip(0,255); o[...,:3]=np.where(al>0,o[...,:3]*255/np.maximum(al,1e-3),0); o[...,3:]=al
    return Image.fromarray(o.clip(0,255).astype('uint8'))
def put(sh,im,x,y,size,rot=0,shadow=True): # like drawToppingSprite: longest side = size, shadow down and to the right
    S=4 if size<80 else 1; k=size*S/max(im.size); t=im.resize((max(1,round(im.width*k)),max(1,round(im.height*k))),Image.LANCZOS); p=round(size*S*.12); c=Image.new('RGBA',(t.width+2*p,t.height+2*p)); c.paste(t,(p,p)); c=c.rotate(-rot,Image.BICUBIC,expand=True)
    n=(round(c.width/S),round(c.height/S)); r=size/2.5
    if shadow:
        d=Image.new('RGBA',c.size,(70,32,14,255)); d.putalpha(c.getchannel('A').filter(ImageFilter.GaussianBlur(size*S*.022)).point(lambda v:round(v*.44))); d=d.resize(n,Image.LANCZOS); sh.paste(d,(round(x-n[0]/2+r*.1),round(y-n[1]/2+r*.2)),d)
    c=c.resize(n,Image.LANCZOS); sh.paste(c,(round(x-n[0]/2),round(y-n[1]/2)),c)
def bowl(im,seed): # buildBowl in js/assets.js
    b=Image.open(A+'bowls-1.webp').convert('RGBA'); cx,cy,rx,ry=134,121,113,105; m=Image.new('L',b.size,0); ImageDraw.Draw(m).ellipse((cx-rx,cy-ry,cx+rx,cy+ry),fill=255)
    f=Image.new('RGB',b.size,(236,216,182)); R=random.Random(seed); pile=sorted((cy+8+np.sin(a)*q*ry,cx+np.cos(a)*q*rx,R.random()*360) for a,q in ((R.random()*6.283,R.random()**.5*.7) for _ in range(11)))
    for y,x,rot in pile: put(f,im,x,y,rx*.95,rot)
    b.paste(f,(0,0),m); return b
def cheese(w,h,tint):
    c=Image.new('RGB',(w,h),(246,214,132)); R=random.Random(4)
    for i in range(w*h//9000):
        s=Image.open(A+f'cheese-{"ab"[i%2]}-{i%3}.webp').convert('RGBA'); s=s.resize((190,round(190*s.height/s.width))).rotate(R.random()*360,expand=True); c.paste(s,(R.randrange(-60,w),R.randrange(-60,h)),s)
    return Image.blend(c,Image.new('RGB',(w,h),tint[:3]),tint[3])
def proof():
    o=[Image.open(A+f+'.webp').convert('RGBA') for f in OLD]; n=[Image.open(A+f'toppings3-{i}.webp').convert('RGBA') for i in range(10)]
    raw,gold=(253,241,206,.5),(238,168,78,.1); sh=Image.new('RGB',(2900,2330),(250,240,220))
    for j,row in enumerate((o,n)):
        sh.paste(cheese(2900,310,raw if j else gold),(0,j*310))
        for i,im in enumerate(row): put(sh,im,145+i*290,155+j*310,max(im.size))
    # 30 px: old row, then new in three turns; left raw cheese, right baked; below the same enlarged four times
    small=Image.new('RGB',(725,170))
    for k,t in enumerate((raw,gold)):
        small.paste(cheese(363,170,t),(k*363,0))
        for i in range(10):
            put(small,o[i],20+k*363+i*36,22,30,i*40)
            for q in range(3): put(small,n[i],20+k*363+i*36,62+q*42,30,(0,70,200)[q]+i*25)
    sh.paste(small.resize((2900,680),Image.NEAREST),(0,630)); sh.paste(small,(20,1330)); p=small.resize((2175,510),Image.LANCZOS)
    b=[bowl(im,i) for i,im in enumerate(n)]
    for i,x in enumerate(b): sh.paste(x,(10+i*290,1540),x); y=x.resize((72,79),Image.LANCZOS); sh.paste(y,(800+i*90,1370),y)
    # a pizza with everything, pieces at 2x (a phone's 30 px on a sharp screen)
    z=cheese(1400,440,raw); z2=cheese(1400,440,gold); R=random.Random(9); every=[(a,i) for a in (o,n) for i in range(10)]
    for c in (z,z2):
        R.shuffle(every)
        for q,(a,i) in enumerate(every): put(c,a[i],75+q%10*138,110+q//10*215,90,R.random()*360)
    sh.paste(z,(20,1870)); sh.paste(z2,(1460,1870)); sh.save(OUT+'ingredients.png')
if __name__=='__main__':
    S={k:sheet('toppings3-'+k) for k in sorted({v[1] for v in NEW.values()})}
    for k in 'bc': brown(S[k])
    for i,(name,k,c) in NEW.items():
        a=cell(S[k],c,k)
        if name=='garlic': straw(a)
        if name=='mozzarella': milk(a)
        if name=='morning glory': olive(a); stopper(a,(66,88,30))
        im=fit(a,SIDE); f=A+f'toppings3-{i}.webp'; im.save(f,quality=84,alpha_quality=95,method=6); print(i,name,im.size,os.path.getsize(f))
    proof()
