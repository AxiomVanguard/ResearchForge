'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const catalog=require('../references/playbooks.json');
const assert=(ok,msg)=>{if(!ok)throw Error(msg);};
const str=x=>typeof x==='string'&&x.trim().length>0;
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const read=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));
const out=x=>console.log(JSON.stringify(x,null,2));
const token=x=>str(x)&&/^[a-z][a-z0-9-]{0,63}$/.test(x);
function unique(xs,label,validate=str){
  assert(Array.isArray(xs)&&xs.every(validate)&&new Set(xs).size===xs.length,'invalid/duplicate '+label);return xs;
}
function index(xs,label){
  assert(Array.isArray(xs),label+' must be an array');
  const m=new Map();for(const x of xs){assert(obj(x)&&token(x.id)&&!m.has(x.id),'invalid/duplicate '+label+' id');m.set(x.id,x);}return m;
}
function canonical(x){
  if(Array.isArray(x))return '['+x.map(canonical).join(',')+']';
  if(obj(x))return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}';
  return JSON.stringify(x);
}
const hash=x=>crypto.createHash('sha256').update(canonical(x)).digest('hex');
function checkGraph(steps){
  const m=index(steps,'step');assert(m.size>0,'empty workflow');
  for(const s of m.values()){
    assert(token(s.skill)&&str(s.action)&&str(s.artifact),'incomplete step '+s.id);
    unique(s.checks,'checks for '+s.id,token);assert(s.checks.length,'step requires checks');
    unique(s.dependsOn,'dependencies for '+s.id,token);
    for(const p of s.dependsOn)assert(m.has(p)&&p!==s.id,'unknown or self dependency '+p);
  }
  const visiting=new Set(),visited=new Set(),ordered=[];
  function walk(id){if(visited.has(id))return;assert(!visiting.has(id),'cycle at '+id);visiting.add(id);for(const dep of m.get(id).dependsOn)walk(dep);visiting.delete(id);visited.add(id);ordered.push(id);}
  for(const id of m.keys())walk(id);return {m,ordered};
}
const book=index(catalog.workflows,'workflow');
for(const w of book.values()){assert(str(w.title)&&str(w.purpose),'invalid workflow catalog');checkGraph(w.steps);}
function makePlan(task){
  assert(obj(task)&&str(task.taskId)&&str(task.goal)&&book.has(task.workflow),'taskId, goal and valid workflow required; use mode list');
  const constraints=unique(task.constraints??[],'constraints'),acceptance=index(task.acceptance,'acceptance');
  assert(acceptance.size>0,'at least one user acceptance criterion is required');
  for(const a of acceptance.values())assert(str(a.description),'acceptance description required');
  const available=task.availableSkills===undefined?null:new Set(unique(task.availableSkills,'availableSkills',token));
  const w=book.get(task.workflow);
  const steps=w.steps.map(s=>({...s,route:available===null?'availability-unknown':available.has(s.skill)?'skill':'manual-fallback'}));
  const core={version:1,catalogVersion:catalog.version,taskId:task.taskId,workflow:w.id,goal:task.goal,constraints,acceptance:[...acceptance.values()].map(a=>({id:a.id,description:a.description})),steps};
  return {...core,planId:hash(core)};
}
function validatePlan(plan){
  assert(obj(plan)&&plan.version===1&&plan.catalogVersion===catalog.version&&str(plan.taskId)&&str(plan.goal)&&book.has(plan.workflow),'invalid plan');
  const {planId,...core}=plan;assert(typeof planId==='string'&&/^[0-9a-f]{64}$/.test(planId)&&hash(core)===planId,'plan identity mismatch; use original plan or replan explicitly');
  const {m,ordered}=checkGraph(plan.steps);
  const a=index(plan.acceptance,'acceptance');assert(a.size>0,'acceptance required');
  for(const x of a.values())assert(str(x.description),'acceptance description missing');
  unique(plan.constraints,'constraints');
  return {m,ordered,a};
}
function checkRecords(records,allowed,label){
  const m=index(records??[],label);
  for(const x of m.values()){
    assert(allowed.has(x.id),'unknown '+label+' '+x.id);
    assert(['pass','fail','unknown'].includes(x.result),'invalid result on '+x.id);
    if(x.result!=='unknown')assert(str(x.locator),'evidence locator required for '+x.id);
    if(x.result==='unknown')assert(str(x.note),'reason required for unknown '+x.id);
  }return m;
}
function assess(plan,state){
  const {m,ordered,a}=validatePlan(plan);
  assert(obj(state)&&state.planId===plan.planId,'checkpoint does not belong to this plan');
  const sm=index(state.steps??[],'checkpoint step'),requested=index(state.invalidated??[],'invalidated step');
  const stale=new Set();
  for(const x of requested.values()){assert(m.has(x.id)&&str(x.reason),'invalidated step requires valid id and reason');stale.add(x.id);}
  for(const x of sm.values()){
    assert(m.has(x.id)&&['pending','running','done','blocked','failed'].includes(x.status),'invalid checkpoint step/status '+x.id);
    if(['blocked','failed'].includes(x.status))assert(str(x.reason),'blocked/failed requires reason');
    checkRecords(x.checks,new Set(m.get(x.id).checks),'step checks for '+x.id);
  }
  for(const id of ordered)if(m.get(id).dependsOn.some(dep=>stale.has(dep)))stale.add(id);
  const results=new Map(),findings=[];
  for(const id of ordered){
    const def=m.get(id),s=sm.get(id),deps=def.dependsOn.filter(x=>results.get(x).status!=='verified');
    const evidence=checkRecords(s?.checks,new Set(def.checks),'step checks for '+id);
    const missing=def.checks.filter(c=>evidence.get(c)?.result!=='pass');
    let status='pending',reason=null;
    if(stale.has(id)){status='stale';reason=requested.get(id)?.reason??'upstream step invalidated';}
    else if(deps.length){status='waiting';reason='dependencies not verified';if(s?.status==='done')findings.push({id,issue:'completed-before-dependencies',dependencies:deps});}
    else if(s?.status==='done'){
      if(missing.length){status='incomplete';reason='missing, failed, or unknown required check';findings.push({id,issue:'unverified-completion',checks:missing});}
      else status='verified';
    }else if(s?.status==='failed'||s?.status==='blocked'){status=s.status;reason=s.reason;}
    else if(s?.status==='running')status='running';
    else status='ready';
    results.set(id,{id,skill:def.skill,route:def.route,artifact:def.artifact,status,reason,unverifiedDependencies:deps,missingChecks:missing});
  }
  const ac=checkRecords(state.acceptance,new Set(a.keys()),'acceptance results');
  const allSteps=[...results.values()].every(x=>x.status==='verified');
  const criteria=[...a.values()].map(x=>({id:x.id,description:x.description,result:ac.get(x.id)?.result??'unknown',locator:ac.get(x.id)?.locator??null,usable:allSteps&&ac.get(x.id)?.result==='pass'}));
  const valid=allSteps&&criteria.every(x=>x.usable);
  const ready=[...results.values()].filter(x=>['ready','running','incomplete','stale'].includes(x.status)&&!x.unverifiedDependencies.length).map(x=>({id:x.id,skill:x.skill,route:x.route,reason:x.reason??x.status}));
  return {taskId:plan.taskId,workflow:plan.workflow,planId:plan.planId,complete:valid,evidenceIndependentlyVerified:false,verifiedSteps:[...results.values()].filter(x=>x.status==='verified').map(x=>x.id),ready,blocked:[...results.values()].filter(x=>['failed','blocked'].includes(x.status)),stale:[...stale],steps:[...results.values()],acceptance:criteria,findings};
}
function invalidate(plan,state,changes){
  assess(plan,state); // validates the original checkpoint before any transition
  const requested=index(changes,'invalidation changes');assert(requested.size>0,'at least one changed step is required');
  const merged=new Map((state.invalidated??[]).map(x=>[x.id,x]));
  for(const x of requested.values())merged.set(x.id,x);
  const impact=assess(plan,{...state,invalidated:[...merged.values()]});
  const affected=new Set(impact.stale);
  const before=index(state.steps??[],'checkpoint step');
  const previous=state.invalidationHistory??[];
  assert(Array.isArray(previous),'invalidationHistory must be an array');
  // Preserve the prior checkpoint externally; this new checkpoint drops stale checks and overall acceptance.
  return {...state,steps:plan.steps.map(step=>affected.has(step.id)?{id:step.id,status:'pending',checks:[]}:before.get(step.id)).filter(Boolean),acceptance:[],invalidated:[],invalidationHistory:[...previous,{changes:[...merged.values()],affected:[...affected]}]};
}
try{
  const [op,...args]=process.argv.slice(2);
  if(op==='list'&&args.length===0)out({catalogVersion:catalog.version,workflows:[...book.values()].map(w=>({id:w.id,title:w.title,purpose:w.purpose,steps:w.steps.length}))});
  else if(op==='plan'&&args.length===1)out(makePlan(read(args[0])));
  else if(op==='assess'&&args.length===2){const report=assess(read(args[0]),read(args[1]));out(report);process.exitCode=report.complete?0:1;}
  else if(op==='report'&&args.length===2){const p=read(args[0]),s=read(args[1]);console.log(require('./report.js').renderReport(assess(p,s),p,s));}
  else if(op==='invalidate'&&args.length===3)out(invalidate(read(args[0]),read(args[1]),read(args[2])));
  else throw Error('usage: mode list | mode plan TASK | mode assess PLAN CHECKPOINT | mode invalidate PLAN CHECKPOINT CHANGES | mode report PLAN CHECKPOINT');
}catch(e){console.error('Invalid input: '+e.message);process.exitCode=2;}
