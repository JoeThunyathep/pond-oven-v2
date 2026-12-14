"""Build the boy's body layer from the girl's: only the face is new (art-src/sheets/boy-face.webp, the head redrawn at 4x from l-body.webp).

    uv run --with Pillow --with numpy --with scipy python tools/art/build_boy.py

Writes assets/img/chef/l-body-boy.webp and l-skinmask-boy.webp (the girl's mask with new holes for his eyes and brows) and tools/out/boy.png."""
import os, pathlib
from lib import *
W=str(pathlib.Path(__file__).resolve().parents[2])+'/'; A=W+'assets/img/chef/'; OUT=W+'tools/out/'; os.makedirs(OUT,exist_ok=True)
BOX=(125,75,435,385)                       # the part of l-body.webp the face sheet shows
girl=np.array(Image.open(A+'l-body.webp').convert('RGBA')).astype(float); H,Wd=girl.shape[:2]; yy,xx=np.mgrid[0:H,0:Wd]
sh=Image.open(W+'art-src/sheets/boy-face.webp').convert('RGB')
def place(dx=0,dy=0,k=1.0): # the sheet in body pixels, moved by (dx, dy) and scaled by k around the middle of the face
    n=BOX[2]-BOX[0]; s=sh.width/n; cx,cy=275-BOX[0],225-BOX[1]
    f=Image.new('RGB',(Wd,H)); t=sh.resize((n*2,n*2),Image.LANCZOS).transform((n,n),Image.AFFINE,(2/k,0,2*(cx-(cx+dx)/k),0,2/k,2*(cy-(cy+dy)/k)),Image.BICUBIC); f.paste(t,BOX[:2]); return np.asarray(f).astype(float)
# line the sheet up on the head outline, ears and neck, which are the same in both drawings
lum=lambda a:a[...,:3]@np.array([.3,.59,.11]); ref=np.array(Image.new('RGB',(Wd,H),(255,0,255))).astype(float); al=girl[...,3:]/255; ref=ref*(1-al)+girl[...,:3]*al
zone=(yy>BOX[1]+3)&(yy<BOX[3]-4)&(xx>BOX[0]+3)&(xx<BOX[2]-4)&~(((xx-275)/88)**2+((yy-220)/78)**2<1)
G=nd.gaussian_filter(lum(ref),1); best=None
for k in (.985,.99,.995,1,1.005,1.01,1.015):
    for dx in np.arange(-4,4.1,1):
        for dy in np.arange(-4,4.1,1):
            e=np.abs(nd.gaussian_filter(lum(place(dx,dy,k)),1)-G)[zone].mean()
            if best is None or e<best[0]: best=(e,dx,dy,k)
e,dx,dy,k=best
for ddx in np.arange(-.75,.76,.25):
    for ddy in np.arange(-.75,.76,.25):
        q=np.abs(nd.gaussian_filter(lum(place(dx+ddx,dy+ddy,k)),1)-G)[zone].mean()
        if q<best[0]: best=(q,dx+ddx,dy+ddy,k)
print('placed: error %.2f, dx %.2f, dy %.2f, scale %.3f'%best); boy=place(*best[1:])
# the face patch: inside the head outline, well clear of it and of the ears, soft edge
inside=(girl[...,3]>250)&(yy>130)&(yy<297); out=nd.distance_transform_edt(~((girl[...,3]>200))==0)
d=np.abs((xx-273)/99)**3+np.abs((yy-221)/75)**3; m=np.clip((1-d)/.16,0,1); edge=nd.distance_transform_edt(girl[...,3]>250); m*=np.clip((edge-6)/5,0,1); m=m*m*(3-2*m)
# skin tone: match the redrawn skin to the girl's, slowly varying, measured on bare skin only
skin=lambda a:(a[...,0]>200)&(a[...,0]-a[...,2]>45)&(a[...,0]-a[...,2]<150)&(a[...,1]>150)
w=(skin(girl)&skin(boy)&(m>0)&(girl[...,3]>250)).astype(float); sm=lambda v:nd.gaussian_filter(v,14)
diff=np.dstack([sm((girl[...,i]-boy[...,i])*w)/np.maximum(sm(w),1e-3) for i in range(3)])
diff=np.clip(diff,-30,30); face=(boy+diff).clip(0,255)
res=girl.copy(); res[...,:3]=girl[...,:3]*(1-m[...,None])+face*m[...,None]; res=res.clip(0,255).astype('uint8')
Image.fromarray(res).save(A+'l-body-boy.webp',quality=95,method=6)
# skin mask: his eyes and brows are holes, and the skin where her lashes were is skin again
mk=np.array(Image.open(A+'l-skinmask.webp').convert('RGBA')); ma=mk[...,3].astype(float)
L=lum(res.astype(float)); sat=res[...,0].astype(float)-res[...,2]
dark=(L<135)|((sat<62)&(L>150)); zone=(m>.2); eyeb=zone&dark&(yy<255); lab,n=nd.label(nd.binary_closing(eyeb,iterations=2)); keep=np.zeros_like(eyeb)
for i in range(1,n+1):
    q=lab==i
    if q.sum()>150: keep|=nd.binary_opening(nd.binary_fill_holes(nd.binary_closing(q,iterations=7 if q.sum()>900 else 1)),iterations=2)
new=np.where(zone,255*(1-nd.gaussian_filter(nd.binary_erosion(keep,iterations=1).astype(float),.6)),ma); nm=ma*(1-np.clip(m*3,0,1))+new*np.clip(m*3,0,1)
mk=mk.copy(); mk[...,3]=nm.clip(0,255).astype('uint8'); mk[...,:3][mk[...,3]>0]=np.array(Image.open(A+'l-skinmask.webp').convert('RGBA'))[300,275,:3]; Image.fromarray(mk).save(A+'l-skinmask-boy.webp',lossless=True,method=6)
# eye centres and radii, as in CHEF_RIG (js/game.js)
lab,n=nd.label(keep&(yy>185)); bx=nd.find_objects(lab); E=[]
for i,b in enumerate(bx):
    if (lab==i+1).sum()>900: E.append([(b[1].start+b[1].stop)/2,(b[0].start+b[0].stop)/2,(b[1].stop-b[1].start)/2,(b[0].stop-b[0].start)/2])
print('eyes [x, y, rx, ry]:',sorted(E)); print('changed pixels box',Image.fromarray(((np.abs(res.astype(int)-girl)).max(-1)>0).astype('uint8')*255).getbbox())
# two hair layers had bits of the girl's lashed eyes and brows painted into them: take them out (her own eyes are in her body layer, so she looks the same)
for n in ('sidepart','bob'):
    f=A+f'l-hair-{n}.webp'; h=np.array(Image.open(f).convert('RGBA')); lab,c=nd.label(h[...,3]>8); sz=nd.sum(h[...,3]>8,lab,range(1,c+1)); bad=np.zeros(h.shape[:2],bool)
    for i in set(np.unique(lab[160:250,180:375]))-{0,int(np.argmax(sz))+1}: bad|=lab==i
    if bad.sum()>20: h[bad]=0; Image.fromarray(h).save(f,quality=92,method=6); print('cleaned',n,int(bad.sum()),'px')
# ── proof: him in hair, clothes and hats, and on every skin tone (the tint of chefArt() in js/game.js)
BASE=np.array([236,176,121.]); SK=[(246,208,178),(246,198,156),None,(186,124,84),(142,94,64),(114,76,56)]; W3=np.array([.3,.59,.11])
def tint(body,mask,i):
    if SK[i] is None: return body
    a=body.astype(float); p=a[...,:3]; to=np.array(SK[i],float); kd=.45 if i>=3 else .6; m=mask[...,3:].astype(float)/255; l=(p@W3)/(BASE@W3); lr=np.where(l>1,1+(l-1)*.45,l)[...,None]; dv=(p/BASE-l[...,None])*kd
    if i>=3: dv=np.dstack([dv[...,0]*1.3,dv[...,1]*.6,np.minimum(dv[...,2],0)*.5])
    a[...,:3]=p*(1-m)+np.minimum(255,to*(lr+dv))*m; return a.clip(0,255).astype('uint8')
lay=lambda n:Image.open(A+f'l-{n}.webp').convert('RGBA')
def doll(body,mask,skin,*layers):
    im=Image.fromarray(tint(body,mask,skin))
    for n in layers:
        l=np.array(lay(n))
        if n.startswith('hair') and any(q.startswith('hat') and 'bandana' not in q for q in layers): l[:150,:,3]=0 # rough stand-in for the game's cut of the hair under a hat
        im.alpha_composite(Image.fromarray(l))
    return im
g0=np.array(lay('body')); gm=np.array(lay('skinmask')); fit=('bot-denim','top-starter','shoes-sneaker')
row=[doll(g0,gm,2),doll(res,mk,2)]+[doll(res,mk,2,*fit,'hair-'+h) for h in ('crop','messy','sidepart','buzz')]+[doll(res,mk,2,'bot-overall','top-pizza','shoes-red','hair-crop','hat-chef'),doll(res,mk,2,'bot-khaki','top-street','shoes-deck','hair-messy','hat-cap')]
cw,ch=300,546; big=Image.new('RGB',(cw*8,ch+330*2+250),(238,200,178)); dr=ImageDraw.Draw(big)
for i,im in enumerate(row): t=im.resize((cw,ch),Image.LANCZOS); big.paste(t,(i*cw,0),t)
for j,(b,mm) in enumerate([(res,mk),(res,gm)]): # his own mask, then the girl's mask for comparison
    for i in range(6):
        t=doll(b,mm,i,'hair-crop').crop((135,80,415,320)).resize((380,326),Image.LANCZOS); big.paste(t,(i*400,ch+j*330),t)
for i in range(8): # game size, 230 px high
    t=row[i].resize((127,230),Image.LANCZOS); big.paste(t,(i*cw+80,ch+670),t)
big.save(OUT+'boy.png')
# everyone the player can be, side by side at 2x and 1x game size (230 px high)
wall=Image.open(W+'assets/img/bg-shop-wide.webp').convert('RGB'); who=[doll(g0,gm,2,'bot-khaki','top-starter','shoes-sneaker','hair-bob','hat-chef'),doll(res,mk,2,*fit,'hair-messy')]+[Image.open(W+f'assets/img/hero-{n}-neutral.webp').convert('RGBA') for n in ('butter','mallard','berry','mocha','snow') if os.path.exists(W+f'assets/img/hero-{n}-neutral.webp')]
sh=Image.new('RGB',(1960,880),(225,120,100)); sh.paste(wall.resize((1960,1103)).crop((0,300,1960,880)),(0,0))
for i,im in enumerate(who):
    for s,y in ((460/im.height,550),(230/im.height,850)): t=im.resize((round(im.width*s),round(im.height*s)),Image.LANCZOS); sh.paste(t,(140+i*280-t.width//2,y-t.height),t)
sh.save(OUT+'characters.png')
