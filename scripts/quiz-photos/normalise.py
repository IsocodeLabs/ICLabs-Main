# Same crop size, tone curve, colour cast, saturation limit and grain for every tile.
import sys, os, io
import numpy as np
from PIL import Image, ImageFilter
S=sys.argv[1]  # folder holding orig/<name>.jpg; writes v3/v3-<name>.webp
# name: (crop left, top, width) as fractions of the image; height follows from 4:5. target mean luminance.
P={'style-bold':(0.03,.1,.9,.24),'style-warm':(.03,.1,.94,.36),'style-minimal':(0.0,.07,1.0,.74),'style-editorial':(.08,.03,.84,.27),
'build-website':(.32,.0,.533,.50),'build-store':(.205,.0,.533,.44),'build-app':(.06,.2,.94,.40),'build-tool':(.26,.1,.47,.38)}
W,H=800,1000
def lum(a): return a@np.array([.2126,.7152,.0722])
os.makedirs(f'{S}/v3',exist_ok=True)
for n,(l,t,w,target) in P.items():
    im=Image.open(f'{S}/orig/{n}.jpg').convert('RGB'); cw=w*im.width; ch=cw*1.25
    y=min(t*im.height,im.height-ch); 
    assert y>=-1,(n,im.size)
    y=max(y,0); im=im.resize((W,H),Image.LANCZOS,box=(l*im.width,y,l*im.width+cw,min(y+ch,im.height)))
    a=np.asarray(im).astype(float)/255
    L=lum(a); lo,hi=np.percentile(L,[.5,99.5]); a=np.clip((a-lo*.8)/(hi-lo*.8),0,1)       # common black/white points
    g=1.0
    for _ in range(12): g*=1+(lum(a**g).mean()-target)*1.2
    a=a**np.clip(g,.65,1.5)
    L=lum(a)[...,None]; sat=np.abs(a-L).mean(); a=L+(a-L)*np.clip(.085/max(sat,1e-3),.93,1.12)  # pull saturation together
    L=np.clip(lum(a),0,1)[...,None]
    a=a+(1-L)**2*np.array([.012,.004,-.004])+L**2*np.array([.004,-.004,-.028])              # shared warm paper tint
    a=.03+a*.945                                                                          # soft blacks, off-white whites
    im=Image.fromarray((np.clip(a,0,1)*255).astype('uint8')).filter(ImageFilter.UnsharpMask(1.2,45,2))
    a=np.asarray(im).astype(float)+np.random.default_rng(7).normal(0,1.6,(H,W,1)); im=Image.fromarray(np.clip(a,0,255).astype('uint8'))
    for q in range(84,20,-3):
        b=io.BytesIO(); im.save(b,'WEBP',quality=q,method=6)
        if b.tell()<=60*1024: break
    open(f'{S}/v3/v3-{n}.webp','wb').write(b.getvalue()); print(n,im.size,b.tell()//1024,'KB q',q,'mean',round(lum(np.asarray(im)/255).mean(),2))
names=list(P); s=Image.new('RGB',(4*400+30,2*500+10),(244,240,232))
for i,n in enumerate(names): s.paste(Image.open(f'{S}/v3/v3-{n}.webp').resize((400,500),Image.LANCZOS),((i%4)*410,(i//4)*510))
s.save(f'{S}/v3-sheet.png')
