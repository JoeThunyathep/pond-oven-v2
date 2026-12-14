"""Cut the pictures of the kitchen release (flours, shop icons of flours and ovens, finishing, cleaning) from art-src/sheets/k3-*.webp (prompts: art-src/prompt-kitchen.md).

    uv run --with Pillow --with numpy --with scipy python tools/art/build_kitchen.py          # write the files
    uv run --with Pillow --with numpy --with scipy python tools/art/build_kitchen.py ref DIR  # the style pictures to attach to the prompts"""
import sys
from build_toppings import *
def grid(r,cols,rows,c,least=30): # everything whose middle lies in cell c
    h,w=r.shape[:2]; lab,n=nd.label(nd.binary_dilation(r[...,3]>40,iterations=1)); ids=range(1,n+1); sz=nd.sum(r[...,3]>40,lab,ids)
    keep=[i for i,(y,x) in zip(ids,nd.center_of_mass(lab>0,lab,ids)) if sz[i-1]>least and int(y*rows/h)*cols+int(x*cols/w)==c]
    o=r.copy(); o[...,3]*=np.isin(lab,keep); ys,xs=np.where(o[...,3]>20); return o[ys.min():ys.max()+1,xs.min():xs.max()+1]
def light(f): # drawn with light on black: the brighter, the less see-through
    a=np.asarray(Image.open(D+f+'.webp').convert('RGB')).astype(float); al=((a.max(-1)-14)/200).clip(0,1); al[nd.binary_opening(al>0,iterations=1)==0]=0
    return np.dstack([(a/np.maximum(al,.04)[...,None]).clip(0,255)*.85+255*.15,al*255])
def fine(f): # for pieces with no blue (or magenta) of their own: the backdrop is taken out by its share in every pixel, also between bristles and stalks
    a=np.asarray(Image.open(D+f+'.webp').convert('RGB')).astype(float); bg=np.median(a[:12].reshape(-1,3),axis=0); blue=bg[0]<99
    q=lambda v:v[...,2]-np.maximum(v[...,0],v[...,1]) if blue else np.minimum(v[...,0],v[...,2])-v[...,1]
    al=1-(q(a)/q(bg)*1.06).clip(0,1); al=((al-.06)/.9).clip(0,1); v=((a-bg*(1-al[...,None]))/np.maximum(al,.05)[...,None]).clip(0,255); s=(v[...,2]-v[...,1] if blue else q(v)).clip(0)
    for c in ((2,) if blue else (0,2)): v[...,c]-=s
    return np.dstack([v.clip(0,255),al*255])
def save(im,f,q=86):
    os.makedirs(os.path.dirname(A+f),exist_ok=True); im.save(A+f+'.webp',quality=q,alpha_quality=92,method=6); print(f,im.size,os.path.getsize(A+f+'.webp')//1024,'KB')
def glass(a,lo): # oil and sauce let the ground through, their highlights don't
    L=a[...,:3]@[.3,.59,.11]; a=a.copy(); a[...,3]*=lo+(1-lo)*((L-195)/40).clip(0,1); return a
def build():
    S=sheet('k3-oven-icons')
    for i in range(4): save(fit(grid(S,2,2,i),240),f'shop/perk-oven-{i+1}')
    S=sheet('k3-flour')
    for i in range(4): c=grid(S,2,2,i); save(fit(c,240),f'shop/perk-flour-{i+1}'); save(fit(c,400),f'flours-{i}')
    S=fine('k3-finish'); R=sheet('k3-redo'); C=sheet('k3-clean')
    save(fit(grid(S,3,2,0),400),'finish/oil'); p=fit(grid(R,2,2,0),400); save(p,'finish/oil-pour'); al=np.asarray(p)[...,3]>128; ys,xs=np.where(al); k=np.argmax(ys-xs*.6); print('   spout tip at',xs[k],ys[k])
    save(fit(grid(S,3,2,2),300),'finish/herbs')
    for i in range(3): save(fit(grid(S,3,2,3+i),200),f'finish/herb-{i}')
    save(fit(glass(grid(fine('k3-drizzle'),1,1,0),.86),640),'finish/drizzle')
    for i,(n,w) in enumerate((('cloth',380),('cloth-wipe',360),('sponge',340),('foam',300))): save(fit(grid(C,3,2,i),w),'clean/'+n)
    T=fine('k3-stain')
    for i in (0,1): save(fit(glass(grid(T,2,1,i),.9),300),f'clean/stain-{i}')
    for i in (0,1): save(fit(grid(R,2,2,2+i,1000),300),f'clean/crumbs-{i}') # (the smallest ones had four lobes, like a sparkle)
    B=light('k3-bubbles')
    for i,w in enumerate((220,100,280)): save(fit(grid(B,3,1,i),w),f'clean/bubble-{i}')
    # what is left on the plate: a layer for every plate, and today's plate with it
    P=Image.open(A+'plate.webp').convert('RGBA'); m=fit(glass(grid(fine('k3-mess'),1,1,0),.9),round(P.width*.71)); L=Image.new('RGBA',P.size); L.paste(m,((P.width-m.width)//2,(P.height-m.height)//2)); save(L,'plate-mess'); P.alpha_composite(L); save(P,'plate-dirty',90)
def ref(d):
    for n,bg in (('magenta',(255,0,255)),('blue',(0,0,255)),('black',(0,0,0))):
        sh=Image.new('RGB',(1500,1000),bg)
        for i,f in enumerate(('bowls-1','shop/perk-herb','cheese-bowl','shop/decor-lotus','plate','shop/perk-goldplate')): im=fit(np.asarray(Image.open(A+f+'.webp').convert('RGBA')).astype(float),400); sh.paste(im,(i%3*500+250-im.width//2,i//3*500+250-im.height//2),im)
        sh.save(f'{d}/style-{n}.png')
if __name__=='__main__': ref(sys.argv[2]) if sys.argv[1:2]==['ref'] else build()
