"""Sir Klah's helmet rivet and cape clasp: plain round bosses instead of the four-point stars he was painted with.

    uv run --with Pillow --with numpy --with scipy python tools/art/klah_rivets.py

That repaints his gesture sheet, starting from the painted one in git, so it can run again. build_frames.py calls rivets() and happy_eye()
for his standing poses, whose art comes from git as well. Only the sunk disc inside the gold rim is touched."""
import io, pathlib, subprocess, numpy as np
from PIL import Image
from scipy import ndimage as nd
W=str(pathlib.Path(__file__).resolve().parents[2])+'/'; SHEET='art-src/sheets/wave-klah.webp'; PAINTED='6984ae2'
# the dark groove around each star: centre x, y, half width, half height (found again to a fraction of a pixel by fit())
SPOTS=dict(neutral=[(169.8,222.8,15.6,18.2),(357.2,347.5,16.8,17.6)],happy=[(170.2,222.8,15.2,17.6),(357.2,348,16.6,17.4)],meh=[(170.2,222.8,15.2,17.6),(357,348.2,16.8,17.6)],
  sheet=[(140.4,310,10.4,13.4),(284,413,13,13.4),(501,310,11,13.8),(643,417,12.8,13.4),(864.4,310,10,13.4),(1002,411,12.4,13)])
def fit(L,s): # slide and stretch the ellipse until its line is as dark as it gets
    t=np.linspace(0,2*np.pi,72,endpoint=False); G=nd.gaussian_filter(L,.5); best=None; s=np.array(s,float)
    dark=lambda q:np.mean(nd.map_coordinates(G,[q[1]+q[3]*np.sin(t),q[0]+q[2]*np.cos(t)],order=1))
    for step in (.8,.4,.2,.1):
        for _ in range(12):
            c=[s+step*np.array(d) for d in ((0,0,0,0),(1,0,0,0),(-1,0,0,0),(0,1,0,0),(0,-1,0,0),(0,0,1,0),(0,0,-1,0),(0,0,0,1),(0,0,0,-1))]; i=int(np.argmin([dark(q) for q in c]))
            if i==0: break
            s=c[i]
    return s
def boss(a,s): # a raised round head in the sunk disc: the colours are the disc's own, the light comes from the upper left like on his other rivets
    H,Wd=a.shape[:2]; rgb=a[...,:3].astype(float); L=rgb@np.array([.3,.59,.11]); x,y,rx,ry=s=fit(L,s); yy,xx=np.mgrid[0:H,0:Wd]
    u,v=(xx-x)/rx,(yy-y)/ry; d=np.hypot(u,v); r=(rx+ry)/2; inside=d<.9; P=rgb[inside]; l=L[inside]
    tone=lambda lo,hi:P[(l>=np.percentile(l,lo))&(l<=np.percentile(l,hi))].mean(0)
    line,deep,mid,light=tone(0,7),tone(18,32),tone(45,65),tone(93,100)
    mix=lambda p,q,k:p*(1-k[...,None])+q*k[...,None]; sm=lambda e0,e1,t:(lambda k:k*k*(3-2*k))(np.clip((t-e0)/(e1-e0),0,1))
    R=.76; dome=d/R; slope=-(u*.62+v*.78)/R # +1 on the lit side
    c=mix(mid,deep,sm(.1,1.0,-slope)*.9); c=mix(c,light,sm(-.1,1.0,slope)*.75); c=mix(c,light*.6+np.array([255,250,215])*.4,np.exp(-(((u+.22)/.2)**2+((v+.3)/.15)**2))*.8)
    g=np.random.default_rng(7); n=nd.gaussian_filter(g.normal(size=(64,64)),(.6,1.5)); n/=n.std(); c=c+nd.map_coordinates(n,[(v*12+u*9+32).clip(0,63),(u*12-v*9+32).clip(0,63)],order=1)[...,None]*np.array([7,7.5,5]) # pencil strokes, the same on every frame
    c=mix(c,mix(mid,deep,sm(-.6,.8,slope)),sm(1.0,1.12,dome)) # the flat ring the head sits in: the side near the light is in shade
    c=mix(c,line,np.exp(-((dome-1)*R*r/(.05*r+.35))**2)*(.62-.2*slope.clip(-1,1))) # a thin line around the head, stronger in the shade
    out=1+1.9/r; q=np.maximum(d,1e-3); far=np.maximum(q,out+.6/r)/q; rim=np.dstack([nd.map_coordinates(rgb[...,i],[y+v*ry*far,x+u*rx*far],order=1,mode='nearest') for i in range(3)]) # the gold just outside the groove covers the marks the points left there
    c=mix(c,rim,(d>1).astype(float)); c=mix(c,line,np.exp(-((d-1)*r/(.05*r+.45))**2)*.95)
    k=np.clip((out-d)*r/1.2,0,1)[...,None]; o=a.copy(); o[...,:3]=np.where(k>0,rgb*(1-k)+c*k,rgb).round().clip(0,255); return o
def rivets(a,key):
    for s in SPOTS[key]: a=boss(a,s)
    return a
def happy_eye(a): # the far eye of the happy pose: its star runs close to the white of the eye, so glints() leaves it. Fill it with the dark around it; glints() then paints the same round light as in the other poses
    H,Wd=a.shape[:2]; rgb=a[...,:3].astype(float); L=rgb@np.array([.3,.59,.11]); yy,xx=np.mgrid[0:H,0:Wd]
    near=((xx-363.5)/8.5)**2+((yy-185)/10)**2<1; lab,_=nd.label(near&(L>75)); star=nd.binary_dilation(lab==lab[184,363],iterations=2)&near
    assert lab[184,363]; i=nd.distance_transform_edt(star,return_distances=False,return_indices=True); fill=nd.gaussian_filter(np.where(star[...,None],rgb[i[0],i[1]],rgb),(1.4,1.4,0))
    o=a.copy(); o[...,:3]=np.where(star[...,None],fill,rgb).round().clip(0,255); return o
if __name__=='__main__':
    im=Image.open(io.BytesIO(subprocess.check_output(['git','-C',W,'show',f'{PAINTED}:{SHEET}']))); a=np.array(im.convert('RGB')); b=rivets(a,'sheet')
    Image.fromarray(b).save(W+SHEET,lossless=True,quality=100,method=6,exact=True); assert (np.array(Image.open(W+SHEET).convert('RGB'))==b).all()
    ys,xs=np.where((a!=b).any(-1)); print(im.mode,len(xs),'pixels repainted')
