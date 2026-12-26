// Run in the folder of captured results with prior, current and final present.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
function read(file) {
  return JSON.parse(readFileSync(file, 'utf8'));
}
for (const stage of ['prior','current','final']) {
  const pair = ['chromium', 'webkit'].map(engine => {
    const p = read(stage+'/'+engine+'.json');
    assert.equal(p.engine,engine);
    for (const {width,height,details} of p.checks) {
      for (const detail of details) {
        assert.equal(detail.overflow,0);
        for (const file of detail.images) {
          const png = readFileSync(stage+'/'+file);
          assert.equal(png.readUInt32BE(16),width);
          assert.equal(png.readUInt32BE(20),height);
        }
      }
    }
    const {engine:_, version, ...rest} = p;
    return JSON.parse(JSON.stringify(rest).replaceAll(engine+'-', 'engine-'));
  });
  assert.deepEqual(...pair);
  console.log(stage,pair[0].commit,pair[0].manifest,pair[0].checks.length,'vectors');
}
const examples = engine => ['current','final'].map(stage => {
  const {results} = read((stage==='current'?'':'final/meaning-')+engine+'.json');
  const byVector = Object.fromEntries(results.map(x=>[x.vector,x]));
  assert.equal(results.length,8);
  for(const vector of ['31425','11111']){
    assert.match(byVector[vector].limitation,/「待核对」/);
    assert.match(byVector[vector].action,/「待核对」/);
  }
  for(const vector of ['243212','232323']){
    assert.match(byVector[vector].strength,/刚才自己选的那一项/);
    assert.match(byVector[vector].action,/只改一项/);
  }
  return results;
});
const c=examples('chromium'), w=examples('webkit');
assert.deepEqual(c,w);
assert.deepEqual(...c);
for(const vector of ['221312','112421']) {
  const field = stage => read(stage+'/chromium.json').checks.find(q=>q.vector===vector).details[0];
  assert.equal(field('current').title,field('final').title);
  assert.doesNotMatch(field('current').example,/或想象下次/);
  assert.match(field('final').example,/或想象下次/);
}
console.log('All selected cases matched across engines. Both recalled-only examples now include a future option.');
