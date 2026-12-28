'use strict';
const fs=require('fs'), path=require('path'), os=require('os'), assert=require('assert');
const {spawnSync}=require('child_process');
const {main}=require('../skills/research-check/scripts/audit');
const cli=path.join(__dirname,'../toolbox.js');
const base=path.join(__dirname,'../examples/audit');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'audit-'));
const file=name=>path.join(root,name);
const fixtures=['plan.json','pulses.json','prediction.json','note.md','forecast.json','digest.txt','search.json'];
const read=name=>JSON.parse(fs.readFileSync(file(name),'utf8'));
const write=(name,data)=>fs.writeFileSync(file(name),JSON.stringify(data));
const change=(name,edit)=>{const data=read(name);edit(data);write(name,data);};
const run=(...args)=>main(['run',root,'plan.json',...args]);
const find=files=>{write('request.json',{files,terms:['prediction']});return main(['find',root,'request.json']);};
function invoke(code,...args) {
  const out=spawnSync(process.execPath,[cli,...args],{encoding:'utf8'});
  assert.strictEqual(out.status,code,out.stderr || out.stdout);
  if (code===2) {
    assert(!out.stdout && /Invalid input/.test(out.stderr) && !out.stderr.includes(root));
    return;
  }
  return JSON.parse(out.stdout);
}
let count=0;
function test(name,fn) {
  for (const f of fixtures) fs.copyFileSync(path.join(base,f),file(f));
  fn();
  console.log('PASS audit '+(++count)+' '+name);
}
try {
  test('public CLI, locators, unit conversion and repeated measurements',()=>{
    const r=invoke(0,'audit','run',root,'plan.json');
    assert(r.valid && r.consistent && !r.semanticSupportVerified && r.results.length===6);
    assert(r.results.every(x=>x.status==='match'));
    assert.strictEqual(r.results[0].observed,'note.md#line=5');
    assert.strictEqual(r.results[5].actual,86.75);
    const [g]=r.counts.groups;
    assert.deepStrictEqual([r.counts.measuredSampleIds,g.distinctSamples,g.records,g.sampleStages,g.repeatedReadings],[2,2,4,3,1]);
    assert(!r.counts.independenceVerified);
  });
  test('literal scoped discovery, no snippets, no automatic links',()=>{
    fs.writeFileSync(file('links.html'),'<a href="../elsewhere">prediction</a>\nuntouched-example');
    const r=find(['links.html','forecast.json','absent.txt','ignored.pdf']);
    assert(!r.valid && !r.semanticSupportVerified);
    assert.deepStrictEqual(r.files.map(f=>f.status),['present','present','missing','unsupported']);
    assert.deepStrictEqual(r.files[0].hits,[{termIndex:0,line:1}]);
    assert(!JSON.stringify(r).includes('untouched-example'));
    change('search.json',s=>s.terms.push('unmatched'));
    assert.deepStrictEqual(invoke(1,'audit','find',root,'search.json').missingTerms,[2]);
  });
  test('reject traversal, absolute paths, globs, aliases and sensitive paths',()=>{
    for (const p of ['../x.json','/a.txt','sub/../a','Z:/file.txt','a\\b','//host/file','x:stream','*.json',
      'a/.env','client_secret.json','id_rsa.txt','CON.txt','X./f','foo%2fbar','api-key.json','dir//item']) {
      assert.throws(()=>find([p]),/unsafe/);
    }
    assert.throws(()=>find(['note.md','NOTE.md']),/duplicate/);
    assert.throws(()=>run('../external.json'),/unsafe/);
    invoke(2,'audit','run',root,'../plan.json');
  });
  test('reject links and hard links even inside scope',()=>{
    fs.mkdirSync(file('real'));
    fs.writeFileSync(file('real/data.txt'),'prediction');
    try {
      fs.symlinkSync(file('real'),file('alias'),process.platform==='win32'?'junction':'dir');
      try { assert.throws(()=>find(['alias/data.txt']),/links/); }
      finally { fs.unlinkSync(file('alias')); }
      fs.linkSync(file('real/data.txt'),file('copy.txt'));
      try { assert.throws(()=>find(['copy.txt']),/unlinked/); }
      finally { fs.unlinkSync(file('copy.txt')); }
    } finally { fs.unlinkSync(file('real/data.txt')); fs.rmdirSync(file('real')); }
  });
  test('simulated value described as measured',()=>{
    change('forecast.json',a=>a[0].origin='measured');
    const r=invoke(1,'audit','run',root,'plan.json');
    assert.strictEqual(r.results[5].status,'origin-conflict');
    assert(!r.consistent);
  });
  test('planned versus measured and conflicting source label',()=>{
    change('plan.json',p=>p.sources[0].origin='planned');
    const r=run();
    assert.strictEqual(r.results[0].status,'source-origin-conflict');
    assert.strictEqual(r.counts.measuredSampleIds,0);
    change('pulses.json',a=>a.forEach(x=>x.origin='planned'));
    const planned=run();
    assert.strictEqual(planned.results[0].status,'origin-conflict');
    assert.strictEqual(planned.counts.measuredSampleIds,0);
  });
  test('mismatched context, ambiguous reference, incomplete sampling',()=>{
    for (const field of ['condition','point','version','metric','reference']) {
      const row={...read('prediction.json')[0],[field]:'other'};
      write('forecast.json',[row]);
      assert.strictEqual(run().results[5].differences[0].field,field);
    }
    for (const reference of ['unknown','',undefined,null,'NR']) {
      write('forecast.json',[{...read('prediction.json')[0],reference}]);
      assert.strictEqual(run().results[5].status,'unverified');
    }
    change('pulses.json',a=>delete a[0].reading);
    assert.strictEqual(run().results[0].status,'unverified-source');
  });
  test('typed numeric input and tolerance',()=>{
    change('prediction.json',a=>{a[0].value+=0.125;a[0].abs_tol=0.125;});
    assert(run().valid);
    change('prediction.json',a=>a[0].abs_tol=0.1);
    assert.strictEqual(run().results[5].status,'mismatch');
    change('plan.json',p=>p.conversions=[]);
    assert.strictEqual(run().results[5].status,'incompatible-unit');
    change('forecast.json',a=>a[0].value='86.75');
    assert.throws(()=>run(),/numeric/);
  });
  test('missing, extra, source omissions and unmarked text',()=>{
    fs.writeFileSync(file('note.md'),'pulse-a 73.125 ms');
    change('forecast.json',a=>a[0].key='foreign');
    assert.deepStrictEqual(run().results.map(r=>r.status),['missing','missing','missing','missing','match','missing','extra']);
    write('prediction.json',[]);
    assert.strictEqual(run().results[0].status,'missing-source-record');
  });
  test('duplicate keys, aliases, undeclared dependencies and cycles',()=>{
    change('forecast.json',a=>a.push(a[0]));
    assert.throws(()=>run(),/duplicate/);
    write('forecast.json',read('prediction.json'));
    change('pulses.json',a=>a[1].reading=a[0].reading);
    assert.throws(()=>run(),/duplicate result dimensions/);
    change('plan.json',p=>p.documents[0].dependsOn=['unknown.txt']);
    assert.throws(()=>run(),/dependency/);
    change('plan.json',p=>p.documents[0].dependsOn=['digest.txt']);
    assert.throws(()=>run(),/cyclic/);
    change('plan.json',p=>p.sources[1].keys.push('pulse-a'));
    assert.throws(()=>run(),/ambiguous/);
  });
  test('hash changes, selective transitive impact and previous reports',()=>{
    write('prior.json',run());
    assert(run('prior.json').valid);
    fs.appendFileSync(file('pulses.json'),'\n');
    const r=invoke(1,'audit','run',root,'plan.json','prior.json');
    assert(r.consistent && !r.valid);
    assert.deepStrictEqual(r.impact.changed,['pulses.json']);
    assert.deepStrictEqual(r.impact.affected,['pulses.json','note.md','digest.txt']);
    assert.deepStrictEqual(r.impact.unaffected,['prediction.json','forecast.json']);
    fs.unlinkSync(file('pulses.json'));
    assert.deepStrictEqual(run('prior.json').impact.unavailable,['pulses.json']);
    change('prior.json',r=>r.snapshot.files[0].path='../foreign.txt');
    assert.throws(()=>run('prior.json'),/snapshot/);
    fs.appendFileSync(file('plan.json'),' ');
    assert.throws(()=>run('prior.json'),/different plan/);
  });
  test('unsupported formats, binary and missing files cannot pass',()=>{
    change('plan.json',p=>{
      p.documents[1].dependsOn=[];
      p.documents[0].path='drawing.pptx';
      p.documents[2].path='report.docx';
    });
    fs.writeFileSync(file('digest.txt'),Buffer.from([0xff,0xfe]));
    const r=run();
    assert(!r.valid);
    assert.deepStrictEqual(r.snapshot.files.slice(2).map(f=>f.status),['unsupported','non-text','unsupported']);
  });
  test('reject ambiguous properties and invalid prepared data',()=>{
    fs.writeFileSync(file('prediction.json'),'[{"origin":"simulated","ori\\u0067in":"measured"}]');
    assert.throws(()=>run(),/duplicate JSON/);
    write('prediction.json',{valid:true,issues:['bad'],rows:[]});
    assert.throws(()=>run(),/validated data/);
  });
  test('read typed CSV through data prepare and audit',()=>{
    const row=read('prediction.json')[0], headers=Object.keys(row);
    fs.writeFileSync(file('records.csv'),headers.join(',')+'\n'+Object.values(row).join(',')+'\n');
    write('schema.json',{columns:headers.map(name=>({name,type:name==='value'?'number':'string',required:true})),key:['key']});
    const prepared=invoke(0,'data','prepare',file('records.csv'),file('schema.json'));
    write('prediction.json',prepared);
    assert(run().valid);
  });
  test('end-to-end synthetic demonstration',()=>assert(invoke(0,'demo-audit').stale));
  console.log(count+' audit groups passed');
} finally {
  for (const name of fs.readdirSync(root)) fs.unlinkSync(file(name));
  fs.rmdirSync(root);
}
