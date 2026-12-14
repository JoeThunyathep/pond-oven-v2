"""Cut the home-page logo and the hanging shop sign from their magenta sheets (art-src/sheets/ui-logo-*.webp, ui-shop-sign.webp).

    uv run --with Pillow --with numpy --with scipy python tools/art/build_ui.py

Writes assets/img/ui/logo.webp and shop-sign.webp, and tools/out/logo.png: every candidate on the kitchen wall at 220 and 180 px, and the
chosen one on dark, light and coral."""
import os, pathlib
from lib import *
W=str(pathlib.Path(__file__).resolve().parents[2])+'/'; D=W+'art-src/sheets/'; A=W+'assets/img/'; OUT=W+'tools/out/'; os.makedirs(OUT,exist_ok=True)
CHOSEN='d'
def cut(f,w,holes=40):
    r=key2(Image.open(D+f)); al=r[...,3]; lab,n=nd.label(al>40); sz=nd.sum(al>40,lab,range(1,n+1)); r[...,3]=np.where(lab==np.argmax(sz)+1,al,np.where(nd.binary_dilation(lab==np.argmax(sz)+1,iterations=3),al,0))
    ys,xs=np.where(r[...,3]>20); im=Image.fromarray(r[ys.min():ys.max()+1,xs.min():xs.max()+1])
    p=np.asarray(im).astype('float32').copy(); p[...,:3]*=p[...,3:]/255; h=round(im.height*w/im.width)
    o=np.dstack([np.array(Image.fromarray(p[...,i]).resize((w,h),Image.LANCZOS)) for i in range(4)]); a=o[...,3:].clip(0,255); o[...,:3]=np.where(a>0,o[...,:3]*255/np.maximum(a,1e-3),0); o[...,3:]=a
    return Image.fromarray(o.clip(0,255).astype('uint8'))
if __name__=='__main__':
    L={k:cut(f'ui-logo-{k}.webp',1100) for k in 'bcd'}; S=cut('ui-shop-sign.webp',900)
    # the logo on the home page is made by logo.py since 2026-12-15 (art-src/brand/pond-oven-logo.png): only the sign is written here
    S.save(A+'ui/shop-sign.webp',quality=90,method=6); print('logo',L[CHOSEN].size,'sign',S.size)
    a=np.asarray(S)[...,3][0]>128; print('ropes at the top edge, x:',[(int(q[0]),int(q[-1])) for q in np.split(np.where(a)[0],np.where(np.diff(np.where(a)[0])>3)[0]+1)])
    wall=Image.open(A+'bg-shop.webp').convert('RGB'); sh=Image.new('RGB',(1800,1500),(225,120,100))
    for i,k in enumerate('bcd'):
        c=wall.crop((150,120,750,620)).copy(); lw=440; im=L[k].resize((lw,round(L[k].height*lw/L[k].width)),Image.LANCZOS); s=S.resize((360,round(S.height*360/900)),Image.LANCZOS); c.paste(s,(120,20+im.height-22),s); c.paste(im,(80,20),im); sh.paste(c,(i*600,0))
        c=wall.resize((450,675)).crop((0,60,450,360)).copy()
        for w,x in ((220,10),(180,250)): im=L[k].resize((w,round(L[k].height*w/L[k].width)),Image.LANCZOS); c.paste(im,(x,60),im)
        sh.paste(c,(i*600+75,510))
    for i,bg in enumerate([(34,26,30),(255,250,240),(224,112,92)]):
        c=Image.new('RGB',(600,680),bg); im=L[CHOSEN].resize((560,round(L[CHOSEN].height*560/1100)),Image.LANCZOS); c.paste(im,(20,10),im); s=S.resize((560,round(S.height*560/900)),Image.LANCZOS); c.paste(s,(20,460),s); sh.paste(c,(i*600,820))
    sh.save(OUT+'logo.png')
