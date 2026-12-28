#!/usr/bin/env python3
"""Stage CC0 museum records and cutouts; publish only explicitly reviewed IDs.
Requires Pillow, numpy, scipy. Source downloads remain in an external work directory.
"""
import argparse, concurrent.futures, hashlib, html, io, json, re, time, shutil
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.parse import urlencode
import numpy as np
from PIL import Image, ImageOps, ImageDraw
from scipy import ndimage as ndi

ROOT=Path(__file__).resolve().parents[1]
LIB=ROOT/'public/library'
CC0='https://creativecommons.org/publicdomain/zero/1.0/'
def fetch(url):
    with urlopen(Request(url,headers={'User-Agent':'StickyStache/1.0 (CC0 museum image catalogue)'}),timeout=18) as r:
        return r.read(25*1024*1024+1)
def obj(url): return json.loads(fetch(url))
def cleveland(term):
    data=obj('https://openaccess-api.clevelandart.org/api/artworks/?'+urlencode({'q':term,'cc0':1,'has_image':1,'limit':35}))['data']
    for d in data:
        if d.get('share_license_status')!='CC0': continue
        media=(d.get('images') or {}).get('web') or {}
        if not media.get('url') or not d.get('url'): continue
        title=d.get('title','')
        if not re.search(r'\b'+re.escape(term)+r'(?:s|es)?\b',title,re.I): continue
        yield dict(recordId='cma-'+str(d['id']),sourceTitle=title,sourceUrl=d['url'],mediaUrl=media['url'],license='CC0',licenseUrl=CC0,author='; '.join(c.get('description','') for c in d.get('creators',[])) or 'Non renseigné par le musée',institution='Cleveland Museum of Art',type=d.get('type',''))
def met(term):
    base='https://collectionapi.metmuseum.org/public/collection/v1/'
    ids=obj(base+'search?'+urlencode({'q':term,'hasImages':'true','isPublicDomain':'true'})).get('objectIDs') or []
    for i in ids[:20]:
        d=obj(base+'objects/'+str(i))
        if d.get('isPublicDomain') is not True or not d.get('primaryImageSmall') or not d.get('objectURL'): continue
        if not re.search(r'\b'+re.escape(term)+r'(?:s|es)?\b',d.get('title',''),re.I): continue
        yield dict(recordId='met-'+str(i),sourceTitle=d['title'],sourceUrl=d['objectURL'],mediaUrl=d['primaryImageSmall'],license='CC0',licenseUrl=CC0,author=d.get('artistDisplayName') or 'Non renseigné par le musée',institution='The Metropolitan Museum of Art',type=d.get('classification',''))
def wikimedia(term):
    data=obj('https://commons.wikimedia.org/w/api.php?'+urlencode({'action':'query','format':'json','generator':'search','gsrnamespace':6,'gsrlimit':20,'gsrsearch':term+' filetype:bitmap','prop':'imageinfo','iiprop':'url|extmetadata','iiurlwidth':1024}))
    for d in data.get('query',{}).get('pages',{}).values():
        ii=(d.get('imageinfo') or [{}])[0]; m=ii.get('extmetadata',{})
        val=lambda k:m.get(k,{}).get('value','')
        if val('LicenseShortName').strip().upper()!='CC0' or not ii.get('descriptionurl') or not ii.get('thumburl'):continue
        if not val('LicenseUrl').startswith(('https://creativecommons.org/publicdomain/zero/1.0','http://creativecommons.org/publicdomain/zero/1.0')):continue
        yield dict(recordId='commons-'+str(d['pageid']),sourceTitle=d['title'],sourceUrl=ii['descriptionurl'],mediaUrl=ii['thumburl'],license='CC0',licenseUrl=CC0,author=html.unescape(re.sub('<[^>]+>','',val('Artist'))) or 'Non renseigné',institution='Wikimedia Commons',type='image')
def cut(raw):
    im=ImageOps.exif_transpose(Image.open(io.BytesIO(raw))).convert('RGBA')
    im.thumbnail((1024,1024),Image.Resampling.LANCZOS)
    a=np.asarray(im).copy()
    if a[:,:,3].min()<16 and np.mean(a[:,:,3]<250)>.01:
        return im.crop(im.getbbox()) if im.getbbox() else None
    rgb=a[:,:,:3].astype(float); h,w=rgb.shape[:2]
    # Fit smoothly varying backdrop to a narrow border. Flood only contiguous backdrop.
    border=np.zeros((h,w),bool); border[:3,:]=border[-3:,:]=True; border[:,:3]=border[:,-3:]=True
    yy,xx=np.mgrid[0:h,0:w]; X=np.stack([np.ones((h,w)),xx/max(w-1,1),yy/max(h-1,1)],axis=-1)
    co=np.linalg.lstsq(X[border],rgb[border],rcond=None)[0]; bg=X@co
    diff=np.linalg.norm(rgb-bg,axis=2); noise=np.percentile(diff[border],80)
    if noise>37:return None
    threshold=max(13,min(42,noise*2.2+6))
    near=diff<threshold
    seed=border&near
    back=ndi.binary_propagation(seed,mask=near)
    fg=~back
    lab,n=ndi.label(fg)
    sizes=np.bincount(lab.ravel()); sizes[0]=0
    if not n:return None
    # Retain true detached details; discard tiny border noise.
    keep=np.where(sizes>=max(35,sizes.max()*.007))[0]
    fg=np.isin(lab,keep)
    coverage=fg.mean()
    if not .035<coverage<.88 or np.mean(fg[border])>.16:return None
    # Feather only the matte edge; transparent pixels are zeroed by WebP.
    alpha=ndi.gaussian_filter(fg.astype(float),.5)
    a[:,:,3]=np.uint8(np.clip(alpha*255,0,255));a[a[:,:,3]<5,3]=0
    out=Image.fromarray(a)
    return out.crop(out.getbbox()) if out.getbbox() else None
def process(subject,work,providers):
    cat,term,fr=subject; done=[]
    for provider in providers:
        try:
            records=provider(term)
            for d in records:
                if len(done)>=3:break
                key=d['recordId']; path=work/(key+'.webp'); meta=work/(key+'.json')
                if meta.exists():continue
                try:
                    raw=fetch(d['mediaUrl']); out=cut(raw)
                    if out is None or min(out.size)<100: continue
                    out.save(path,'WEBP',quality=83,method=4)
                    d.update(name={'fr':fr,'en':term.capitalize()},category=cat,tags=[term,cat,'vintage',d['type']],width=out.width,height=out.height,sha256=hashlib.sha256(raw).hexdigest())
                    meta.write_text(json.dumps(d,ensure_ascii=False))
                    done.append(key)
                except Exception as e: print(key,str(e)[:100],flush=True)
        except Exception as e:print(provider.__name__,term,str(e)[:100],flush=True)
    print(term,done,flush=True)
def contact(work):
    files=sorted(work.glob('*.json')); cols=7
    for start in range(0,len(files),49):
        batch=files[start:start+49]; sheet=Image.new('RGB',(cols*160,((len(batch)+cols-1)//cols)*151),'#e2dfd8'); draw=ImageDraw.Draw(sheet)
        for i,p in enumerate(batch):
            d=json.loads(p.read_text()); im=Image.open(p.with_suffix('.webp')).convert('RGBA'); im.thumbnail((152,120)); x=i%cols*160;y=i//cols*151
            sheet.paste(im,(x+(160-im.width)//2,y),im);draw.text((x+3,y+121),p.stem,fill='black');draw.text((x+3,y+134),d['name']['en'][:24],fill='black')
        sheet.save(work/f'contact-{start//49}.jpg')
def publish(work,review):
    reviewed=json.loads(review.read_text())
    catalog=[]; hashes=set()
    for entry in reviewed:
        key=entry['record']; d=json.loads((work/(key+'.json')).read_text()); d.update(name=entry['name'],category=entry['category'])
        if d['sha256'] in hashes or d['license']!='CC0' or d['licenseUrl']!=CC0 or not d['sourceUrl']:continue
        hashes.add(d['sha256']); im=Image.open(work/(key+'.webp')).convert('RGBA')
        slug=re.sub('[^a-z0-9-]+','-',d['name']['en'].lower()); id=slug+'-'+key
        image='fragments/'+id+'.webp';thumb='thumbnails/'+id+'.webp'
        for f in (image,thumb): (LIB/f).parent.mkdir(parents=True,exist_ok=True)
        shutil.copyfile(work/(key+'.webp'),LIB/image); im.thumbnail((192,192),Image.Resampling.LANCZOS);im.save(LIB/thumb,'WEBP',quality=76,method=3)
        catalog.append({k:v for k,v in d.items() if k not in ('sha256','type')}|dict(id=id,image=image,thumbnail=thumb,pivot={'x':.5,'y':.5},anchors=[]))
    (LIB/'catalog.json').write_text(json.dumps(catalog,ensure_ascii=False,indent=2)+'\n')
    print('Published',len(catalog))
if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('--work',type=Path,required=True);a.add_argument('--publish',type=Path);a.add_argument('--providers',default='cleveland');a.add_argument('--workers',type=int,default=5);a.add_argument('--contact-only',action='store_true');args=a.parse_args();args.work.mkdir(parents=True,exist_ok=True)
    if args.publish:publish(args.work,args.publish)
    elif args.contact_only:contact(args.work)
    else:
        subjects=[(c,t,f) for c,group in json.loads((ROOT/'scripts/subjects.json').read_text()).items() for t,f in group.items()]
        providers=[{'cleveland':cleveland,'met':met,'wikimedia':wikimedia}[p] for p in args.providers.split(',')]
        with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as pool:list(pool.map(lambda s:process(s,args.work,providers),subjects))
        contact(args.work)
