"""One-off, owner-selected thumbnail improvements. Only publish small stills."""
import os,sys,re,hashlib,time,tempfile,json,subprocess
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from threading import Event, Lock
from collections import Counter
from urllib import error
from sync import graph,fetch,numeric,get_asset,ROOT

def prepare(work):
    requirements=Path(work,'requirements.txt')
    requirements.write_text('''numpy==2.3.5 --hash=sha256:8cba086a43d54ca804ce711b2a940b16e452807acebe7852ff327f1ecd49b0d4 --hash=sha256:0d8163f43acde9a73c2a33605353a4f1bc4798745a8b1d73183b28e5b435ae28 --hash=sha256:11e06aa0af8c0f05104d56450d6093ee639e15f24ecf62d417329d06e522e017 --hash=sha256:fffe29a1ef00883599d1dc2c51aa2e5d80afe49523c261a74933df395c15c520
opencv-python-headless==4.11.0.86 --hash=sha256:0e0a27c19dd1f40ddff94976cfe43066fbbe9dfbb2ec1907d66c19caef42a57b
''')
    subprocess.run([sys.executable,'-m','pip','install','--target',work,'--only-binary=:all:','--disable-pip-version-check','--require-hashes','--no-deps','-q','-r',str(requirements)],env={'PATH':os.environ['PATH'],'HOME':work},check=True,timeout=100)
    with fetch('https://media.githubusercontent.com/media/opencv/opencv_zoo/main/models/face_detection_yunet/face_detection_yunet_2023mar.onnx',timeout=25) as res:
        b=res.read(250000)
    if hashlib.sha256(b).hexdigest()!='8f2383e4dd3cfbb4553ea8718107fc0423210dc964f9f4280604804ed2552fa4':
        raise ValueError('unexpected detector version')
    path=Path(work,'detector.onnx');path.write_bytes(b)
    sys.path.insert(0,work)
    return str(path)

def refine(rows,keys,send):
    from threading import local
    targets=json.loads(Path('scripts/recheck.json').read_text())
    hot=set(json.loads((ROOT/'popular.json').read_text())['ids'])
    queue=[p for p in rows if p['id'] in keys and p['id'] in targets and not p.get('media') and (p.get('featureThumb') or '').endswith('/'+targets[p['id']][0])]
    queue.sort(key=lambda p:(p['id'] not in hot,targets[p['id']][1]))
    if not queue:return
    print('Reviewing',len(queue),'existing stills')
    with tempfile.TemporaryDirectory() as work:
        model=prepare(work)
        import cv2
        cv2.setNumThreads(1)
        t=local();stop=Event();write=Lock();end=time.monotonic()+940
        def rate(im):
            if not hasattr(t,'net'):t.net=cv2.FaceDetectorYN_create(model,'',(320,320),.78,.35,100)
            h,w=im.shape[:2];s=min(1,400/max(h,w))
            small=cv2.resize(im,(round(w*s),round(h*s)))
            t.net.setInputSize((small.shape[1],small.shape[0]))
            faces=t.net.detect(small)[1]
            best=0
            for f in ([] if faces is None else faces):
                x,y,b,d=[int(q/s) for q in f[:4]]
                if b<32 or d<43 or y<0 or x<0 or x+b>w or y+d>h:continue
                crop=cv2.cvtColor(cv2.resize(im[y:y+d,x:x+b],(76,94),interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2GRAY)
                light=min(1,crop.mean()/88,(255-crop.mean())/52,crop.std()/32)
                sharp=cv2.Laplacian(cv2.GaussianBlur(crop,(3,3),.65),cv2.CV_32F).std()
                if light<.48 or sharp<4:continue
                q=f[-1]*18+min(1,d/116)**.65*20+min(1,d/h/.34)*9+min(1,sharp/14)*21+light*10+min(1,(f[6]-f[4])/s/b*2.45)*7+max(0,1-1.9*abs((x+b*.5)/w-.5))*8+min(1,y/d*2,(h-y-d)/d*4)*7
                best=max(q,best)
            return best
        def check(row):
            if stop.is_set() or time.monotonic()>end:return 'deferred'
            root=numeric(row['id'])
            try:
                node=graph(numeric(row.get('api_id') or root),fields='id,media_type,media_url,children')
                children=node.get('children') or {}
                parts=children.get('data',[]) if isinstance(children,dict) else children
                best=None;score=max(62,targets[root][1]+9)
                with tempfile.TemporaryDirectory(dir=work) as tmp:
                    quota=[64000000,end]
                    for part in (parts or [node])[:3]:
                        if stop.is_set() or time.monotonic()>end:break
                        try:asset=get_asset(part,quota,Path(tmp))
                        except (ValueError,KeyError):continue
                        path=str(Path(tmp)/Path(asset['src']).name)
                        def test(im):
                            nonlocal best,score
                            if im is None:return
                            h,w=im.shape[:2];scale=min(1,640/max(w,h))
                            if scale<1:im=cv2.resize(im,(round(w*scale),round(h*scale)),interpolation=cv2.INTER_AREA)
                            q=rate(im)
                            if q>score:score=q;best=im
                        if not asset['video']:test(cv2.imread(path))
                        else:
                            cap=cv2.VideoCapture(path,cv2.CAP_FFMPEG,[cv2.CAP_PROP_N_THREADS,1])
                            try:
                                n=cap.get(cv2.CAP_PROP_FRAME_COUNT)
                                for pos in (.10,.32,.53,.75,.89):
                                    if n<=0 or score>=88 or stop.is_set():break
                                    cap.set(cv2.CAP_PROP_POS_FRAMES,int(n*pos))
                                    test(cap.read()[1])
                            finally:cap.release()
                        if best is not None and score>=80:break
                    if best is None:return 'keep'
                    target=Path(tmp,root+'0029-sm.webp')
                    if not cv2.imwrite(str(target),best,[cv2.IMWRITE_WEBP_QUALITY,82]) or target.stat().st_size>78000:return 'keep'
                    with write:
                        if stop.is_set():return 'deferred'
                        row['featureThumb']=send(target,root,root)
                    return 'replaced'
            except error.HTTPError as e:
                if e.code in (401,423,429,507):stop.set()
                return 'http'+str(e.code)
            except RuntimeError as e:
                if 'HTTP 429' in str(e) or 'HTTP 401' in str(e):stop.set()
                return 'api'
            except Exception as e:return type(e).__name__
        counts=Counter()
        with ThreadPoolExecutor(5) as pool:
            for i,r in enumerate(pool.map(check,queue)):
                counts[r]+=1
                if i%40==39:print('Thumbnail pass:',dict(counts))
                if i==39 and counts['api']>=35:stop.set()
        print('Thumbnail result:',dict(counts))
