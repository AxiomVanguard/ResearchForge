'use strict';
const fs=require('fs'),path=require('path'),os=require('os'),cp=require('child_process'),assert=require('assert');
const repo=path.resolve(__dirname,'../..'),cli=path.join(repo,'toolbox.js');
const args=process.argv.slice(2);let dir,temp=false;const results=[];
try {
  assert(args.length<=1,'usage: node examples/mode/demo.js [NEW_OUTPUT_DIRECTORY]');
  if(args[0]){dir=path.resolve(args[0]);fs.mkdirSync(dir);}else{dir=fs.mkdtempSync(path.join(os.tmpdir(),'research-mode-demo-'));temp=true;}
  const p=x=>path.join(dir,x),save=(x,d)=>fs.writeFileSync(p(x),typeof d==='string'?d:JSON.stringify(d,null,2)+'\n');
  const read=x=>JSON.parse(fs.readFileSync(p(x),'utf8'));
  for(const f of ['task.json','current.csv','obsolete.csv','draft.json','source.txt','design.json','claims.json'])fs.copyFileSync(path.join(__dirname,f),p(f),fs.constants.COPYFILE_EXCL);
  const originals=['source.txt','current.csv','obsolete.csv','draft.json'].map(f=>[f,fs.readFileSync(p(f))]);
  function run(step,expected,args,output){
    const r=cp.spawnSync(process.execPath,[cli,...args],{encoding:'utf8',maxBuffer:8*1024*1024});
    assert.strictEqual(r.status,expected,step+':\n'+r.stderr+'\n'+r.stdout);
    const value=JSON.parse(r.stdout);if(output)save(output,value);
    results.push({step,expected,actual:r.status,output:output??null});return value;
  }
  const catalog=run('list 12 workflows',0,['mode','list'],'catalog.json');assert.strictEqual(catalog.workflows.length,12);
  const design=run('generate independent factorial plan',0,['design','matrix',p('design.json')],'planned-matrix.json');assert.strictEqual(design.runs.length,12);
  const actual=design.runs.map(r=>({sampleId:r.plannedRunId,replicate:r.replicate,factors:r.factors}));actual.pop();save('recorded-runs.json',actual);
  assert(run('detect missing planned run',1,['design','audit',p('design.json'),p('recorded-runs.json')],'design-audit.json').issues.some(x=>x.issue==='missing-run'));
  assert(run('hold unsupported manuscript claim',1,['write','packet',p('claims.json')],'writing-packet.json').held.some(x=>x.id==='c2'));
  const plan=run('route research audit',0,['mode','plan',p('task.json')],'plan.json');assert.strictEqual(plan.workflow,'results-audit');
  save('allowlist.json',['source.txt','current.csv','obsolete.csv','draft.json']);
  run('capture current file baseline',0,['context','snapshot',dir,p('allowlist.json')],'inventory.json');
  save('trace.json',{claims:[{id:'baseline',claim:'Current export is authoritative',status:'direct',sources:[{path:'source.txt',locator:'line 1',quote:'The authoritative export is current.csv.'}]}]});
  const traced=run('verify current source designation',0,['trace',dir,p('trace.json')],'trace-report.json');assert.strictEqual(traced.checks[0].status,'quote-found');
  const pass=(id,locator)=>({id,result:'pass',locator});
  const initial={planId:plan.planId,steps:[{id:'scope',status:'done',checks:[pass('active-baseline','source.txt and inventory.json'),pass('coverage-scope','task.json')]},{id:'trace',status:'done',checks:[pass('claim-source-check','trace-report.json'),pass('applicability','source.txt')]}],acceptance:[]};
  save('checkpoint-before.json',initial);
  // New process, reads the persisted plan/checkpoint only.
  const resumed=run('resume from verified steps',1,['mode','assess',p('plan.json'),p('checkpoint-before.json')],'resume-report.json');
  assert.deepStrictEqual(resumed.verifiedSteps,['scope','trace']);assert.deepStrictEqual(resumed.ready.map(x=>x.id),['check']);
  const value=Number(fs.readFileSync(p('current.csv'),'utf8').trim().split('\n')[1].split(',')[1]),draft=read('draft.json');
  const comparison={baseline:[{key:'sample-a',value,unit:'units',locator:'current.csv#sample-a'}],observed:[{key:'sample-a',value:draft.value,unit:draft.unit,locator:'draft.json#value'}]};
  save('comparison-before.json',comparison);
  assert.strictEqual(run('detect stale value',1,['check',p('comparison-before.json')],'stale-value.json').results[0].status,'mismatch');
  const corrected={...draft,value};save('corrected-draft.json',corrected);
  comparison.observed[0].value=corrected.value;comparison.observed[0].locator='corrected-draft.json#value';save('comparison-after.json',comparison);
  run('verify corrected number',0,['check',p('comparison-after.json')],'comparison-pass.json');
  const inventory=o=>Object.entries(o).map(([id,value])=>({id,kind:typeof value,value}));
  save('revision-contract.json',{before:inventory(draft),after:inventory(corrected),allowed:[{id:'value',operation:'change',reason:'canonical current export'}]});
  run('verify protected fields and unresolved note',0,['revision',p('revision-contract.json')],'revision-pass.json');
  for(const [f,bytes] of originals)assert(fs.readFileSync(p(f)).equals(bytes),'original mutated '+f);
  assert.strictEqual(corrected.conversionNote,draft.conversionNote);
  // Review disposition is explicitly unresolved for the alternate conversion, not scientific validation.
  save('disposition.json',{currentExport:'current.csv',correctedValue:value,alternateConversion:{status:'unverified',note:corrected.conversionNote},originalsUnchanged:true});
  const done={...initial,steps:[...initial.steps,{id:'check',status:'done',checks:[pass('same-key-unit-check','comparison-pass.json'),pass('missing-extra-disposition','comparison-pass.json')]},{id:'review',status:'done',checks:[pass('root-cause-disposition','stale-value.json + disposition.json'),pass('unresolved-issues','disposition.json#alternateConversion')]}],acceptance:[pass('current-export','trace-report.json'),pass('correct-value','comparison-pass.json'),pass('preserve-note','revision-pass.json'),pass('trace-change','disposition.json')]};
  save('checkpoint-after.json',done);
  assert(run('assess completed scoped audit',0,['mode','assess',p('plan.json'),p('checkpoint-after.json')],'completion.json').complete);
  const invalid={...done,invalidated:[{id:'scope',reason:'Hypothetical authoritative source revision'}]};save('checkpoint-invalidated.json',invalid);
  const recheck=run('propagate upstream invalidation',1,['mode','assess',p('plan.json'),p('checkpoint-invalidated.json')],'invalidation.json');
  assert.deepStrictEqual(recheck.stale,['scope','trace','check','review']);assert.strictEqual(recheck.ready[0].id,'scope');assert(!recheck.complete);
  for(const [state,output] of [['checkpoint-before.json','dashboard-before.html'],['checkpoint-after.json','dashboard-after.html']]){
    const x=cp.spawnSync(process.execPath,[cli,'mode','report',p('plan.json'),p(state)],{encoding:'utf8'});
    assert.strictEqual(x.status,0,x.stderr);assert(x.stdout.includes('Research checkpoint'));save(output,x.stdout);
  }
  console.log(JSON.stringify({synthetic:true,passed:results.length,results,outputDirectory:temp?null:dir,note:'Deterministic checkpoint/route simulation, not an A/B benchmark or proof of AI behavior.'},null,2));
}catch(e){console.error(e.message);process.exitCode=2;}
finally{if(temp&&dir){for(const f of fs.readdirSync(dir))fs.unlinkSync(path.join(dir,f));fs.rmdirSync(dir);}}
