"""Build the public preview cache in the Pages artifact only."""
from pathlib import Path
import os, gzip, json, re, subprocess, shutil, concurrent.futures
root=Path('docs')
data=json.loads((root/'archive.json').read_text())
rows=[item for post in data['posts'] for item in [post,*post.get('replies',[])]]
# Selected moments are keyed by the original local video, never by list position.
plan=json.loads(Path('scripts/preview-crops.json').read_text())
moments=plan['times']
clips={m['src'] for item in rows for m in item.get('media',[]) if m.get('video') and (not m.get('thumb') or Path(m['src']).stem in moments) and re.fullmatch(r'media/\d+\.mp4',m.get('src',''))}
def still(src):
    dest=Path(src).with_name(Path(src).stem+'_tile.webp')
    if not (root/src).is_file():return None
    timestamp=moments.get(Path(src).stem)
    for at,size,quality in ([(timestamp,600,82),(timestamp,480,75)] if timestamp is not None else [])+[(0.1,360,71)]:
        try:
            scale=f"scale='min(iw,{size})':'min(ih,{size})':force_original_aspect_ratio=decrease:force_divisible_by=2"
            result=subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-threads','1','-filter_threads','1','-protocol_whitelist','file,pipe','-ss',str(at),'-i',str(root/src),'-frames:v','1','-an','-vf',scale,'-c:v','libwebp','-quality',str(quality),'-f','webp','pipe:1'],capture_output=True,timeout=12,check=True)
            if result.stdout[8:12]!=b'WEBP' or len(result.stdout)>58000:continue
            (root/dest).write_bytes(result.stdout)
            return str(dest),at==timestamp
        except (OSError,subprocess.SubprocessError):continue
    return None
if shutil.which('ffmpeg'):
    with concurrent.futures.ThreadPoolExecutor(3) as pool:
        thumbs=dict(zip(clips,pool.map(still,clips)))
    for item in rows:
        for m in item.get('media',[]):
            tile=thumbs.get(m['src'])
            if tile:
                path,selected=tile
                if not selected and Path(m['src']).stem in moments:
                    plan['layout'].pop(Path(path).name,None)
                if selected or not m.get('thumb'):m['thumb']=path
    print('Selected video moments:',sum(1 for t in thumbs.values() if t and t[1]),'of',len(moments))
    print('Static video previews:',sum(bool(v) for v in thumbs.values()),'of',len(clips))
# Ship only hints for stills that are still in this build.
present={Path(s).name for item in rows for s in [item.get('featureThumb'),*[m.get('thumb') or m.get('src') for m in item.get('media',[])]] if s}
data['previewLayout']={k:v for k,v in plan['layout'].items() if k in present}
print('Framing hints:',len(data['previewLayout']))
raw=json.dumps(data,ensure_ascii=False,separators=(',',':')).encode()
packed=gzip.compress(raw,compresslevel=6,mtime=0)
(root/'archive.bin').write_bytes(packed)
print('Archive bytes:',len(raw),'compressed:',len(packed))

# The uncompressed fallback needs the same video thumbnails and framing as archive.bin.
(root/'archive.json').write_bytes(raw)
if os.getenv('GITHUB_EVENT_NAME')=='push' and json.loads(Path(os.environ['GITHUB_EVENT_PATH']).read_text()).get('head_commit',{}).get('message')=='Check public cover framing and align the uncompressed archive':
    try:
        from review_covers import measure
        measure(rows,plan)
    except Exception as e:
        print('Review not available',type(e).__name__,str(e)[:160])
