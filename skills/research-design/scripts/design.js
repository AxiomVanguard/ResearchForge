'use strict';
const fs=require('fs');
const assert=(ok,msg)=>{if(!ok)throw Error(msg);};
const str=x=>typeof x==='string'&&x.trim().length>0;
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const scalar=x=>typeof x==='string'&&x.trim().length>0||typeof x==='boolean'||Number.isFinite(x);
const read=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));
const out=x=>console.log(JSON.stringify(x,null,2));
function spec(d){
  assert(obj(d)&&str(d.question)&&str(d.outcome)&&Array.isArray(d.factors)&&d.factors.length&&d.factors.length<=20,'question, outcome and 1–20 factors required');
  assert(['factorial','one-at-a-time','custom'].includes(d.layout),'invalid layout');
  assert(Number.isInteger(d.replicates)&&d.replicates>0&&d.replicates<=1000,'replicates must be 1–1000');
  assert(str(d.observationUnit)&&str(d.replicateRationale),'observation unit and replicate rationale required');
  const factors=new Map();
  for(const f of d.factors){
    assert(obj(f)&&str(f.name)&&!factors.has(f.name)&&Array.isArray(f.levels)&&f.levels.length&&f.levels.every(scalar),'invalid factor');
    assert(new Set(f.levels.map(JSON.stringify)).size===f.levels.length,'duplicate level '+f.name);
    if(f.unit!==undefined)assert(str(f.unit),'invalid factor unit');
    factors.set(f.name,f);
  }
  const names=[...factors.keys()];
  function key(v){
    assert(obj(v)&&Object.keys(v).length===names.length&&names.every(n=>Object.prototype.hasOwnProperty.call(v,n)&&factors.get(n).levels.some(x=>Object.is(x,v[n])||x===v[n])),'unknown/missing factor level');
    return JSON.stringify(names.map(n=>v[n]));
  }
  const baseline=key(d.baseline);
  let conditions=[];
  if(d.layout==='factorial'){
    let count=1;for(const f of factors.values()){count*=f.levels.length;assert(count<=10000,'factorial exceeds 10000 conditions');}
    conditions=[Object.create(null)];
    for(const f of factors.values())conditions=conditions.flatMap(c=>f.levels.map(x=>({...c,[f.name]:x})));
  }else if(d.layout==='one-at-a-time'){
    conditions=[d.baseline];
    for(const f of factors.values())for(const x of f.levels)if(x!==d.baseline[f.name])conditions.push({...d.baseline,[f.name]:x});
  }else{
    assert(Array.isArray(d.conditions)&&d.conditions.length,'custom conditions required');conditions=d.conditions;
  }
  assert(conditions.length*d.replicates<=100000,'design exceeds 100000 runs');
  const cases=new Map();
  for(const c of conditions){
    const k=key(c);assert(!cases.has(k),'duplicate condition');
    cases.set(k,{conditionId:'C'+String(cases.size+1).padStart(3,'0'),factors:c,baseline:k===baseline});
  }
  assert(cases.has(baseline),'baseline condition missing from custom design');
  return {d,cases,key};
}
function matrix(d,cases){
  const runs=[];for(const c of cases.values())for(let i=1;i<=d.replicates;i++)runs.push({plannedRunId:c.conditionId+'-R'+i,conditionId:c.conditionId,factors:c.factors,replicate:i,baseline:c.baseline});
  return {layout:d.layout,question:d.question,outcome:d.outcome,observationUnit:d.observationUnit,replicateRationale:d.replicateRationale,conditions:[...cases.values()],runs,executionOrderAssigned:false,note:'Planned rows only, not observed data. Sample size, independence, randomization and power are not verified.'};
}
function audit(d,cases,key,rows){
  assert(Array.isArray(rows),'actual runs require an array');
  const seenSample=new Set(),seenCaseRep=new Set(),counts=new Map(),issues=[];
  for(const r of rows){
    assert(obj(r)&&str(r.sampleId)&&Number.isInteger(r.replicate)&&r.replicate>0,'sampleId and positive replicate required');
    const k=key(r.factors);
    if(seenSample.has(r.sampleId))issues.push({issue:'duplicate-sample-id',sampleId:r.sampleId});seenSample.add(r.sampleId);
    if(!cases.has(k)){issues.push({issue:'unexpected-condition',sampleId:r.sampleId});continue;}
    const c=cases.get(k),pair=JSON.stringify([k,r.replicate]);
    if(r.replicate>d.replicates){issues.push({issue:'unexpected-replicate',conditionId:c.conditionId,replicate:r.replicate});continue;}
    if(seenCaseRep.has(pair)){issues.push({issue:'duplicate-condition-replicate',conditionId:c.conditionId,replicate:r.replicate});continue;}
    seenCaseRep.add(pair);counts.set(k,(counts.get(k)||0)+1);
  }
  for(const [k,c] of cases)for(let i=1;i<=d.replicates;i++)if(!seenCaseRep.has(JSON.stringify([k,i])))issues.push({issue:'missing-run',conditionId:c.conditionId,replicate:i});
  return {valid:issues.length===0,expectedRuns:cases.size*d.replicates,observedRows:rows.length,coverage:[...cases.entries()].map(([k,c])=>({conditionId:c.conditionId,baseline:c.baseline,expected:d.replicates,observed:counts.get(k)||0})),issues,scientificValidityVerified:false};
}
try{
  const [op,file,actual,...extra]=process.argv.slice(2);assert(file&&!extra.length,'usage: design matrix SPEC | audit SPEC RUNS');
  const {d,cases,key}=spec(read(file));
  if(op==='matrix'&&!actual)out(matrix(d,cases));
  else if(op==='audit'&&actual){const rows=read(actual),r=audit(d,cases,key,rows);out(r);process.exitCode=r.valid?0:1;}
  else throw Error('usage: design matrix SPEC | audit SPEC RUNS');
}catch(e){console.error('Invalid input: '+e.message);process.exitCode=2;}
