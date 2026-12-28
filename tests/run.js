'use strict';
const fs=require('fs'),path=require('path'),os=require('os'),assert=require('assert'),cp=require('child_process'),crypto=require('crypto');
const root=path.resolve(__dirname,'..'), tmp=fs.mkdtempSync(path.join(os.tmpdir(),'research-skills-test-'));
const skills=['research-context','research-filter','evidence-trace','research-check','research-review','research-revision'];
let passed=0;
const test=(name,f)=>{f();passed++;console.log('PASS '+name)};
const write=(name,data)=>{const p=path.join(tmp,name);fs.writeFileSync(p,typeof data==='string'?data:JSON.stringify(data));return p;};
function cli(skill,script,args,expected){
 const r=cp.spawnSync(process.execPath,[path.join(root,'skills',skill,'scripts',script+'.js'),...args],{encoding:'utf8'});
 assert.strictEqual(r.status,expected,r.stderr+'\n'+r.stdout);
 return expected===2?null:JSON.parse(r.stdout);
}
const sample=name=>path.join(root,'examples',name+'.json');
const from=name=>JSON.parse(fs.readFileSync(sample(name),'utf8'));
try {
for(const name of skills)test('skill metadata and linked references: '+name,()=>{
 const p=path.join(root,'skills',name,'SKILL.md'),body=fs.readFileSync(p,'utf8');
 const f=body.match(/^---\r?\nname: ([a-z0-9-]+)\r?\ndescription: ([^\r\n]+)\r?\n---/);
 assert(f&&f[1]===name&&f[2].length<=1024);assert(!body.includes('TODO'));
 for(const match of body.matchAll(/\[[^\]]+\]\((references\/[^)]+)\)/g))assert(fs.statSync(path.resolve(path.dirname(p),match[1])).isFile());
 const ui=fs.readFileSync(path.join(root,'skills',name,'agents','openai.yaml'),'utf8'); assert(ui.includes('$'+name));
});
const a=write('a.txt','measurement: 20 mm'),list=write('allow.json',['a.txt','missing.txt']),old=cli('research-context','inventory',['snapshot',tmp,list],0);
test('inventory hashes actual bytes and marks missing',()=>{assert.strictEqual(old.files.find(x=>x.path==='a.txt').sha256,crypto.createHash('sha256').update(fs.readFileSync(a)).digest('hex'));assert.strictEqual(old.files.find(x=>x.path==='missing.txt').status,'missing')});
test('incremental diff identifies changed, added, missing and removed',()=>{
 fs.writeFileSync(a,'measurement: 21 mm');write('b.txt','new');const newList=write('allow2.json',['a.txt','b.txt']);
 const now=cli('research-context','inventory',['snapshot',tmp,newList],0);
 const diff=cli('research-context','inventory',['diff',write('old.json',old),write('new.json',now)],0);
 assert.deepStrictEqual(diff.changed,['a.txt']);assert.deepStrictEqual(diff.added,['b.txt']);assert.deepStrictEqual(diff.removed,['missing.txt']);
 const same=cli('research-context','inventory',['diff',write('old2.json',old),write('old3.json',old)],0);assert.deepStrictEqual(same.missing,['missing.txt']);assert(same.unchanged.includes('a.txt'));
});
test('inventory refuses traversal and duplicate entries',()=>{
 cli('research-context','inventory',['snapshot',tmp,write('badallow.json',['../outside.txt'])],2);
 cli('research-context','inventory',['snapshot',tmp,write('dups.json',['a.txt','a.txt'])],2);
});
test('hard-gate screening distinguishes eligibility from unknown',()=>{
 const r=cli('research-filter','screen',[sample('filter')],0);assert.deepStrictEqual(r.results.map(x=>x.status),['eligible','blocked']);assert(r.results[1].hardUnknown.includes('testability'));
});
test('failed gate cannot be compensated; missing evidence invalid',()=>{
 const d=from('filter');d.candidates[0].checks[0].status='fail';const r=cli('research-filter','screen',[write('filter-fail.json',d)],1);assert(r.results[0].status==='rejected');
 d.candidates[0].checks[0].evidence=[];cli('research-filter','screen',[write('filter-invalid.json',d)],2);
});
test('trace verifies actual quote and hash',()=>{
 const r=cli('evidence-trace','trace',[path.join(root,'examples'),sample('trace')],0);assert(r.checks[0].status==='quote-found');
 const d=from('trace');d.claims[0].sources[0].sha256=r.checks[0].actualSha256;
 assert(cli('evidence-trace','trace',[path.join(root,'examples'),write('trace-hash.json',d)],0).checks[0].status==='quote-found');
 d.claims[0].sources[0].sha256='0'.repeat(64);assert(cli('evidence-trace','trace',[path.join(root,'examples'),write('trace-badhash.json',d)],1).checks[0].status==='hash-mismatch');
});
test('trace reports absent, mismatched, unchecked and external sources',()=>{
 const d=from('trace');const s=d.claims[0].sources[0];s.quote='Never in source';
 assert(cli('evidence-trace','trace',[path.join(root,'examples'),write('trace-bad.json',d)],1).checks[0].status==='quote-missing');
 s.path='absent.txt';assert(cli('evidence-trace','trace',[path.join(root,'examples'),write('trace-absent.json',d)],1).checks[0].status==='missing');
 s.path='source.txt';delete s.quote;assert(cli('evidence-trace','trace',[path.join(root,'examples'),write('trace-unchecked.json',d)],0).checks[0].status==='unchecked-quote');
 delete s.path;s.url='https://example.com/research';assert(cli('evidence-trace','trace',[tmp,write('trace-url.json',d)],0).checks[0].status==='unchecked-external');
});
test('numeric comparison catches stale value and applies explicit unit conversion',()=>{
 const r=cli('research-check','compare',[sample('compare')],1);
 assert.deepStrictEqual(r.results.map(x=>x.status),['match','mismatch']);assert.strictEqual(r.results[1].difference,-1);
});
test('numeric comparison detects missing, extra and incompatible units',()=>{
 const d=from('compare');d.observed[1].key='extra';d.conversions=[];const r=cli('research-check','compare',[write('compare-missing.json',d)],1);
 assert.deepStrictEqual(r.results.map(x=>x.status),['incompatible-unit','missing','extra']);
});
test('numeric valid corrections pass; duplicate keys and negative tolerance invalid',()=>{
 const d=from('compare');d.observed[1].value=30;
 assert(cli('research-check','compare',[write('compare-good.json',d)],0).results.every(x=>x.status==='match'));
 d.baseline[0].abs_tol=-1;cli('research-check','compare',[write('compare-invalid.json',d)],2);
 d.baseline[0].abs_tol=0;d.observed.push(d.observed[0]);cli('research-check','compare',[write('compare-dup.json',d)],2);
});
test('logic map catches pending validation and dangling reference',()=>{
 const r=cli('research-review','review-map',[sample('review')],1);assert(r.findings.some(x=>x.issue==='validation-pending'));
 const d=from('review');d.validations[0].status='passed';d.claims[0].methods=['missing'];assert(cli('research-review','review-map',[write('review-dangle.json',d)],1).findings.some(x=>x.issue==='dangling-methods'));
 d.claims[0].methods=['m1'];assert(cli('research-review','review-map',[write('review-good.json',d)],0).structurallyComplete);
});
test('revision detects protected number drift',()=>{
 const r=cli('research-revision','revision',[sample('revision')],1);assert.deepStrictEqual(r.violations,[{id:'length',operation:'change',permitted:false}]);
});
test('revision accepts scoped change, rejects missed elements and compares object keys structurally',()=>{
 const d=from('revision');d.after[1].value='20 mm';d.before.push({id:'comment',kind:'comment',value:{text:'Check',anchor:'p2'}});d.after.push({id:'comment',kind:'comment',value:{anchor:'p2',text:'Check'}});
 assert(cli('research-revision','revision',[write('revision-good.json',d)],0).violations.length===0);
 d.after.pop();assert(cli('research-revision','revision',[write('revision-missing.json',d)],1).violations[0].operation==='remove');
 d.after.push({id:'length',kind:'number',value:'20 mm'});cli('research-revision','revision',[write('revision-dup.json',d)],2);
});
console.log('All '+passed+' test groups passed.');
} finally {
 // Only remove files created inside this fresh, isolated temporary test directory.
 for(const f of fs.readdirSync(tmp)) fs.unlinkSync(path.join(tmp,f));
 fs.rmdirSync(tmp);
}
