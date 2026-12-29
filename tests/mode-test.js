'use strict';
const fs=require('fs'),path=require('path'),os=require('os'),cp=require('child_process'),assert=require('assert');
const root=path.resolve(__dirname,'..'),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'research-mode-test-'));
const fixture=x=>path.join(root,'examples','mode',x);let passed=0;
const test=(name,f)=>{f();passed++;console.log('PASS '+name);};
const write=(name,data)=>{const p=path.join(tmp,name);fs.writeFileSync(p,JSON.stringify(data));return p;};
const load=x=>JSON.parse(fs.readFileSync(x,'utf8'));
function cli(args,code=0,script=path.join(root,'toolbox.js')){
  const r=cp.spawnSync(process.execPath,[script,...args],{encoding:'utf8',maxBuffer:8*1024*1024});
  assert.strictEqual(r.status,code,r.stderr+'\n'+r.stdout);return code===2?null:JSON.parse(r.stdout);
}
const task=load(fixture('task.json')),plan=cli(['mode','plan',fixture('task.json')]);
const planFile=write('plan.json',plan),pass=(id,loc='synthetic evidence')=>({id,result:'pass',locator:loc});
const done=(step)=>({id:step.id,status:'done',checks:step.checks.map(id=>pass(id))});
const full=()=>({planId:plan.planId,steps:plan.steps.map(done),acceptance:plan.acceptance.map(a=>pass(a.id))});
try{
  for(const name of ['research-mode','research-design','research-write'])test(name+' metadata and independent invocation',()=>{
    const p=path.join(root,'skills',name),body=fs.readFileSync(path.join(p,'SKILL.md'),'utf8').replace(/\r\n/g,'\n');
    assert(body.startsWith('---\nname: '+name+'\ndescription: '));
    assert(fs.readFileSync(path.join(p,'agents/openai.yaml'),'utf8').includes('$'+name));
    for(const m of body.matchAll(/\[[^\]]+\]\((references\/[^)]+)\)/g))assert(fs.statSync(path.join(p,m[1])).isFile());
    const script={ 'research-mode':'mode.js','research-design':'design.js','research-write':'write.js' }[name];assert.strictEqual(cp.spawnSync(process.execPath,[path.join(p,'scripts',script)],{encoding:'utf8'}).status,2);
  });
  test('all twelve routes emit a valid dependency plan, exact constraints and fallback',()=>{
    const c=cli(['mode','list']);assert.strictEqual(c.workflows.length,12);assert.strictEqual(c.workflows.reduce((s,w)=>s+w.steps,0),60);
    for(const w of c.workflows){
      const t={...task,workflow:w.id,availableSkills:[]};
      const p=cli(['mode','plan',write('route.json',t)]);
      assert.strictEqual(p.workflow,w.id);assert.deepStrictEqual(p.constraints,task.constraints);assert(p.steps.every(x=>x.route==='manual-fallback'));
      const r=cli(['mode','assess',write('route-plan.json',p),write('empty.json',{planId:p.planId,steps:[],acceptance:[]})],1);
      assert(r.ready.length>0&&!r.complete);
    }
  });
  test('plan identity stable for same request; changed scope cannot consume old checkpoint',()=>{
    assert.strictEqual(cli(['mode','plan',fixture('task.json')]).planId,plan.planId);
    const t={...task,goal:'Different goal'},p=cli(['mode','plan',write('changed-task.json',t)]);
    assert.notStrictEqual(p.planId,plan.planId);
    cli(['mode','assess',write('changed-plan.json',p),write('old-state.json',full())],2);
    const modified={...plan,goal:'Modified without replanning'};cli(['mode','assess',write('altered.json',modified),write('state.json',full())],2);
  });
  test('invalid route, duplicate criterion and missing acceptance reject',()=>{
    cli(['mode','plan',write('bad-task.json',{...task,workflow:'invalid'})],2);
    cli(['mode','plan',write('dupes.json',{...task,acceptance:[task.acceptance[0],task.acceptance[0]]})],2);
    cli(['mode','plan',write('missing-accept.json',{...task,acceptance:[]})],2);
  });
  test('resume only ready step and preserve verified prior work',()=>{
    const state={planId:plan.planId,steps:[done(plan.steps[0]),done(plan.steps[1])],acceptance:[]};
    const r=cli(['mode','assess',planFile,write('partial.json',state)],1);
    assert.deepStrictEqual(r.verifiedSteps,['scope','trace']);assert.deepStrictEqual(r.ready.map(x=>x.id),['check']);
    assert(r.steps.find(x=>x.id==='review').status==='waiting');
  });
  test('cannot declare done without every evidence check or dependencies',()=>{
    const state=full();state.steps[0].checks.pop();
    let r=cli(['mode','assess',planFile,write('no-check.json',state)],1);
    assert(r.findings.some(x=>x.issue==='unverified-completion'));assert(r.findings.some(x=>x.issue==='completed-before-dependencies'));
    state.steps[0].checks=[{id:plan.steps[0].checks[0],result:'pass'}];
    cli(['mode','assess',planFile,write('no-locator.json',state)],2);
  });
  test('blocked or failed checks retain actual reason and require action',()=>{
    const state={planId:plan.planId,steps:[{id:'scope',status:'blocked',reason:'input unavailable',checks:[]}],acceptance:[]};
    const r=cli(['mode','assess',planFile,write('blocked.json',state)],1);
    assert.strictEqual(r.blocked[0].reason,'input unavailable');assert(!r.ready.length);
    delete state.steps[0].reason;cli(['mode','assess',planFile,write('bad-blocked.json',state)],2);
  });
  test('overall acceptance needed even when every step verified',()=>{
    const state=full();state.acceptance.pop();
    const r=cli(['mode','assess',planFile,write('no-final.json',state)],1);
    assert.strictEqual(r.verifiedSteps.length,4);assert(!r.complete);
    const complete=cli(['mode','assess',planFile,write('full.json',full())]);
    assert(complete.complete&&complete.evidenceIndependentlyVerified===false);
  });
  test('upstream invalidation identifies descendants and clears only impacted evidence',()=>{
    const state=full(),changes=[{id:'check',reason:'new report version'}];
    const old=write('old.json',state),change=write('changes.json',changes);
    const impact=cli(['mode','assess',planFile,write('stale.json',{...state,invalidated:changes})],1);
    assert.deepStrictEqual(impact.stale,['check','review']);assert.deepStrictEqual(impact.verifiedSteps,['scope','trace']);
    const next=cli(['mode','invalidate',planFile,old,change]);assert.deepStrictEqual(load(old),state);
    assert.deepStrictEqual(next.steps.filter(x=>x.status==='done').map(x=>x.id),['scope','trace']);
    assert(next.steps.filter(x=>x.status==='pending').every(x=>!x.checks.length));
    assert.deepStrictEqual(next.acceptance,[]);assert.deepStrictEqual(next.invalidationHistory[0].affected,['check','review']);
    const r=cli(['mode','assess',planFile,write('next.json',next)],1);assert.deepStrictEqual(r.ready.map(x=>x.id),['check']);
    cli(['mode','invalidate',planFile,old,write('bad-change.json',[{id:'absent',reason:'invalid'}])],2);
  });
  test('design matrix covers factorial, OAT and baseline',()=>{
    const spec=load(fixture('design.json'));
    const factorial=cli(['design','matrix',fixture('design.json')]);assert.strictEqual(factorial.conditions.length,4);assert.strictEqual(factorial.runs.length,12);assert.strictEqual(factorial.runs.filter(x=>x.baseline).length,3);
    spec.layout='one-at-a-time';const oat=cli(['design','matrix',write('oat.json',spec)]);assert.strictEqual(oat.conditions.length,3);
    assert(oat.conditions.every(c=>Object.keys(c.factors).filter(k=>c.factors[k]!==spec.baseline[k]).length<=1));assert.strictEqual(oat.executionOrderAssigned,false);
    spec.layout='custom';spec.conditions=[{setting:'B',duration:1}];cli(['design','matrix',write('no-baseline.json',spec)],2);
  });
  test('audit detects duplicate sample/replicate, missing run and unexpected condition',()=>{
    const spec=load(fixture('design.json'));spec.layout='one-at-a-time';
    const f=write('spec.json',spec),p=cli(['design','matrix',f]);
    const actual=p.runs.map(r=>({sampleId:r.plannedRunId,replicate:r.replicate,factors:r.factors}));
    assert(cli(['design','audit',f,write('complete-design.json',actual)]).valid);
    actual.pop();actual.push({...actual[0]});actual.push({sampleId:'extra',replicate:1,factors:{setting:'B',duration:2}});
    const r=cli(['design','audit',f,write('bad-design.json',actual)],1);
    for(const issue of ['duplicate-sample-id','duplicate-condition-replicate','missing-run','unexpected-condition'])assert(r.issues.some(x=>x.issue===issue),issue);
    assert.strictEqual(r.scientificValidityVerified,false);
  });
  test('writing packet holds unknowns, rejects missing evidence and unqualified conditional claims',()=>{
    const r=cli(['write','packet',fixture('claims.json')],1);
    assert(r.held.some(x=>x.id==='c2'));assert.strictEqual(r.sections[0].claims[0].disposition,'draft-with-evidence');assert.strictEqual(r.sourceContentVerified,false);
    const d=load(fixture('claims.json'));d.claims[1]={id:'c2',statement:'Conditional only',type:'derived',status:'conditional',sources:[{locator:'synthetic',role:'calculation'}]};
    assert(cli(['write','packet',write('no-qualifier.json',d)],1).findings.some(x=>x.issue==='missing-qualifier'));
    d.claims[1].qualifier='Only for the specified condition';assert(cli(['write','packet',write('conditional.json',d)]).ready);
    d.claims[0].sources=[];assert(cli(['write','packet',write('no-source.json',d)],1).findings.some(x=>x.issue==='no-source'));
  });
  test('assumptions stay assumptions and unknown section links fail',()=>{
    const d=load(fixture('claims.json'));
    d.claims[1]={id:'c2',statement:'Assume stable instrument',type:'assumption',status:'conditional',qualifier:'Assumption, not measured',sources:[{locator:'protocol',role:'assumption rationale'}]};
    const r=cli(['write','packet',write('assumption.json',d)]);assert(r.ready&&r.sections[0].claims[1].disposition==='state-as-assumption');
    d.claims[1].status='supported';assert(cli(['write','packet',write('false-support.json',d)],1).findings.some(x=>x.issue==='assumption-or-unknown-treated-as-supported'));
    d.sections[0].claimIds=['c1','absent'];assert(cli(['write','packet',write('unknown-id.json',d)],1).findings.some(x=>x.issue==='unknown-claim'));
  });
  test('HTML dashboard is offline, evidence-aware and safely escapes supplied data',()=>{
    const p=cli(['mode','plan',write('escaped-task.json',{...task,goal:'<script>bad()</script> & research'})]);
    const state={planId:p.planId,steps:[done(p.steps[0])],acceptance:[]};
    const html=cp.spawnSync(process.execPath,[path.join(root,'toolbox.js'),'mode','report',write('escaped-plan.json',p),write('escaped-state.json',state)],{encoding:'utf8'});
    assert.strictEqual(html.status,0,html.stderr);
    assert(html.stdout.includes('&lt;script&gt;bad()&lt;/script&gt;')&&!html.stdout.includes('<script>')&&html.stdout.includes('default-src')&&html.stdout.includes('not independently verified'));
    assert(html.stdout.includes('Next action')&&html.stdout.includes('Recorded verified steps')&&html.stdout.includes('Research checkpoint'));
    assert(!html.stdout.includes('http://')&&!html.stdout.includes('https://'));
  });
  test('synthetic fresh-process handoff preserves unresolved claim and original source',()=>{
    const d=cli([],0,path.join(root,'examples','mode','demo.js'));assert.strictEqual(d.passed,13);assert(d.results.some(x=>x.step==='propagate upstream invalidation'));
  });
  console.log('All '+passed+' Research Mode test groups passed.');
}finally{for(const f of fs.readdirSync(tmp))fs.unlinkSync(path.join(tmp,f));fs.rmdirSync(tmp);}
