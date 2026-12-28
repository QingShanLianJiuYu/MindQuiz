"""Offline evidence checks. This program never opens a browser."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import struct

HERE = Path(__file__).resolve().parent
RUNS = ('before', 'after', 'webkit')
if not __debug__:
    raise RuntimeError('Enable assertions to check this record')

def read(path):
    return json.loads(path.read_bytes())

def digest(data):
    return sha256(data).hexdigest()

def png(data):
    assert data[:8] == b'\x89PNG\r\n\x1a\n'
    assert data[-12:] == b'\0\0\0\0IEND\xaeB\x60\x82'
    return dict(pixels=list(struct.unpack_from('>II', data, 16)), sha256=digest(data))

def artifact(folder, manifest='artifact-manifest.json'):
    data = (folder / manifest).read_bytes()
    files = {}
    for row in json.loads(data)['files']:
        f = (folder / row['path']).resolve()
        assert f.is_relative_to(folder.resolve())
        raw = f.read_bytes()
        assert len(raw) == row['bytes'] and digest(raw) == row['sha256']
        files['/' + row['path']] = row['sha256']
    return dict(manifest=digest(data), files=len(files)), files

def log(path):
    # Preserve article boundaries. Ignore differences in browser whitespace.
    rows = [json.loads(s) for s in path.read_bytes().splitlines() if s.strip()]
    meta = rows[0]
    start = {k:meta[k] for k in ('engine','version','manifest')}
    cards, cases = {}, {}
    for row in rows[1:]:
        if 'body' in row:
            assert row['answer'] not in cards
            cards[row['answer']] = [' '.join(t.split()) for t in row['body']]
        if 'pass' in row:
            code = row['answer']
            assert row['pass'] is True and code not in cases
            assert len(cards[code]) == len(row['keys'].split())
            cases[code] = dict(test=row['id'], score=row['score'], top=row['keys'].split(),
                               near=row['near'].split(), text=digest('\n'.join(cards[code]).encode()))
    end = rows[-1]
    done = 'matched' in end
    start.update(completed=len(cases), closed=done,
                 expanded=next((r['expanded'] for r in rows if 'expanded' in r), None))
    if done:
        assert end['errors'] == [] and len(cases) == len(cards) == 11
        watched = end['matched']
        assert all(k in watched for k in ('/js/candidate-entry.js','/js/productContent.js',
                                          '/js/productView.js','/js/quizModal.js','/css/product-candidate.css'))
        start.update(matched=len(watched), errors=0,
                     servedSha256=digest(json.dumps(watched,sort_keys=True,separators=(',',':')).encode()))
    return start, cases, cards, end.get('matched', {})

def verify(book, parent, sources=None, logs=None):
    assert digest((HERE/'record.mjs').read_bytes()) == book['recorderSha256']
    matrix = book['cases']
    assert len(matrix) == 11
    assert {c for c,r in matrix.items() if r['test']=='spirit-animal'} == {
        '1222223241','2241314113','3421422313','1222223141','1111113311','1113113424','3231314444'}
    assert set(matrix) >= {'344134','11111','111112','1114331'}
    for code,row in matrix.items():
        assert (row['before'] != row['after']) == (row['test']=='spirit-animal'), code
        if row['webkit'] is not None:
            assert row['after']==row['webkit'], code
    for key in RUNS:
        meta = book['runs'][key]
        assert meta['completed'] == sum(r[key] is not None for r in matrix.values())
        assert meta['engine']==('webkit' if key=='webkit' else 'chromium')
        if meta['closed']:
            assert meta['completed']==11 and meta['errors']==0 and meta['matched']==20
        assert meta['manifest']==book['builds']['before' if key=='before' else 'after']['manifest']
    if book['runs']['webkit']['closed']:
        assert book['runs']['webkit']['servedSha256']==book['runs']['after']['servedSha256']
    for side in ('before','after'):
        data = read(parent / (side+'.json'))
        assert data['manifest']==book['builds']['final' if side=='after' else 'before']['manifest']
        assert data['questions']==book['questionsSha256']
        assert len(data['samples'])==9
        for sample in data['samples']:
            row = matrix[sample['digits']]
            assert [entry['key'] for entry in sample['rows']]==row['top']
            for card in sample['rows']:
                assert row['score']==card['score']==sum(x[1] for x in card['actual'])
                assert card['primary']==sum(x[2] for x in card['actual'])
        for pair in data['pairs']:
            assert pair['sameExample']==pair['sameAction']==(side=='before')
    for filename,info in book['screens'].items():
        assert Path(filename).name==filename
        actual=png((HERE/'screens'/filename).read_bytes())
        assert actual['pixels']==info['pixels'] and actual['sha256']==info['sha256'],filename
        if 'answer' in info: assert matrix[info['answer']][info['run']] is not None
    content = read(parent/'all.json')
    assert content['gridHash']==book['questionsSha256']
    assert content['previous']==book['builds']['before']['productContent']
    assert content['current']==book['builds']['after']['productContent']==book['builds']['final']['productContent']
    for variant,name in [('invite','邀请卡'),('role','角色卡')]:
        card=parent.parent/'v413'/'screenshots'/('心测-'+name+'-灵魂动物.png')
        assert png(card.read_bytes())==book['otherEvidence']['chromiumBeforeDownloads'][variant]
    for version,tag in [('v415','before'),('v416','final')]:
        info=read(parent.parent/version/'profiles.json')
        assert info['commit']==book['builds'][tag]['commit']
        five=next(row for row in info['profiles'] if row['name']=='five')
        assert five['manifest_sha256']==book['builds'][tag]['manifest']
        assert five['file_count']==book['builds'][tag]['files']+1
    if sources:
        for key,path in zip(('before','after','final'),sources,strict=True):
            info,files = artifact(path)
            assert all(book['builds'][key][k]==v for k,v in info.items())
            if key=='after':
                seen = files
            if key=='final':
                assert set(files)==set(seen)
                assert [k for k in files if files[k]!=seen[k]]==['/js/productView.js']
                assert files['/js/productContent.js']==content['current']
    if logs:
        for key,path in zip(RUNS,logs,strict=True):
            info,results,cards,matched = log(path)
            assert info==book['runs'][key], key
            for code,r in results.items():
                assert all(matrix[code][k]==r[k] for k in ('test','score','top','near'))
                assert matrix[code][key]==r['text'], code
            if sources:
                _,files = artifact(sources[0 if key=='before' else 1])
                assert all(files[k]==v for k,v in matched.items())
            data=read(parent / ('before.json' if key=='before' else 'after.json'))
            for sample in data['samples']:
                code=sample['digits']
                if code not in results: continue
                for expected,actual in zip(sample['rows'],cards[code],strict=True):
                    assert expected['example'] in actual and expected['action'] in actual
    print('Verified recorded cases:', {k:v['completed'] for k,v in book['runs'].items()},
          'images:',len(book['screens']), 'closed logs:',[k for k,v in book['runs'].items() if v['closed']])

if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--evidence',type=Path,default=HERE.parent)
    parser.add_argument('--artifacts',nargs=3,type=Path,metavar=('BEFORE','AFTER','FINAL'))
    parser.add_argument('--logs',nargs=3,type=Path,metavar=('BEFORE','AFTER','WEBKIT'))
    args=parser.parse_args()
    verify(read(HERE/'cases.json'),args.evidence,args.artifacts,args.logs)
