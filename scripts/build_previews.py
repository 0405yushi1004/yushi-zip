"""Build the public preview cache in the Pages artifact only."""
from pathlib import Path
import gzip, json, re, subprocess, shutil, concurrent.futures
root=Path('docs')
data=json.loads((root/'archive.json').read_text())
rows=[item for post in data['posts'] for item in [post,*post.get('replies',[])]]
clips={m['src'] for item in rows for m in item.get('media',[]) if m.get('video') and not m.get('thumb') and re.fullmatch(r'media/\d+\.mp4',m.get('src',''))}
def still(src):
    dest=Path(src).with_name(Path(src).stem+'_tile.webp')
    if not (root/src).is_file():return None
    try:
        result=subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-threads','1','-protocol_whitelist','file,pipe','-ss','0.1','-i',str(root/src),'-frames:v','1','-an','-vf','scale=360:360:force_original_aspect_ratio=decrease','-c:v','libwebp','-quality','71','-f','webp','pipe:1'],capture_output=True,timeout=12,check=True)
        if result.stdout[8:12]!=b'WEBP' or len(result.stdout)>48000:return None
        (root/dest).write_bytes(result.stdout)
        return str(dest)
    except (OSError,subprocess.SubprocessError):
        return None
if shutil.which('ffmpeg'):
    with concurrent.futures.ThreadPoolExecutor(3) as pool:
        thumbs=dict(zip(clips,pool.map(still,clips)))
    for item in rows:
        for m in item.get('media',[]):
            if not m.get('thumb') and thumbs.get(m['src']):m['thumb']=thumbs[m['src']]
    print('Static video previews:',sum(bool(v) for v in thumbs.values()),'of',len(clips))
raw=json.dumps(data,ensure_ascii=False,separators=(',',':')).encode()
packed=gzip.compress(raw,compresslevel=6,mtime=0)
(root/'archive.bin').write_bytes(packed)
print('Archive bytes:',len(raw),'compressed:',len(packed))
