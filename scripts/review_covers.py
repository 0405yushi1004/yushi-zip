"""Read-only measurements of current public archive thumbnails. No images are uploaded."""
import os,sys,re,hashlib,time,tempfile,json,subprocess
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from threading import Event, Lock
from collections import Counter
from urllib import error
from urllib.request import urlopen as fetch
import threading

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

def measure(rows,plan):
    base='https://celnrhxknhpprixkrztm.supabase.co/storage/v1/object/public/yushi-posts/archive/'
    sources={}
    for row in rows:
        for url in [row.get('featureThumb')]+[m.get('thumb') or m['src'] for m in row.get('media',[])]:
            if not url: continue
            if re.fullmatch(r'media/\d{1,32}(?:_tile\.webp|\.jpg)',url) or (url.startswith(base) and re.fullmatch(r'\d{1,32}-sm\.webp',url[len(base):])):
                sources[Path(url).name]=url
    with tempfile.TemporaryDirectory() as work:
        model=prepare(work)
        import cv2,numpy as np
        cv2.setNumThreads(1)
        local=threading.local()
        def analyze(im):
            h,w=im.shape[:2]
            gray=cv2.cvtColor(cv2.resize(im,(64,64),interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2GRAY)
            values=[w,h,round(gray.mean()),round(gray.std()),int(np.ptp(gray))]
            if not hasattr(local,'net'):
                local.net=cv2.FaceDetectorYN_create(model,'',(320,320),.68,.35,150)
            faces=[]
            for size in (352,576):
                k=size/max(w,h)
                small=cv2.resize(im,(max(1,round(w*k)),max(1,round(h*k))),interpolation=cv2.INTER_LINEAR)
                local.net.setInputSize((small.shape[1],small.shape[0]))
                found=local.net.detect(small)[1]
                if found is None:continue
                for f in found[:12]:
                    x,y,b,d=f[:4]/k
                    if b<9 or d<13: continue
                    x0,y0=max(0,int(x)),max(0,int(y))
                    x1,y1=min(w,int(x+b)),min(h,int(y+d))
                    if x1-x0<b*.78 or y1-y0<d*.8:continue
                    patch=cv2.cvtColor(cv2.resize(im[y0:y1,x0:x1],(64,76)),cv2.COLOR_BGR2GRAY)
                    sharp=cv2.Laplacian(cv2.GaussianBlur(patch,(3,3),.7),cv2.CV_32F).std()
                    face=[round((x+b/2)*1000/w),round((y+d/2)*1000/h),round(b*1000/w),round(d*1000/h),round(f[-1]*100),round(sharp*10),round(patch.mean()),round(patch.std()),1]
                    same=next((a for a in faces if abs(a[0]-face[0])<a[2]*.32 and abs(a[1]-face[1])<a[3]*.32),None)
                    if same:
                        count=same[-1]+1
                        if face[4]>same[4]:same[:]=face
                        same[-1]=count
                    else:faces.append(face)
            return values+sorted(faces,key=lambda a:-a[3])[:8]
        def check(name):
            try:
                url=sources[name]
                if url.startswith(base):
                    for attempt in range(2):
                        try:
                            with fetch(url,timeout=9) as r:raw=r.read(1100000)
                            break
                        except Exception:
                            if attempt:raise
                            time.sleep(.7)
                else:raw=(Path('docs')/url).read_bytes()
                info=analyze(cv2.imdecode(np.frombuffer(raw,np.uint8),cv2.IMREAD_COLOR))
                return name,info
            except Exception as e:return name,[type(e).__name__]
        with ThreadPoolExecutor(7) as pool:
            results=list(pool.map(check,sorted(sources)))
        for i in range(0,len(results),20):
            print('CoverStats',json.dumps(dict(results[i:i+20]),separators=(',',':')),flush=True)
        print('Checked covers',len(results),'errors',sum(len(v)<5 for k,v in results),flush=True)
        def screen(name):
            cap=cv2.VideoCapture('docs/media/'+name+'.mp4',cv2.CAP_FFMPEG,[cv2.CAP_PROP_N_THREADS,1])
            options={}
            try:
                if not cap.isOpened():return name,{}
                duration=cap.get(cv2.CAP_PROP_FRAME_COUNT)/max(1,cap.get(cv2.CAP_PROP_FPS))
                for f in (.08,.21,.38,.53,.68,.8,.91):
                    at=round(duration*f,3)
                    cap.set(cv2.CAP_PROP_POS_MSEC,at*1000)
                    ok,im=cap.read()
                    if ok:
                        metrics=analyze(im)
                        if len(metrics)>5:options[at]=metrics
            except Exception:pass
            finally:cap.release()
            return name,options
        # Limit alternate frame measurements to unframed, flat or uncertain local clips.
        queue=[k.split('_')[0] for k,v in results if k.endswith('_tile.webp') and
               (k not in plan['layout'] or len(v)<6 or v[3]<14)]
        with ThreadPoolExecutor(2) as pool:
            for name,options in pool.map(screen,queue[:125]):
                if options:print('ClipStats',name,json.dumps(options,separators=(',',':')),flush=True)
