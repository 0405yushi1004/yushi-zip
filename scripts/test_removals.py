"""Offline checks, using disposable data and no network."""
import json
import os
import tempfile
from pathlib import Path
from unittest.mock import patch
import removals
import sync

def test():
    with tempfile.TemporaryDirectory() as tmp:
        old=os.getcwd()
        os.chdir(tmp)
        try:
            Path('scripts').mkdir()
            Path('docs/media').mkdir(parents=True)
            for path in ('docs/media/22.jpg','docs/media/99.mp4','docs/media/33.png'):
                Path(path).write_bytes(b'sample')
            def post(pid,media,**extra):
                return dict(id=pid,pending=False,media=[{'src':'media/'+m} for m in media],timestamp='2026-01-03T00:00:00+08:00',**extra)
            archive={'account':'sample','comments':{},'posts':[post('1',['22.jpg','99.mp4'],seed='oldcode',api_id='11'),post('2',['22.jpg','33.png'])]}
            removals.INDEX.write_text(json.dumps(archive))
            with patch.object(removals,'removed_ids',return_value={'1'}):
                removals.cleanup()
                removals.cleanup()
            assert Path('docs/media/22.jpg').exists()
            assert not Path('docs/media/99.mp4').exists()
            assert Path('docs/media/33.png').exists()
            assert removals.aliases()=={'ids':['1','11'],'seeds':['oldcode']}
            rows=[dict(id=pid,username='sample',permalink='https://www.threads.com/@sample/post/'+code) for pid,code in [('11','unused'),('12','oldcode')]]
            with patch.object(sync,'graph',return_value={'username':'sample'}),patch.object(sync,'pages',return_value=[rows]):
                sync.sync()
            assert [p['id'] for p in json.loads(removals.INDEX.read_text())['posts']]==['2']
        finally:os.chdir(old)
if __name__=='__main__':test()
