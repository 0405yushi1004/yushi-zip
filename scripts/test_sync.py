import tempfile,os,io,json
from email.message import Message
from unittest.mock import patch
from pathlib import Path
import sync
def test():
    old=os.getcwd()
    with tempfile.TemporaryDirectory() as tmp:
        os.chdir(tmp)
        try:
            Path('docs').mkdir()
            sync.INDEX.write_text('{"account":"yucherieno_","posts":[]}')
            node=dict(id="11",username="yucherieno_",timestamp="2026-12-24T20:00:00+0000",text="翻譯 #生日",media_type="CAROUSEL_ALBUM",children={"data":[{"id":"12"},{"id":"13"}]},permalink="https://www.threads.com/@yucherieno_/post/test")
            def graph(path,**args):
                if path=='me': return {'username':'yucherieno_'}
                if path=='me/threads':
                    if args.get('after'):return {'data':[dict(node,id='15',media_type="TEXT_POST",children={})]}
                    return {'data':[node],'paging':{'next':'https://graph.threads.net/?after=2'}}
                return dict(id=path,media_url='https://test.fbcdn.net/'+path)
            def fetch(url,**args):
                r=io.BytesIO(b'fixture')
                r.headers=Message()
                r.headers['Content-Type']='video/mp4' if url.endswith('13') else 'image/jpeg'
                return r
            with patch.object(sync,'graph',graph),patch.object(sync,'fetch',fetch):
                sync.sync()
                sync.sync()
                before=sync.INDEX.read_text()
                items=json.loads(before)['posts']
                assert len(items)==1 and items[0]['date']=='2026-12-25'
                assert items[0]['tags']==['生日'] and items[0]['media'][1]['video']
                assert Path('docs/media/12.jpg').exists() and Path('docs/media/13.mp4').exists()
                with patch.object(sync,'pages',lambda:[[]]):
                    sync.sync()
                    assert sync.INDEX.read_text()==before
        finally:os.chdir(old)
if __name__=='__main__':test()
