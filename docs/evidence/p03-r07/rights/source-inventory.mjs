import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const source = resolve(process.argv[2]);
const sourceUrl = path => pathToFileURL(resolve(source,path));
const { allTests } = await import(sourceUrl('js/data.js'));
const { getCandidateTest } = await import(sourceUrl('js/productContent.js'));
const commit = '55625169d5ee5f495881560b7eb6c5ef2986f016';
const dataInitialHistory = 'd87f526bb1fadc7b7d0bfb1f35567a5b6e2dd2da';
const specs = [
  { id:'mbti-simple',kind:'branded-assessment-title',severityIfPublished:'P0',issues:['MQ-003','MQ-021','MQ-013','MQ-007'],
    refs:[[349,355,'const mbtiResults'],[357,394,'const mbtiQuestions'],[737,748,'MBTI精简人格测试']],
    resultKeys:['explorer','guardian','dreamer','leader'],
    external:['mbti-permissions','mbti-structure'],
    missing:['item-author-and-origin','result-author-and-origin','publisher-authorization','construct-validation'] },
  { id:'ghibli-character',kind:'named-character-and-work',severityIfPublished:'P0',issues:['MQ-021','MQ-003'],
    refs:[[849,860,'吉卜力'],[1182,1190,'《哈尔的移动城堡》'],[1194,1243,'移动的城堡']],
    resultKeys:['chihiro','sophie','kiki','totoro','san','ponyo','howl','nausicaa'],
    external:['ghibli-credits','ghibli-usage','ghibli-nausicaa'],
    missing:['item-author-and-origin','result-author-and-origin','title-and-character-rights-by-work','commercial-and-user-export-authorization'] },
  { id:'work-animal',kind:'named-method-attribution',severityIfPublished:'P1',issues:['MQ-021','MQ-003','MQ-007'],
    refs:[[961,972,'基于Belbin'],[1606,1612,'天生具有领导气质'],[1615,1664,'const workAnimalQuestions']],
    resultKeys:['lion','dolphin','owl','fox','ant'],
    external:['belbin-roles','belbin-rights'],
    missing:['item-author-and-origin','result-author-and-origin','authorized-material-or-model-relation','valid-use-as-team-placement'] },
  { id:'company-fit',kind:'named-method-attribution',severityIfPublished:'P1',issues:['MQ-021','MQ-003','MQ-007'],
    refs:[[975,986,'基于OCAI'],[1667,1672,'科技、互联网或创业公司'],[1675,1712,'const companyFitQuestions']],
    resultKeys:['innovative','stable','collaborative','autonomous'],
    external:['ocai-official'],
    missing:['item-author-and-origin','result-author-and-origin','authorized-material-or-model-relation','valid-use-as-company-fit'] },
  { id:'ei-person',kind:'related-label-legacy-and-distinct-candidate',severityIfPublished:'P1',issues:['MQ-003','MQ-007','MQ-021','MQ-010'],
    refs:[[863,874,'你是 E 人还是 I 人'],[1246,1249,'20分钟'],[1252,1283,'const eiPersonQuestions']],
    resultKeys:['extrovert','introvert'],
    external:['mbti-structure'],
    missing:['item-author-and-origin','result-author-and-origin','validation-of-fixed-binary-and-time-claims'] },
];
const publicSources = {
  'mbti-permissions': {url:'https://www.myersbriggs.org/using-type-as-a-professional/mbti-permission-trademarks/',basis:'Publisher permission for instrument adaptation/reproduction and provider brand distinction.'},
  'mbti-structure': {url:'https://www.myersbriggs.org/my-mbti-personality-type/myers-briggs-overview/',basis:'Four preference pairs combine into sixteen codes. The E/I pair is one of four.'},
  'ghibli-credits': {url:'https://www.ghibli.jp/copyright/',basis:'Individual work credit and rights management. Investigate title-level permissions.'},
  'ghibli-usage': {url:'https://www.ghibli.jp/mail/',basis:'Public allowance for official stills limited to reasonable noncommercial purposes; scopes differ by rights and asset.'},
  'ghibli-nausicaa': {url:'https://www.ghibli.jp/works/nausicaa/',basis:'Credits distinguish Topcraft production and film rights attribution.'},
  'belbin-roles': {url:'https://www.belbin.com/about/belbin-team-roles',basis:'Nine defined team contributions; official Self-Perception Inventory and Observer Assessment.'},
  'belbin-rights': {url:'https://www.belbin.com/about/copyright',basis:'Inventory copyright and proprietor guidance on use of name and materials.'},
  'ocai-official': {url:'https://cameron.institute/ocai/',basis:'Organizational current and preferred culture; points distributed in four alternatives in six dimensions; no personal company prediction.'},
};
const lines = (await readFile(sourceUrl('js/data.js'),'utf8')).split('\n');
const refs = [];
const sourceFor = async (file,start,end,note,fragment) => {
  const data = (await readFile(sourceUrl(file),'utf8')).split('\n').slice(start-1,end).join('\n');
  assert.ok(data.includes(fragment),`${file}:${start}..${end}`);
  return {file,start,end,note,sha256:createHash('sha256').update(data).digest('hex')};
};
for (const [file,start,end,note,fragment] of [
  ['index.html',19,25,'Legacy metadata embeds MBTI keyword.','MBTI'],
  ['scripts/serve-product-candidate.mjs',69,74,'Local candidate module allowlist includes data.js.',"'data'"],
  ['scripts/serve-product-candidate.mjs',119,133,'Candidate document removes canonical and OG URL but retains legacy keywords.','paidOriginLinks'],
  ['scripts/stage-public-site.mjs',8,14,'Existing public staging explicitly includes data.js.','js/data.js'],
  ['js/main.js',5,7,'Shared main entry statically imports full legacy data.','./data.js'],
  ['js/main.js',359,365,'Candidate registry and stable legacy data lookup branch separately.','product.content.getCandidateTest'],
  ['js/main.js',1416,1423,'Held candidate route goes to recovery, not legacy attempts.','没有找到这个测试'],
  ['js/components.js',122,159,'Legacy test intro displays the description and example results.','test.description'],
  ['js/components.js',331,359,'Legacy report displays match percentage, result copy and profile.','匹配度'],
  ['js/tests.js',151,169,'Weighted score transformations are shown as 45–98 legacy match percentages.','45, Math.min(98'],
  ['js/tests.js',276,296,'Legacy profiling uses rarity and identity claims based on share of local answer weights.','非常罕见'],
  ['js/share.js',49,99,'Legacy exported PNG has test title, result name, symbol, description.','result.description'],
  ['js/main.js',1073,1087,'Legacy share button and PNG export are reachable from completed result.','downloadShareCard'],
  ['js/history.js',21,34,'Stored result fields carry existing ID/key/name/emoji/time, with no response trace or version.','resultKey'],
  ['js/productSocialContent.js',48,67,'Candidate social recovery is versioned and has bounded interpretation.','社交恢复反思'],
  ['js/productShare.js',30,48,'Candidate result raster requires original spirit animal character branch.','spirit-animal'],
]) refs.push(await sourceFor(file,start,end,note,fragment));

const rows = [];
for (const spec of specs) {
  const legacy = allTests.find(test=>test.id===spec.id);
  assert.ok(legacy);
  assert.deepEqual(Object.keys(legacy.results),spec.resultKeys);
  assert.equal(legacy.questions.length,legacy.questionCount);
  const ranges = [];
  for (const [start,end,marker] of spec.refs) {
    const fragment = lines.slice(start-1,end).join('\n');
    assert.ok(fragment.includes(marker),`${spec.id}:${start}..${end}`);
    ranges.push({file:'js/data.js',start,end,sha256:createHash('sha256').update(fragment).digest('hex')});
  }
  const rightsKeys = Object.keys(legacy).filter(key=>/source|copyright|license|version|author/i.test(key));
  assert.equal(rightsKeys.length,0,spec.id);
  const candidate = getCandidateTest(spec.id);
  assert.equal(Boolean(candidate),spec.id==='ei-person');
  if (spec.id==='ghibli-character') {
    for (const outcome of Object.values(legacy.results)) {
      assert.ok(outcome.emoji);
      assert.equal(Object.keys(outcome).some(key=>/image|img|cover|film|asset|src/i.test(key)),false);
    }
  }
  if (spec.id==='mbti-simple') {
    for (const question of legacy.questions) {
      assert.deepEqual(question.options.map(option=>Object.entries(option.scores).find(([,points])=>points===3)?.[0]),spec.resultKeys);
    }
  }
  if (spec.id==='company-fit') {
    for (const question of legacy.questions) {
      assert.deepEqual(question.options.map(option=>option.scores),legacy.questions[0].options.map(option=>option.scores));
    }
  }
  rows.push({id:spec.id,kind:spec.kind,severityIfPublished:spec.severityIfPublished,issues:spec.issues,
    legacy:{name:legacy.name,declaredQuestions:legacy.questionCount,numberResults:spec.resultKeys.length,
      results:Object.entries(legacy.results).map(([key,value])=>({key,name:value.name})),sourceRanges:ranges,rightsMetadataKeys:rightsKeys,
      missingEvidence:spec.missing},
    ...candidate&&{candidate:{name:candidate.name,versions:candidate.versions,existingResultKeys:Object.keys(candidate.results)}},
    officialReferenceIds:spec.external,rightsVerifiedForRelease:false});
}
const named = allTests.filter(test=>/\bMBTI\b|宫崎骏|吉卜力|Belbin|OCAI/i.test([test.name,test.description].join(' '))).map(test=>test.id);
assert.deepEqual(named,specs.slice(0,-1).map(test=>test.id));
console.log(JSON.stringify({schema:1,frozenCommit:commit,
  legacyDataGitHistoryFirstCommit:dataInitialHistory,referenceCheckedOn:'2026-12-01',
  inventoryScope:{legacyTestsScanned:allTests.length,namedTitlesAndDescriptions:named,
    adjacent:['ei-person'],lifeMovieExplicitDistinct:'generic genre labels, covered by prior legacy followup'},
  stagedReleaseAuthorized:false,sourceSurfaces:refs,officialReferences:publicSources,tests:rows},null,2));
