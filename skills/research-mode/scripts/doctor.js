#!/usr/bin/env node
'use strict';
const fs=require('fs'),path=require('path'),cp=require('child_process');
const {assert,object,label,relative,openScope,parse,withStage}=require('./doctor-scope');
const skills=path.resolve(__dirname,'..','..');
const registry={
  numerical:{skill:'research-check',script:'compare.js',keys:['records'],note:'Exact numeric/context comparison of declared records.',args:(r,i)=>[at(r,i.records)]},
  linked:{skill:'research-check',script:'audit.js',keys:['plan'],optional:['previous'],note:'Compares reviewed linked records and declared dependencies.',args:(r,i)=>['run',r,i.plan,...(i.previous?[i.previous]:[])]},
  data:{skill:'research-data',script:'data.js',keys:['csv','schema'],note:'CSV schema and declared provenance checks.',args:(r,i)=>['profile',at(r,i.csv),at(r,i.schema)]},
  evidence:{skill:'evidence-trace',script:'trace.js',keys:['register'],note:'Literal local quote and hash checks; unsupported or external evidence is unresolved.',args:(r,i)=>[r,at(r,i.register)]},
  literature:{skill:'research-literature',script:'literature.js',keys:['bibliography'],optional:['citations'],note:'Local citation keys and DOI metadata consistency, not registry validation.',args:(r,i)=>['audit',at(r,i.bibliography),...(i.citations?[at(r,i.citations)]:[])]},
  review:{skill:'research-review',script:'review-map.js',keys:['map'],note:'Question–method–evidence–validation coverage; not scientific approval.',args:(r,i)=>[at(r,i.map)]},
  revision:{skill:'research-revision',script:'revision.js',keys:['contract'],note:'Protect declared revision elements; visual review remains separate.',args:(r,i)=>[at(r,i.contract)]},
  reproduce:{skill:'research-reproduce',script:'reproduce.js',keys:['manifest'],note:'Verify recorded file hashes; never executes the recorded command.',args:(r,i)=>['verify',r,at(r,i.manifest)]},
  design:{skill:'research-design',script:'design.js',keys:['spec','runs'],note:'Checks planned condition and replicate coverage, not physical independence.',args:(r,i)=>['audit',at(r,i.spec),at(r,i.runs)]},
  writing:{skill:'research-write',script:'write.js',keys:['packet'],note:'Checks claim/section mappings and unsupported-claim holds.',args:(r,i)=>['packet',at(r,i.packet)]},
  extraction:{skill:'research-check',script:'extract.py',keys:['spec'],python:true,note:'Optional candidate document extraction; no semantic completeness or OCR.',args:(r,i)=>['audit',r,i.spec]}
};
const actions={
  numerical:'Inspect the same key, version, reference and unit. Correct or qualify the reported value against the authoritative artifact.',
  linked:'Review the reported occurrences and affected documents; resolve the canonical record before regenerating dependents.',
  data:'Inspect the listed CSV records and reconcile IDs, units, missing values and source labels against raw records.',
  evidence:'Open the original source at the declared locator; verify the exact quotation, meaning and applicability. Keep unchecked claims unresolved.',
  literature:'Resolve citation keys and metadata conflicts in the original bibliography; verify scholarly registry records separately.',
  review:'Fill the missing validation or evidence linkage from actual artifacts; do not label a pending validation as passed.',
  revision:'Review the before/after object identities and restore unauthorized changes or obtain explicit approval.',
  reproduce:'Check which declared files drifted and decide whether to restore the approved baseline or record a newly reviewed run.',
  design:'Reconcile missing and repeated condition/replicate IDs; verify sample independence in the experimental design.',
  writing:'Hold unsupported claims until sources and qualifiers are verified. Map evidence back to the intended section.',
  extraction:'Review the actual excerpts, contextual references and unmatched locations; no automatic semantic validation.'
};
const at=(root,p)=>path.join(root,...p.split('/'));
const array=(x,max,min=0)=>{assert(Array.isArray(x)&&x.length>=min&&x.length<=max,'missing or oversized list');return x;};
function fields(o,allowed){assert(object(o)&&Object.keys(o).every(k=>allowed.includes(k)),'unexpected or invalid property');}
function index(plan){
  fields(plan,['version','title','files','checks']);
  assert(plan.version===1&&label(plan.title),'doctor plan version 1 and title required');
  const allowed=new Set(array(plan.files,128,1).map(relative));
  assert(allowed.size===plan.files.length,'duplicate allowlisted file');
  const names=new Set();for(const p of allowed){const k=p.normalize('NFC').toLowerCase();assert(!names.has(k),'case-colliding input');names.add(k);}
  const checks=new Map();
  function declared(p){relative(p);assert(allowed.has(p),'input not explicitly allowlisted');return p;}
  for(const c of array(plan.checks,32,1)){
    fields(c,['id','kind','inputs','dependsOn']);
    assert(label(c.id)&&!checks.has(c.id)&&Object.prototype.hasOwnProperty.call(registry,c.kind),'unknown check kind or duplicate ID');
    const entry=registry[c.kind],opt=entry.optional||[];
    fields(c.inputs,entry.keys.concat(opt));
    function input(k){const p=declared(c.inputs[k]);assert(k==='csv'?/\.(csv|tsv)$/i.test(p):/\.json$/i.test(p),'expected explicit JSON control or CSV input');}
    entry.keys.forEach(input);
    for(const k of opt)if(c.inputs[k]!==undefined)input(k);
    const deps=array(c.dependsOn===undefined?[]:c.dependsOn,32);assert(deps.every(label)&&new Set(deps).size===deps.length,'invalid dependency list');
    checks.set(c.id,{...c,dependsOn:deps});
  }
  const visiting=new Set(),done=new Set(),order=[];
  function visit(id){assert(checks.has(id),'unknown dependency');assert(!visiting.has(id),'cyclic dependency');if(done.has(id))return;visiting.add(id);for(const d of checks.get(id).dependsOn)visit(d);visiting.delete(id);done.add(id);order.push(checks.get(id));}
  for(const id of checks.keys())visit(id);
  return {allowed,declared,order};
}
function preflight(scope,plan){
  const spec=index(plan),results=scope.results;
  // Read explicit controls first; nested paths in controls may never enlarge the allowlist.
  for(const p of plan.files)scope.read(p);
  const read=p=>{const f=results.get(p);return !f||f.status!=='present'?null:parse(f.bytes);};
  const expected=new Map(),unverified=new Map();
  for(const c of spec.order){
    const files=new Set(Object.values(c.inputs));
    const add=p=>files.add(spec.declared(p));
    if(c.kind==='linked'){
      const d=read(c.inputs.plan);if(d!==null){assert(object(d),'invalid linked plan');for(const s of array(d.sources,256,1))add(s.path);for(const x of array(d.documents,256,1))add(x.path);}
    }else if(c.kind==='evidence'){
      const d=read(c.inputs.register);if(d!==null){assert(object(d),'invalid evidence register');for(const claim of array(d.claims,10000,1)){if(['unknown','contradicted','assumption'].includes(claim.status)){if(!unverified.has(c.id))unverified.set(c.id,[]);unverified.get(c.id).push({claim:claim.id,status:claim.status});}for(const src of array(claim.sources,256))if(src.path!==undefined)add(src.path);}}
    }else if(c.kind==='reproduce'){
      const d=read(c.inputs.manifest);if(d!==null){assert(object(d),'invalid manifest');for(const f of array(d.files,128,1))add(f.path);}
    }else if(c.kind==='extraction'){
      const d=read(c.inputs.spec);if(d!==null){assert(object(d),'invalid extraction recipe');for(const f of array(d.files,128,1))add(f);for(const p of array(d.parameters,128,1))if(p.requiredIn!==undefined)for(const f of array(p.requiredIn,128))add(f);}
    }
    // Parse top-level JSON controls to reject duplicate properties before invoking helpers.
    for(const p of Object.values(c.inputs))if(p.toLowerCase().endsWith('.json'))read(p);
    expected.set(c.id,[...files]);
  }
  return {...spec,expected,unverified};
}
function toolResult(entry,check,root){
  const script=path.join(skills,entry.skill,'scripts',entry.script);
  const result={id:check.id,kind:check.kind,scope:entry.note};
  if(!fs.existsSync(script)||!fs.lstatSync(script).isFile()||fs.lstatSync(script).isSymbolicLink())return {...result,status:'blocked',reason:'helper not installed: '+entry.skill};
  const bin=entry.python?(process.env.RESEARCHFORGE_PYTHON||(process.platform==='win32'?'python':'python3')):process.execPath;
  const proc=cp.spawnSync(bin,[script,...entry.args(root,check.inputs)],{cwd:root,encoding:'utf8',timeout:25000,maxBuffer:192*1024,windowsHide:true,env:{...Object.fromEntries(Object.entries(process.env).filter(([k])=>/^(PATH|SystemRoot|WINDIR|TEMP|TMP|TMPDIR|HOME|LANG|USERPROFILE|APPDATA|LOCALAPPDATA|PATHEXT)$/i.test(k))),PYTHONUTF8:'1',PYTHONDONTWRITEBYTECODE:'1'}});
  if(proc.error||proc.signal||proc.status===null)return {...result,status:'blocked',reason:'helper unavailable, cancelled, oversized or timed out'};
  if(proc.status!==0&&proc.status!==1)return {...result,status:'blocked',reason:'helper rejected the input or could not run; inspect inputs using the named skill'};
  let report;
  try{report=JSON.parse(proc.stdout);}catch(_){return {...result,status:'blocked',reason:'helper did not return valid JSON'};}
  if(!object(report)||(check.kind==='evidence'&&!Array.isArray(report.checks))||(check.kind==='literature'&&!Array.isArray(report.findings)))return {...result,status:'blocked',reason:'helper output is incompatible with this release'};
  // Structural contracts supplement the exit code; an empty or incompatible pass is not green.
  const validPass={
    numerical:()=>Array.isArray(report.results)&&report.results.length>0&&report.results.every(x=>x.status==='match'),
    linked:()=>report.valid===true&&report.consistent===true,
    data:()=>report.valid===true&&Array.isArray(report.issues)&&!report.issues.length,
    evidence:()=>report.checks.length>0,
    literature:()=>Number.isInteger(report.records)&&report.records>0,
    review:()=>report.structurallyComplete===true&&Array.isArray(report.findings)&&!report.findings.length,
    revision:()=>Array.isArray(report.violations)&&!report.violations.length,
    reproduce:()=>report.unchanged===true&&Array.isArray(report.results)&&report.results.length>0,
    design:()=>report.valid===true&&Array.isArray(report.issues)&&!report.issues.length,
    writing:()=>report.ready===true&&Array.isArray(report.held)&&!report.held.length,
    extraction:()=>report.valid===true&&report.occurrencesCount>0
  };
  if(proc.status===0&&!validPass[check.kind]())return {...result,status:'blocked',reason:'Empty or inconsistent success output; verify helper compatibility and declared checks.'};
  let status=proc.status===1?'findings':'passed';
  let reason=status==='passed'?'Declared checks passed.':'One or more checks found discrepancies.';
  // An exit zero does not mean every declared evidence check is complete.
  if(check.kind==='evidence'&&status==='passed'&&report.checks.some(x=>x.status!=='quote-found')){
    status='blocked';reason='At least one local quote or external/unsupported source remains unchecked.';
  }
  if(check.kind==='literature'&&status==='passed'&&report.findings.some(x=>x.severity==='warning')){
    status='findings';reason='Bibliography contains warnings requiring review.';
  }
  return {...result,status,reason,report};
}
function perform(plan,scope){
  const spec=preflight(scope,plan);
  return withStage(scope.results,root=>{
    const checked=new Map();
    for(const c of spec.order){
      const entry=registry[c.kind],files=spec.expected.get(c.id),missing=files.filter(x=>scope.results.get(x)?.status!=='present');
      const dependencies=c.dependsOn.filter(x=>checked.get(x).status!=='passed');
      let res;
      if(dependencies.length)res={id:c.id,kind:c.kind,status:'blocked',scope:entry.note,reason:'Prerequisite checks did not pass.',dependencies};
      else if(missing.length)res={id:c.id,kind:c.kind,status:'blocked',scope:entry.note,reason:'Required local files missing.',missing};
      else res=toolResult(entry,c,root);
      if(res.status==='passed'&&spec.unverified.has(c.id))res={...res,status:'blocked',reason:'Assumptions, unknown or contradicted claims remain unresolved.',unverifiedClaims:spec.unverified.get(c.id)};
      checked.set(c.id,{...res,inputs:files,nextAction:res.status==='passed'?null:actions[c.kind]});
    }
    const checks=[...checked.values()],summary={passed:0,findings:0,blocked:0};
    for(const x of checks)summary[x.status]++;
    return {version:1,title:plan.title,decision:summary.blocked?'blocked':summary.findings?'needs-review':'checks-passed',
      scientificValidityVerified:false,publicationReady:false,summary,checks,
      snapshot:[...scope.results.values()].map(x=>({path:x.path,status:x.status,sha256:x.sha256||null,bytes:x.bytes?x.bytes.length:null})),
      limitations:['Only explicitly declared checks and approved files were inspected.','A passing check does not prove semantic support, scientific validity, experiment execution, sample independence or publishability.','This report can include private local data: do not publish it automatically.']};
  });
}
function run(root,name){const scope=openScope(root),control=scope.read(name);assert(control.status==='present'&&name.endsWith('.json'),'readable JSON plan required');return perform(parse(control.bytes),scope);}
function escape(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function render(result){
  assert(object(result)&&result.version===1&&label(result.title)&&['blocked','needs-review','checks-passed'].includes(result.decision),'invalid doctor report');
  const checks=array(result.checks,32,1);for(const c of checks)assert(object(c)&&label(c.id)&&label(c.kind)&&['passed','findings','blocked'].includes(c.status)&&label(c.reason),'invalid result');
  const count={passed:0,findings:0,blocked:0};for(const c of checks)count[c.status]++;
  assert(result.decision===(count.blocked?'blocked':count.findings?'needs-review':'checks-passed'),'inconsistent decision');
  const badges=Object.entries(count).map(([k,v])=>'<div class="stat '+k+'"><strong>'+v+'</strong><span>'+k+'</span></div>').join('');
  const cards=checks.map(c=>'<article class="card '+c.status+'"><header><h2>'+escape(c.id)+'</h2><span class="tag">'+escape(c.status)+'</span></header><p class="kind">'+escape(c.kind)+'</p><p>'+escape(c.reason)+'</p><p class="small">'+escape(c.scope||'')+'</p>'+(c.nextAction?'<p><strong>Next action:</strong> '+escape(c.nextAction)+'</p>':'')+'<details><summary>Review evidence and inputs</summary><pre>'+escape(JSON.stringify({inputs:c.inputs,dependencies:c.dependencies,missing:c.missing,unverifiedClaims:c.unverifiedClaims,report:c.report},null,2))+'</pre></details></article>').join('');
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'"><title>ResearchForge Doctor</title><style>body{background:#0b1729;color:#e7f0f7;font:16px system-ui,sans-serif;margin:0}main{max-width:980px;margin:auto;padding:32px}h1{font-size:clamp(28px,5vw,48px);margin:12px 0}h2{font-size:20px;margin:0}.kicker{font-weight:700;letter-spacing:3px;color:#60e9cf}.muted,.small,.kind{color:#a8bed0}.kind{font-size:13px;text-transform:uppercase;letter-spacing:1.4px}.summary{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:25px 0}.stat,.card{background:#15283c;border:1px solid #345269;border-radius:12px;padding:18px}.stat strong{display:block;font-size:34px}.stat span{font-size:14px;text-transform:uppercase}.passed{border-color:#3e9f87}.findings{border-color:#c9a14a}.blocked{border-color:#b96c7d}.cards{display:grid;gap:12px}.card header{display:flex;justify-content:space-between;align-items:center;gap:12px}.tag{font-size:13px;text-transform:uppercase;letter-spacing:1px}.small{font-size:13px}details{margin-top:16px}summary{color:#6de4ce;cursor:pointer}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#091523;padding:14px;border-radius:8px;font-size:12px}.banner{background:#1b3245;border-left:4px solid #61e5c9;padding:16px;line-height:1.5}footer{margin-top:36px;color:#adbfd0;font-size:13px}@media(max-width:480px){main{padding:18px}.stat{padding:10px}.stat strong{font-size:26px}}</style></head><body><main><div class="kicker">RESEARCHFORGE / DOCTOR</div><h1>'+escape(result.title)+'</h1><div class="banner"><strong>'+escape(result.decision.toUpperCase())+'</strong><br>Declared research checks only — not approval to publish. No scientific validity or execution certification.</div><section class="summary">'+badges+'</section><div class="cards">'+cards+'</div><footer>Local, read-only report. Private results must stay within the authorized research workspace.</footer></main></body></html>\n';
}
const catalog=()=>Object.entries(registry).map(([kind,r])=>({kind,skill:r.skill,requiredInputs:r.keys,optionalInputs:r.optional||[],scope:r.note}));
module.exports={run,render,catalog};
if(require.main===module){
  try{
    const [op,a,b,...extra]=process.argv.slice(2);
    assert(!extra.length,'too many arguments');
    if(op==='list'&&!a&&!b)console.log(JSON.stringify({checks:catalog()},null,2));
    else if(op==='run'&&a&&b){const report=run(a,b);console.log(JSON.stringify(report,null,2));process.exitCode=report.decision==='checks-passed'?0:1;}
    else if(op==='report'&&a&&!b){const f=fs.lstatSync(a);assert(f.isFile()&&!f.isSymbolicLink()&&f.size<=16*1024*1024,'ordinary bounded report required');console.log(render(parse(fs.readFileSync(a))));}
    else throw Error('usage: doctor list | run ROOT PLAN.json | report REPORT.json');
  }catch(e){console.error('Invalid doctor input: '+e.message);process.exitCode=2;}
}
