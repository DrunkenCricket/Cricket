import sys, numpy as np
from PIL import Image
from scipy import ndimage
U="/mnt/user-data/uploads/"
def green(im):
    a=np.asarray(im.convert("RGB")).astype(float); r,g,b=a[...,0],a[...,1],a[...,2]
    m=np.maximum(r,b); sp=g-m
    alpha=1-np.clip((sp-25)/90,0,1)
    g2=np.minimum(g,m+ (g-m)*0.15)  # despill
    out=np.dstack([r,np.where(sp>0,g2,g),b,alpha*255]).astype(np.uint8)
    # drop black grid lines / specks: keep only big components
    return Image.fromarray(out,"RGBA")
def checker(im, lo=228):
    a=np.asarray(im.convert("RGB")).astype(int)
    mx=a.max(2); mn=a.min(2)
    bgish=(mn>=lo)&((mx-mn)<=10)
    lab,_=ndimage.label(bgish)
    edge=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
    bg=np.isin(lab,list(edge))
    alpha=np.where(bg,0,255).astype(float)
    alpha=ndimage.gaussian_filter(alpha,0.8)
    return Image.fromarray(np.dstack([a,alpha]).astype(np.uint8),"RGBA")
def black(im):
    a=np.asarray(im.convert("RGB")).astype(int)
    bg=a.max(2)<14
    lab,_=ndimage.label(bg); edge=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
    alpha=np.where(np.isin(lab,list(edge)),0,255).astype(float); alpha=ndimage.gaussian_filter(alpha,0.8)
    return Image.fromarray(np.dstack([a,alpha]).astype(np.uint8),"RGBA")
def clean(rgba, minfrac=0.02):
    a=np.asarray(rgba).copy(); al=a[...,3]>40
    lab,n=ndimage.label(al)
    if n:
        sizes=ndimage.sum(al,lab,range(1,n+1)); keep=[i+1 for i,s in enumerate(sizes) if s>=minfrac*sizes.max()]
        a[...,3]=np.where(np.isin(lab,keep),a[...,3],0)
    im=Image.fromarray(a,"RGBA"); return im.crop(im.getbbox())
def save(im,name,maxd=360):
    im.thumbnail((maxd,maxd),Image.LANCZOS)
    q=im.quantize(256,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.NONE)
    q.save(f"out/{name}.png",optimize=True); print(name, im.size)
import os; os.makedirs("out",exist_ok=True)
grid=Image.open(U+"93a25d57-image.png")
cell=lambda c,r: grid.crop((c*307+8, r*512+8, (c+1)*307-6, (r+1)*512-6))
save(clean(green(Image.open(U+"693cec6a-image.png"))),"horns",440)
save(clean(green(cell(1,0))),"head")
save(clean(green(Image.open(U+"f2cccbd4-image.png"))),"eyes",320)
save(clean(green(Image.open(U+"a0d0ffe6-image.png"))),"nose",160)
save(clean(green(Image.open(U+"f499dc23-image.png"))),"neck",300)
save(clean(green(cell(1,1))),"arms",120)
save(clean(green(cell(2,1))),"hand",200)
save(clean(green(cell(3,1))),"feet",180)
save(clean(green(cell(4,1))),"gear",420)
save(clean(green(cell(4,0)),0.001),"cigar",220)
save(clean(checker(Image.open(U+"edac36a9-image.png"))),"mouth",240)
save(clean(checker(Image.open(U+"e31e65a9-image.png"))),"eyes_fire",320)
save(clean(checker(Image.open(U+"2d04a705-image.png"),200)),"snout",240)
save(clean(checker(Image.open(U+"6ca85702-image.png"))),"beard",300)
save(clean(black(Image.open(U+"6c75653a-image.png"))),"face",360)
