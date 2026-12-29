'use strict';
const fs=require('fs'),path=require('path'),os=require('os'),assert=require('assert'),cp=require('child_process'),crypto=require('crypto');
const {run,render,catalog}=require('../skills/research-mode/scripts/doctor');
const {create,change,plan}=require('../examples/doctor/fixture');
const {evaluate,demo}=require('../examples/doctor/demo');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'rf-doctor-test-')),folders=[],cli=path.join(__dirname,'..','toolbox.js');
const digest=(p)=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const newCase=n=>{const dir=path.join(tmp,n);create(dir);folders.push(dir);return dir;};
const runCase=r=>run(r,'doctor.json');
let count=0;function test(name,fn){fn();console.log('PASS doctor '+(++count)+' '+name);}
try{
  test('closed registry, CLI and clean baseline',()=>{
    assert(catalog().length===11);
    const root=newCase('clean'),before=plan.files.map(p=>digest(path.join(root,p)));
    const r=cp.spawnSync(process.execPath,[cli,'doctor','run',root,'doctor.json'],{encoding:'utf8'});
    assert.strictEqual(r.status,0,r.stderr);const got=JSON.parse(r.stdout);
    assert.strictEqual(got.decision,'checks-passed');assert.deepStrictEqual(got.summary,{passed:10,findings:0,blocked:0});assert(!got.publicationReady&&!got.scientificValidityVerified);
    assert.deepStrictEqual(plan.files.map(p=>digest(path.join(root,p))),before);
  });
  test('12 independent synthetic faults; no unrelated gate findings',()=>{
    const r=evaluate();assert.strictEqual(r.cleanChecks,10);assert.strictEqual(r.seededFaults,12);assert.strictEqual(r.detected,12);assert(r.cases.every(x=>x.unrelatedFindings.length===0));assert(!r.modelBenchmark);
  });
  test('dependency blocked without hiding independent results',()=>{
    const r=newCase('dep');
    change(r,'numbers.json',d=>d.observed[0].value=0);
    change(r,'doctor.json',p=>p.checks.find(c=>c.id==='writing').dependsOn=['numbers']);
    const report=runCase(r);
    assert.strictEqual(report.checks.find(c=>c.id==='numbers').status,'findings');
    assert.strictEqual(report.checks.find(c=>c.id==='writing').status,'blocked');
    assert.strictEqual(report.checks.find(c=>c.id==='data').status,'passed');
    change(r,'doctor.json',p=>p.checks.find(c=>c.id==='numbers').dependsOn=['writing']);
    assert.throws(()=>runCase(r),/cyclic/);
  });
  test('no indirect file reads, traversal, arbitrary tool kinds, aliases or duplicate JSON keys',()=>{
    const r=newCase('scope');
    fs.writeFileSync(path.join(r,'outside.txt'),'must not read');
    change(r,'claims.json',d=>d.claims[0].sources[0].path='outside.txt');
    assert.throws(()=>runCase(r),/allowlist/);
    change(r,'claims.json',d=>d.claims[0].sources[0].path='source.txt');
    change(r,'doctor.json',p=>p.files.push('../outside.txt'));assert.throws(()=>runCase(r),/unsafe/);
    change(r,'doctor.json',p=>{p.files.pop();p.files.push('SOURCE.txt');});assert.throws(()=>runCase(r),/case-colliding/);
    change(r,'doctor.json',p=>{p.files.pop();p.checks[0].kind='shell';});assert.throws(()=>runCase(r),/unknown check/);
    change(r,'doctor.json',p=>p.checks[0].kind='numerical');
    fs.writeFileSync(path.join(r,'numbers.json'),'{"baseline":[],"baseline":[],"observed":[]}');
    assert.throws(()=>runCase(r),/duplicate JSON/);
  });
  test('hard-linked selected files refused before staging',()=>{
    const r=newCase('links');
    fs.linkSync(path.join(r,'source.txt'),path.join(r,'alias.txt'));
    change(r,'doctor.json',p=>p.files.push('alias.txt'));
    assert.throws(()=>runCase(r),/unlinked/);
  });
  test('unknown evidence status cannot become a green gate',()=>{
    const r=newCase('unknown');
    change(r,'claims.json',d=>d.claims[0].status='unknown');
    const got=runCase(r);assert.strictEqual(got.checks.find(c=>c.id==='evidence').status,'blocked');
    assert.strictEqual(got.checks.find(c=>c.id==='evidence').unverifiedClaims[0].status,'unknown');
  });
  test('missing installed helper is blocked, not successful',()=>{
    const r=newCase('missing-tool'),dir=path.join(tmp,'minimal');
    fs.mkdirSync(dir);folders.push(dir);for(const name of ['doctor.js','doctor-scope.js'])fs.copyFileSync(path.join(__dirname,'../skills/research-mode/scripts',name),path.join(dir,name));
    const p=cp.spawnSync(process.execPath,[path.join(dir,'doctor.js'),'run',r,'doctor.json'],{encoding:'utf8'});
    assert.strictEqual(p.status,1,p.stderr);const d=JSON.parse(p.stdout);assert.strictEqual(d.summary.blocked,10);
  });
  test('offline HTML escapes untrusted title and output; refuses inconsistent status',()=>{
    const r=newCase('html');change(r,'doctor.json',p=>p.title='<script>alert(1)</script> Fictional');
    const got=runCase(r),html=render(got);assert(html.includes('&lt;script&gt;'));assert(!html.includes('<script>'));assert(html.includes('Content-Security-Policy')&&html.includes("default-src 'none'"));
    got.decision='blocked';assert.throws(()=>render(got),/inconsistent/);
  });
  test('optional unavailable Python stays blocked',()=>{
    const r=newCase('optional');
    fs.writeFileSync(path.join(r,'extract.txt'),'Sensor 1.2e-3 mm');
    fs.writeFileSync(path.join(r,'spec.json'),JSON.stringify({files:['extract.txt'],parameters:[{id:'pulse',subjectPattern:'Sensor',datums:[{datum:'Sensor',pattern:'Sensor',key:'pulse',expected:.0012,unit:'mm'}],requiredIn:['extract.txt']}]}));
    change(r,'doctor.json',p=>{p.files.push('extract.txt','spec.json');p.checks=[{id:'extraction',kind:'extraction',inputs:{spec:'spec.json'}}];});
    const result=cp.spawnSync(process.execPath,[cli,'doctor','run',r,'doctor.json'],{encoding:'utf8',env:{...process.env,RESEARCHFORGE_PYTHON:'missing-rf-python-executable'}});
    assert.strictEqual(result.status,1,result.stderr);assert.strictEqual(JSON.parse(result.stdout).summary.blocked,1);
  });
  console.log(count+' doctor groups passed');
} finally {for(const dir of folders.reverse()){for(const f of fs.readdirSync(dir))fs.unlinkSync(path.join(dir,f));fs.rmdirSync(dir);}fs.rmdirSync(tmp);}
