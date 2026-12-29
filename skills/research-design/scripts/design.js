'use strict';
const fs=require('fs');
const assert=(ok,msg)=>{if(!ok)throw Error(msg);};
const str=x=>typeof x==='string'&&x.trim().length>0;
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const scalar=x=>typeof x==='string'&&x.trim().length>0||typeof x==='boolean'||Number.isFinite(x);
const read=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));
const out=x=>console.log(JSON.stringify(x,null,2));
function parseCsvRows(text, sep=',') {
  text=text.replace(/^\uFEFF/,'');
  const rows=[]; let row=[], cell='', state='start';
  const field=()=>{row.push(cell);cell='';state='start';};
  const line=()=>{field();if(row.some(c=>c.length>0))rows.push(row);row=[];};
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(state==='quoted'){if(c==='"'){if(text[i+1]==='"'){cell+='"';i++;}else state='closed';}else cell+=c;}
    else if(c===sep)field();
    else if(c==='\r'||c==='\n'){if(c==='\r'&&text[i+1]==='\n')i++;line();}
    else if(state==='closed')throw Error('unexpected char after quote');
    else if(c==='"'){assert(state==='start','unexpected quote');state='quoted';}
    else{state='unquoted';cell+=c;}
  }
  assert(state!=='quoted','unterminated quote');
  if(row.length||cell.length||state!=='start')line();
  assert(rows.length>=2,'CSV requires header and data rows');
  const [headers,...body]=rows;
  assert(headers.every(h=>h.trim())&&new Set(headers.map(h=>h.trim())).size===headers.length,'duplicate/empty CSV header');
  assert(body.every(r=>r.length===headers.length),'ragged CSV row');
  return body.map(r=>{const o=Object.create(null);headers.forEach((h,idx)=>{o[h.trim()]=(r[idx]??'').trim();});return o;});
}
function loadRecords(file, sep=',') {
  const raw=fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'');
  if(file.toLowerCase().endsWith('.csv')||file.toLowerCase().endsWith('.tsv')){
    return parseCsvRows(raw, file.toLowerCase().endsWith('.tsv')?'\t':sep);
  }
  const d=JSON.parse(raw);
  const rows=Array.isArray(d)?d:d?.rows;
  assert(Array.isArray(rows)&&rows.length,'records must be a nonempty array');
  return rows;
}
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
    if(r.replicate>d.replicates){issues.push({issue:'duplicate-or-excess-replicate',conditionId:c.conditionId,replicate:r.replicate});continue;}
    if(seenCaseRep.has(pair)){issues.push({issue:'duplicate-condition-replicate',conditionId:c.conditionId,replicate:r.replicate});continue;}
    seenCaseRep.add(pair);counts.set(k,(counts.get(k)||0)+1);
  }
  for(const [k,c] of cases)for(let i=1;i<=d.replicates;i++)if(!seenCaseRep.has(JSON.stringify([k,i])))issues.push({issue:'missing-run',conditionId:c.conditionId,replicate:i});
  return {valid:issues.length===0,expectedRuns:cases.size*d.replicates,observedRows:rows.length,coverage:[...cases.entries()].map(([k,c])=>({conditionId:c.conditionId,baseline:c.baseline,expected:d.replicates,observed:counts.get(k)||0})),issues,scientificValidityVerified:false};
}
const PHASE_MAP = new Map([
  ['zero','zero'],['恒重基准','zero'],['零载','zero'],['初读','zero'],['基准','zero'],
  ['loading','loading'],['加载','loading'],['分级加载','loading'],
  ['unloading','unloading'],['卸载','unloading'],['回零','unloading'],['卸后残余','unloading'],['卸载残余','unloading'],['残余','unloading'],
  ['repeat','repeat'],['重复','repeat'],['复测','repeat']
]);
function resolvePhase(rawP, customMap){
  const t=rawP.trim();
  if(customMap&&Object.prototype.hasOwnProperty.call(customMap,t)){assert(['zero','loading','unloading','repeat'].includes(customMap[t]),'invalid phase alias');return customMap[t];}
  const direct=PHASE_MAP.get(t.toLowerCase())||PHASE_MAP.get(t);
  if(direct)return direct;
  return null;
}
function countSpecimens(cfg, rows){
  assert(obj(cfg)&&str(cfg.specimenField)&&str(cfg.stepField),'specimenField and stepField required');
  const specF=cfg.specimenField, stepF=cfg.stepField, groupF=cfg.groupField??null, phaseF=cfg.phaseField??null, loadF=cfg.loadField??null;
  const groupMapObj=cfg.specimenGroups??null;
  const specimens=new Set(), specToGroup=new Map(), groupSpecimens=new Map();
  const seenStates=new Set();
  let zeroPoints=0, loadingPoints=0, unloadingPoints=0, repeatReadings=0;
  const issues=[];
  for(let i=0;i<rows.length;i++){
    const r=rows[i];
    assert(obj(r),'row must be object');
    assert(['string','number'].includes(typeof r[specF])&&['string','number'].includes(typeof r[stepF]),'invalid specimen or step identifier');
    const sid=String(r[specF]??'').trim();
    const step=String(r[stepF]??'').trim();
    assert(sid&&step,'missing specimenField or stepField at row '+(i+1));
    specimens.add(sid);
    let grp=null;
    if(groupF){grp=String(r[groupF]??'').trim();assert(grp,'missing groupField at row '+(i+1));}
    else if(groupMapObj&&Object.prototype.hasOwnProperty.call(groupMapObj,sid))grp=String(groupMapObj[sid]);
    if(grp!==null){
      if(specToGroup.has(sid)&&specToGroup.get(sid)!==grp)issues.push({issue:'specimen-in-multiple-groups',specimenId:sid,groups:[specToGroup.get(sid),grp]});
      specToGroup.set(sid,grp);
      if(!groupSpecimens.has(grp))groupSpecimens.set(grp,new Set());
      groupSpecimens.get(grp).add(sid);
    }
    let phase='loading';
    if(phaseF){
      const rawP=String(r[phaseF]??'').trim();
      const mapped=resolvePhase(rawP,cfg.phaseAliases);
      assert(mapped,'unsupported phase "'+rawP+'" at row '+(i+1));
      phase=mapped;
    }
    if(loadF!==null&&r[loadF]!==undefined&&r[loadF]!==null&&String(r[loadF]).trim()!==''){
      const rawLoad=String(r[loadF]).trim();
      const lv=Number(rawLoad);
      assert(/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(rawLoad)&&Number.isFinite(lv),'non-numeric loadField at row '+(i+1));
      if(lv===0&&phase==='loading')phase='zero';
    }else if(!phaseF&&(step==='0'||step.toLowerCase()==='zero')){
      phase='zero';
    }
    if(phase==='repeat'){repeatReadings++;continue;}
    const stateKey=JSON.stringify([sid,phase,step]);
    if(seenStates.has(stateKey)){repeatReadings++;continue;}
    seenStates.add(stateKey);
    if(phase==='zero')zeroPoints++;
    else if(phase==='unloading')unloadingPoints++;
    else loadingPoints++;
  }
  const perGroup=Object.create(null);
  for(const [g,set] of groupSpecimens)perGroup[g]=set.size;
  if(cfg.claimedSampleSize!==undefined){
    assert(Number.isInteger(cfg.claimedSampleSize)&&cfg.claimedSampleSize>0,'claimedSampleSize must be positive integer');
    if(cfg.claimedSampleSize!==specimens.size)issues.push({issue:cfg.claimedSampleSize>specimens.size?'pseudoreplication-load-steps-counted-as-specimens':'specimen-count-mismatch',claimedSampleSize:cfg.claimedSampleSize,independentSpecimens:specimens.size});
  }
  if(cfg.expectedSpecimens!==undefined&&specimens.size!==cfg.expectedSpecimens)issues.push({issue:'specimen-count-mismatch',expected:cfg.expectedSpecimens,actual:specimens.size});
  if(cfg.expectedPerGroup!==undefined){
    assert(groupSpecimens.size>0,'expectedPerGroup requires group labels');
    for(const [g,cnt] of Object.entries(perGroup))if(cnt!==cfg.expectedPerGroup)issues.push({issue:'group-specimen-count-mismatch',group:g,expected:cfg.expectedPerGroup,actual:cnt});
  }
  if(cfg.expectedLoadingPoints!==undefined&&loadingPoints!==cfg.expectedLoadingPoints)issues.push({issue:'loading-points-mismatch',expected:cfg.expectedLoadingPoints,actual:loadingPoints});
  return {
    valid:issues.length===0,
    totalRows:rows.length,
    independentSpecimens:specimens.size,
    distinctSpecimenIds:specimens.size,independenceVerified:false,
    specimenIds:[...specimens],
    specimensPerGroup:perGroup,
    nonZeroLoadingPoints:loadingPoints,
    zeroBaselinePoints:zeroPoints,
    unloadingPoints,
    repeatReadings,
    issues
  };
}
try{
  const [op,file,actual,...extra]=process.argv.slice(2);assert(file&&!extra.length,'usage: design matrix SPEC | audit SPEC RUNS | steps CONFIG RECORDS');
  if(op==='steps'){
    assert(actual,'usage: design steps CONFIG RECORDS');
    const cfg=read(file), rows=loadRecords(actual,cfg.delimiter??',');
    const r=countSpecimens(cfg,rows);out(r);process.exitCode=r.valid?0:1;
  }else{
    const {d,cases,key}=spec(read(file));
    if(op==='matrix'&&!actual)out(matrix(d,cases));
    else if(op==='audit'&&actual){const rows=read(actual),r=audit(d,cases,key,rows);out(r);process.exitCode=r.valid?0:1;}
    else throw Error('usage: design matrix SPEC | audit SPEC RUNS | steps CONFIG RECORDS');
  }
}catch(e){console.error('Invalid input: '+e.message);process.exitCode=2;}
