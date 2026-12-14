"""Cut the bought oven stages out of their repainted backgrounds as see-through overlays (art-src/sheets/oven-<n>.webp, oven-rooms-<n>.webp; prompt: art-src/prompt-oven.md).

    uv run --with Pillow --with numpy --with scipy --with opencv-python-headless python tools/art/build_oven.py

The repainted picture is first laid exactly over the old one (the drawings drift by a few px), its light is matched, then only the oven is kept: the opening with the fire
and everything that stands in front of the oven stay those of the old background. Writes assets/img/oven/<room>-<n>.webp, prints where each one goes in the px of its
painting, and writes the composed paintings to tools/out/oven/ for the proof."""
import os, pathlib, cv2, numpy as np
from scipy import ndimage as nd
from PIL import Image
W=str(pathlib.Path(__file__).resolve().parents[2])+'/'; D=W+'art-src/sheets/'; A=W+'assets/img/'; OUT=W+'tools/out/oven/'; os.makedirs(OUT,exist_ok=True); os.makedirs(A+'oven',exist_ok=True)
rd=lambda f:np.asarray(Image.open(f).convert('RGB'))[...,::-1].copy()
class Pic: # masks on one painting
    def __init__(s,a): s.a=a; s.H,s.W=a.shape[:2]; s.hsv=cv2.cvtColor(a,cv2.COLOR_BGR2HSV).astype(int)
    def poly(s,p,smooth=False):
        p=np.array(p,float)
        if smooth:
            n=len(p); o=[]
            for i in range(n):
                q=[p[(i+j)%n] for j in (-1,0,1,2)]
                o+=[.5*(2*q[1]+(q[2]-q[0])*t+(2*q[0]-5*q[1]+4*q[2]-q[3])*t*t+(3*q[1]-q[0]-3*q[2]+q[3])*t**3) for t in np.linspace(0,1,12,endpoint=False)]
            p=np.array(o)
        m=np.zeros((s.H*2,s.W*2),'uint8'); cv2.fillPoly(m,[np.round(p*2).astype('int32')],255); return cv2.resize(m,(s.W,s.H),interpolation=cv2.INTER_AREA)>127
    def lines(s,ls,w=5):
        m=np.zeros((s.H,s.W),'uint8')
        for q in ls: cv2.polylines(m,[np.round(np.array(q)).astype('int32')],False,255,w,cv2.LINE_AA)
        return m>120
    def grab(s,m,box,it=4):
        x0,y0,x1,y1=box; x0,y0=max(x0,0),max(y0,0); q=m[y0:y1,x0:x1].astype('uint8').copy(); cv2.setRNGSeed(1); cv2.grabCut(s.a[y0:y1,x0:x1],q,None,np.zeros((1,65)),np.zeros((1,65)),it,cv2.GC_INIT_WITH_MASK); o=np.zeros((s.H,s.W),bool); o[y0:y1,x0:x1]=(q&1)>0; return o
    def leaves(s,x0,y0,x1,y1,far=9): # green things
        h,t,v=[s.hsv[...,i] for i in range(3)]; g=np.zeros((s.H,s.W),bool); g[y0:y1,x0:x1]=((h>19)&(h<62)&(t>62)&(v>55)&(v<236))[y0:y1,x0:x1]
        l,n=nd.label(g); z=nd.sum(g,l,range(1,n+1)); g=nd.binary_closing(np.isin(l,[i+1 for i in range(n) if z[i]>60]),iterations=4)
        m=np.full((s.H,s.W),2); m[~nd.binary_dilation(g,iterations=far)]=0; m[nd.binary_dilation(g,iterations=2)]=3; m[nd.binary_erosion(g)]=1
        return nd.binary_opening(nd.binary_fill_holes(nd.binary_closing(s.grab(m,(x0-30,y0-30,x1+30,y1+30))|g,iterations=2)))
def lay(a,b,keep): # move b so that the parts named in keep (unchanged by the repaint) cover those of a; then match its light
    g=lambda i:(lambda j:cv2.magnitude(cv2.Sobel(j,5,1,0),cv2.Sobel(j,5,0,1)))(cv2.GaussianBlur(cv2.cvtColor(i,cv2.COLOR_BGR2GRAY).astype('float32'),(0,0),2))
    c,M=cv2.findTransformECC(g(a),g(b),np.eye(2,3,dtype='float32'),cv2.MOTION_AFFINE,(3,500,1e-7),keep.astype('uint8')*255,5)
    r=cv2.warpAffine(b,M,(a.shape[1],a.shape[0]),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE).astype(float)
    return r,c,M
soft=lambda m,s=.6:nd.gaussian_filter(m.astype(float),s)
def cut(name,a,r,oven,front,fade=None): # oven minus front, with a soft shadow of the front things on it
    f=soft(front); al=soft(oven)*(1-f); 
    if fade is not None: al*=fade
    sh=nd.shift(nd.gaussian_filter(front.astype(float),5),(6,4),order=1)*(1-f); v=r*(1-sh[...,None]*.42*np.array([.95,.85,.7]))
    al[al<.02]=0; ys,xs=np.where(al>0); x0,y0,x1,y1=xs.min(),ys.min(),xs.max()+1,ys.max()+1; o=np.dstack([v[...,::-1].clip(0,255),al*255]).round().astype('uint8')[y0:y1,x0:x1]
    i=nd.distance_transform_edt(o[...,3]==0,return_indices=True)[1]; o[...,:3]=o[...,:3][i[0],i[1]] # see-through pixels keep a neighbour's colour
    p=A+f'oven/{name}.webp'; Image.fromarray(o).save(p,quality=86,alpha_quality=90,method=6); im=np.asarray(Image.open(p).convert('RGBA')).astype(float); c=a.astype(float).copy(); k=im[...,3:]/255; c[y0:y1,x0:x1]=c[y0:y1,x0:x1]*(1-k)+im[...,2::-1]*k
    Image.fromarray(c.round().astype('uint8')[...,::-1]).save(OUT+name+'.png'); print(name,'x',x0,'y',y0,'w',x1-x0,'h',y1-y0,os.path.getsize(p)//1024,'KB')
def calm(r,where,k=31): # the glaze of the green tiles had small jagged glints: soft patches instead
    b=r.clip(0,255).astype('uint8'); m=cv2.medianBlur(b,k).astype(float); g=(r[...,1]>r[...,2]+4)&where; L=r@[.11,.59,.3]; hot=nd.gaussian_filter(((L-m@[.11,.59,.3]>9)&nd.binary_closing(g|(L>150)&where,iterations=2)&~(r[...,2]>r[...,1]+18)).astype(float),1.6).clip(0,.5)*2
    return r+(nd.gaussian_filter(m,(3,3,0))*1.06-r)*(hot*.85)[...,None]
# ── the close-up: bg-oven.webp, 900×1350 ──
def closeup():
    P=Pic(rd(A+'bg-oven.webp')); a=P.a; Y,X=np.mgrid[:P.H,:P.W]
    ivy=P.leaves(0,225,125,575)|P.lines([[(66,346),(65,370),(62,406)],[(64,354),(57,366),(49,376)],[(36,431),(25,441),(21,453)],[(35,444),(33,462)],[(16,518),(11,532),(5,546)],[(17,526),(21,541),(30,550)],[(72,256),(72,290)]],4)|P.poly([(24,547),(34,534),(46,545),(37,555),(33,567),(25,556)])|P.poly([(0,550),(11,536),(12,550),(3,567),(0,567)]); ivy=nd.binary_dilation(ivy)
    basil=P.leaves(690,600,900,790)|P.poly([(754,732),(888,728),(872,808),(862,822),(776,824),(766,812)])
    jar=P.poly([(26,617),(60,613),(100,613),(133,620),(137,640),(148,645),(147,662),(140,668),(152,690),(153,730),(153,800),(140,818),(80,822),(20,818),(8,800),(6,740),(8,690),(18,672),(16,645),(22,638)],True)
    peel=P.poly([(806,215),(812,202),(824,195),(838,194),(852,200),(862,212),(865,230),(860,262),(848,310),(834,360),(822,410),(814,450),(812,470),(822,482),(842,494),(854,510),(860,530),(858,570),(850,640),(846,800),(760,798),(690,786),(675,782),(674,772),(682,690),(696,590),(707,520),(714,500),(730,486),(756,478),(770,470),(776,452),(784,400),(792,330),(800,262)])
    front=ivy|basil|jar|peel; mouth=((X-440)**2+(Y-642)**2<238**2)&(Y<=642)|(abs(X-440)<238)&(Y>642)&(Y<779)
    keep=((X-440)**2+(Y-642)**2<262**2)&(Y<=642)|(X>195)&(X<670)&(Y>642)&(Y<890)
    def oven_of(r): # the repainted oven against the pink wall
        Q=Pic(r.clip(0,255).astype('uint8')); m=np.zeros((P.H,P.W),int); d=((X-440)/470)**2+((Y-640)/478)**2; m[(d<1.12)&(Y<800)]=2; m[(d<.9)&(Y<800)]=1; m[(Y<200)&(X>300)&(X<612)]=2; m[(Y<175)&(X>362)&(X<552)]=1; m[Y>=700]=1
        return nd.binary_dilation(nd.binary_opening(nd.binary_fill_holes(Q.grab(m,(0,0,900,820))|(Y>=790)),iterations=3),iterations=2)
    for n,foot in ((2,1044),(3,1059),(4,1077)):
        r,c,M=lay(a,cv2.resize(rd(D+f'oven-{n}.webp'),(900,1350),interpolation=cv2.INTER_AREA),keep); q=(Y>846)&(Y<880)&(X>290)&(X<590) if n<4 else (Y>1120)&(Y<1300); g=np.median(a[q],0)/np.median(r[q],0); print(f'close-{n}',round(c,3),M.round(3).tolist(),g.round(3)); r*=1+(g-1)*(.45 if n==2 else .7)
        if n==3: r=calm(r,(Y>900)&(Y<foot))
        cut(f'close-{n}',a,r,oven_of(r)&~mouth&(Y<foot),front)
# ── the three shop rooms: each cut-out is 512×1024 on the sheet, traced in those px ──
ROOMS={ # painting, cut-out (x0, y0, x1, y1), outline of the oven, opening, things in front, leaves in front, lowest row per stage
 'shop':('bg-shop',(580,210,900,850),[(305,44),(303,200),(299,320),(290,390),(272,440),(240,456),(200,489),(165,524),(143,547),(100,607),(80,650),(57,707),(47,753),(40,800),(36,845),(36,960),(512,1000),(512,430),(500,428),(486,390),(470,300),(462,180),(458,56)],
  [(167,838),(168,817),(173,787),(187,743),(210,710),(240,680),(270,662),(300,655),(333,653),(363,663),(393,683),(417,713),(430,747),(435,780),(433,807),(425,822),(393,832),(382,845)],
  [[(480,569),(465,573),(461,593),(455,640),(457,653),(450,687),(437,773),(430,807),(423,823),(393,832),(382,845),(375,890),(362,937),(410,942),(419,950),(419,990),(400,1024),(462,1024),(477,957),(490,873),(493,847),(487,833),(455,823),(455,807),(467,740),(480,655),(488,643),(497,597),(500,577),(493,571)],
   [(0,822),(8,820),(20,836),(30,838),(44,832),(56,840),(65,860),(84,870),(82,880),(70,903),(52,922),(34,928),(0,932)],[(0,926),(53,919),(200,925),(300,933),(362,938),(413,942),(419,950),(419,1024),(0,1024)],[(455,60),(512,60),(512,0),(290,0),(290,42),(306,54),(330,66),(355,67),(380,60),(400,41),(420,50),(440,57)]],
  [(40,270,296,760),(400,0,512,200),(440,935,512,1024)],(972,972,972)),
 'wide':('bg-shop-wide',(1172,1,1642,941),[(209,128),(208,200),(204,260),(192,312),(165,322),(130,348),(110,367),(83,400),(67,430),(50,463),(38,500),(33,527),(31,557),(23,560),(23,583),(30,585),(30,601),(30,620),(340,660),(340,768),(490,768),(491,593),(497,587),(497,563),(490,560),(488,510),(480,470),(463,427),(437,388),(408,362),(400,352),(368,328),(342,312),(328,260),(322,200),(320,128)],
  [(128,560),(130,540),(137,513),(157,483),(180,460),(207,447),(240,442),(273,455),(300,477),(317,503),(324,537),(322,545),(310,550),(302,566)],
  [[(387,401),(375,403),(370,413),(363,447),(367,455),(353,500),(343,537),(337,543),(310,550),(302,567),(289,612),(347,620),(352,627),(352,647),(338,651),(347,655),(360,657),(370,650),(380,607),(390,567),(388,555),(362,540),(363,530),(377,470),(383,452),(388,443),(398,413),(395,403)],
   [(0,601),(100,603),(200,608),(289,613),(347,620),(353,627),(352,648),(338,651),(338,1024),(0,1024)],[(404,716),(445,710),(446,693),(453,685),(473,681),(493,680),(512,678),(512,1024),(404,1024)],[(59,360),(64,352),(74,351),(80,360),(76,372),(66,375)],[(190,0),(340,0),(340,124),(322,130),(300,122),(285,108),(270,122),(245,130),(215,127),(200,118)]],
  [(0,240,200,505),(425,570,512,690)],(650,657,674)),
 'port':('bg-shop-portrait',(606,320,996,1100),[(193,48),(193,80),(202,83),(202,190),(196,240),(182,282),(150,297),(118,325),(100,342),(80,363),(63,397),(43,440),(32,480),(27,513),(27,540),(22,542),(22,568),(26,570),(25,627),(468,627),(469,573),(473,570),(472,542),(469,537),(467,490),(460,447),(447,403),(430,370),(407,342),(370,305),(332,284),(318,240),(310,190),(310,83),(317,80),(317,48)],
  [(126,541),(128,517),(137,487),(157,457),(183,432),(213,420),(240,420),(267,430),(293,453),(308,483),(315,513),(313,521),(305,530),(299,547)],
  [[(380,366),(370,370),(365,387),(360,415),(364,423),(353,473),(343,507),(337,517),(312,522),(302,537),(290,587),(283,618),(288,625),(367,638),(375,635),(383,593),(393,547),(392,535),(365,522),(362,512),(370,473),(378,427),(385,418),(395,377),(390,368)],
   [(5,603),(20,597),(20,590),(32,582),(37,573),(50,577),(57,570),(60,562),(77,562),(80,570),(87,578),(97,570),(110,573),(113,583),(122,597),(136,602),(135,607),(113,633),(77,641),(30,635),(7,607)],[(0,628),(512,628),(512,1024),(0,1024)]],
  [(0,170,165,440)],(628,628,628))}
def rooms():
    sheets={n:rd(D+f'oven-rooms-{n}.webp') for n in (2,3,4)}
    for j,(name,(pic,box,line,hole,things,green,foot)) in enumerate(ROOMS.items()):
        a=rd(A+pic+'.webp'); c=a[box[1]:box[3],box[0]:box[2]]; P=Pic(cv2.resize(c,(512,1024),interpolation=cv2.INTER_LANCZOS4)); Y,X=np.mgrid[:1024,:512]
        oven=P.poly(line); mouth=P.poly(hole,False); front=np.zeros_like(oven)
        for t in things: front|=P.poly(t)
        for g in green: front|=nd.binary_dilation(P.leaves(*g))
        far=~nd.binary_dilation(oven|front,iterations=8); keep=far|nd.binary_dilation(mouth,iterations=3)&~front
        for i,n in enumerate((2,3,4)):
            b=sheets[n][:,j*512:j*512+512]; r,cc,M=lay(P.a,b,keep); g=np.median(P.a[far],0)/np.median(r[far],0); print(f'{name}-{n}',round(cc,3),M.round(3).tolist(),g.round(3)); r*=1+(g-1)*.6
            m=np.where(nd.binary_dilation(oven,iterations=5),3,0); m[nd.binary_erosion(oven,iterations=6)]=1; o=(oven|nd.binary_dilation(nd.binary_opening(Pic(r.clip(0,255).astype('uint8')).grab(m,(0,0,512,1024)),iterations=2)))&~mouth&(Y<foot[i])
            if n==3: r=calm(r,(Y>(870 if name=='shop' else 570))&(Y<foot[i]),17)
            if name=='wide' and n==4: r[640:676,337:369]=r[640:676,370:402] # the repaint had its counter here: the base goes on behind the real one
            if name=='wide' and n==3: r[653:658]*=.62 # lower edge, above the old brick foot
            z=lambda q:cv2.resize(q.astype('float32'),(box[2]-box[0],box[3]-box[1]),interpolation=cv2.INTER_AREA); R=a.astype(float).copy(); O=np.zeros(a.shape[:2]); F=O.copy(); s=np.s_[box[1]:box[3],box[0]:box[2]]; R[s]=z(r); O[s]=z(o*((650-Y)/34).clip(0,1) if name=='wide' and n==2 else o); F[s]=z(front)
            cut(f'{name}-{n}',a,R,O,F)
if __name__=='__main__': closeup(); rooms()
