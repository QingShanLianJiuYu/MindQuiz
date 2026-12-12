from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess as sp,json,hashlib,os,re
w=Path(__file__).resolve().parent
guide=Path('docs/RC15.md').read_text().split('## 历史版本')[0]
code=guide.split('```powershell\n')[1].split('```')[0]
commit=re.search(r'blob/([a-f0-9]{40})/',guide)[1]
script='scripts/candidate-delivery/Rebuild-MindQuiz.ps1'
raw=sp.check_output(['gh','api','-H','Accept: application/vnd.github.raw+json','repos/QingShanLianJiuYu/MindQuiz/contents/'+script+'?ref='+commit])
h=hashlib.sha256(raw).hexdigest()
assert h in code and raw==Path(script).read_bytes()
result=dict(script=commit,sha256=h,guideBlockSha256=hashlib.sha256(code.encode()).hexdigest())
with TemporaryDirectory(prefix='验证 说明 ',dir=w) as tmp:
 work=Path(tmp)
 path=work/'Rebuild-MindQuiz.ps1'
 path.write_bytes(raw+b'\n# inert fixture\n')
 def run(commands):
  return sp.run(['pwsh','-NoLogo','-NoProfile','-NonInteractive','-Command',commands],cwd=tmp,stdout=sp.PIPE,stderr=sp.STDOUT,env=dict(os.environ,TMPDIR=tmp),timeout=220)
 bad=run(code)
 assert bad.returncode!=0 and '摘要不一致' in bad.stdout.decode() and not list(work.glob('mindquiz-*'))
 result['mismatchedRefusedBeforeInstall']=bad.returncode
 path.write_bytes(raw)
 valid=run(code.strip()+' -CheckOnly')
 if valid.returncode:print(valid.stdout.decode()[-620:])
 assert valid.returncode==0 and not b'http://127.0.0.1' in valid.stdout
 source=re.search('体验源码为 `([a-f0-9]{40})`',guide)[1]
 expected=next(k for k in json.loads(Path('docs/evidence/v34/notice/profiles.json').read_text())['profiles'] if k['name']=='night-shop')
 manifest,=work.glob('mindquiz-*/preview/internal-manifest.json')
 assert hashlib.sha256(manifest.read_bytes()).hexdigest()==expected['manifest_sha256']
 assert source.encode() in valid.stdout and expected['manifest_sha256'].encode() in valid.stdout
 result.update(source=source,checkOnly=valid.returncode,scope='night-shop',verified=expected['manifest_sha256'],zipProduced=bool(list(work.glob('mindquiz-*/delivery/*.zip'))))
assert not work.exists()
print(json.dumps(result,ensure_ascii=False,indent=2))
