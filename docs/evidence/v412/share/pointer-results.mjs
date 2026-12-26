import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
for(const path of process.argv.slice(2)){
  const [meta,...rows]=(await readFile(path,'utf8')).trim().split('\n').map(row=>JSON.parse(row));
  const status=rows.pop();
  assert.equal(typeof status.issueCount,'number');
  console.log(meta.engine,meta.version,meta.manifest);
  for(const prefix of ['568-fox','568-nine','320-fox','320-nine']){
    const group=rows.filter(x=>x.prefix===prefix);
    const taps=group.filter(x=>x.mode);
    const delay=group.filter(x=>x.move);
    const files=group.find(x=>x.downloads);
    assert.equal(delay.length,2);
    assert.equal(files.errors.length,0);
    const good=taps.filter(x=>x.after.checked&&!x.end.checked&&x.before.at===x.after.at&&x.before.scroll===x.after.scroll&&x.before.scroll===x.end.scroll);
    const extra=taps.filter(x=>x.accidental);
    const steals=delay.filter(x=>x.before.focus!=='candidate-'+x.move||JSON.stringify(x.before)!==JSON.stringify(x.after));
    console.log(prefix,good.length+'/'+taps.length,'stationary double taps,',extra.length,'unintended downloads,',files.downloads.length,'total downloads,',steals.length+'/'+delay.length,'focus or scroll changes');
  }
}
