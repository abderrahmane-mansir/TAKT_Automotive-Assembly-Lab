"""Build tileable surface channels. Inputs in .qa/source, see ASSET_CREDITS.md."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageOps
src=Path(".qa/source")
out=Path("public/assets/textures")
def save(key,im):
    im.save(out/(key+".webp"),quality=91,method=5)
floor=ImageOps.grayscale(Image.open(src/"floor.jpg"))
save("floor",ImageOps.autocontrast(floor,cutoff=.05).point(lambda x: x*.5+112).convert("RGB"))
for key in ["n","arm"]:
    save("floor_"+key,Image.open(src/("floor_"+key+".jpg")))
N=512
rng=np.random.default_rng(102)
y,x=np.mgrid[0:N,0:N]
def noise(freq):
    a=rng.normal(size=(freq,freq))
    def blend(arr,k,axis):
        i=k.astype(int)
        return np.take(arr,i,axis)*(1-(k-i))+np.take(arr,(i+1)%freq,axis)*(k-i)
    k=np.arange(N)*freq/N
    return blend(blend(a,k,1).T,k,1).T
grit=noise(512)
cloud=noise(16)+.5*noise(64)
thread=np.sin(x*np.pi/2)*np.cos(y*np.pi/2)*np.sign(np.sin((x+y+.2)*np.pi/8))
leather=noise(90)+noise(153)*.62+grit*.32
brushed=rng.normal(size=(N,1))+.18*grit+.1*cloud
diamond=np.maximum(0,1-(np.abs((x+y)%64-32)/24)**2-(np.abs((x-y)%32-16)/5)**2)
hole=np.clip(5.5-np.hypot(x%16-8,y%16-8),0,1)
for key,h in dict(coat=grit*.4+.3*cloud,grain=leather,brushed=brushed,
                  twill=thread*1.4+.2*grit,plate=diamond*4,perforation=-hole*3).items():
    def rgb(a,b,c):
        return Image.fromarray(np.clip(np.stack([a,b,c],2),0,255).astype('uint8'))
    dx=(np.roll(h,1,1)-np.roll(h,-1,1))*.26
    dy=(np.roll(h,-1,0)-np.roll(h,1,0))*.26
    f=127/np.sqrt(dx*dx+dy*dy+1)
    save(key+"_n",rgb(128+dx*f,128+dy*f,128+f))
    save(key+"_arm",rgb(246+np.minimum(h,0)*(74 if key=="perforation" else 14),208+13*h+9*cloud,grit*0+255))
