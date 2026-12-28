'use strict';
const {label,requireValue: check} = require('./scope');
const {compare} = require('./compare');

const origins = ['measured','simulated','planned'];
const axes = ['metric','version','condition','point','reference','origin'];
const sampling = ['sample','stage','reading'];
const tolerances = ['abs_tol','rel_tol'];
const object = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const unknown = x => !label(x) || /^(?:unknown|unspecified|n\/?a|nr|none|null|unclear|未知|未注明|\?|tbd)$/i.test(x);

function parse(text) {
  let data;
  try { data=JSON.parse(text); }
  catch (_) { check(false,'invalid JSON'); }
  // JSON.parse silently keeps the last copy of a repeated property. Reject ambiguity,
  // including escaped spellings. JSON syntax has already been checked above.
  const tokens=/"(?:[^"\\]|\\.)*"|[{}]/g, stack=[];
  let token;
  while ((token=tokens.exec(text))) {
    if (token[0]==='{') stack.push(new Set());
    else if (token[0]==='}') stack.pop();
    else {
      let i=tokens.lastIndex;
      while (i<text.length && /\s/.test(text[i])) i++;
      if (text[i]!==':') continue;
      const names=stack[stack.length-1], name=JSON.parse(token[0]);
      check(!names.has(name),'duplicate JSON property');
      names.add(name);
    }
  }
  return data;
}
function validateRow(row, locator, source) {
  check(object(row) && label(row.key) && label(row.unit) && Number.isFinite(row.value),
    'invalid key, unit or numeric value at '+locator);
  const fields = ['key','unit','value',...axes,...sampling];
  if (source) fields.push(...tolerances);
  check(Object.keys(row).every(k=>fields.includes(k)), 'unexpected record field at '+locator);
  for (const t of tolerances) {
    if (row[t]!==undefined) check(Number.isFinite(row[t]) && row[t]>=0, 'invalid tolerance at '+locator);
  }
  for (const name of [...axes,...sampling]) {
    check(row[name]===undefined || row[name]===null || row[name]==='' || label(row[name]), 'invalid '+name+' at '+locator);
  }
  return {...row,locator};
}
function records(file,text,source) {
  const rows = new Map();
  const add = (row,where)=>{
    check(rows.size<10000,'too many records');
    const item=validateRow(row,file+'#'+where,source);
    check(!rows.has(item.key),'duplicate record key at '+item.locator);
    rows.set(item.key,item);
  };
  if (/\.json$/i.test(file)) {
    const d = parse(text);
    const input=Array.isArray(d) ? d : object(d) && d.valid===true && Array.isArray(d.issues) && !d.issues.length && d.rows;
    check(Array.isArray(input),'expected record array or validated data prepare output');
    input.forEach((row,i)=>add(row,'row='+ (i+1)));
  } else {
    text.split(/\r\n?|\n/).forEach((line,i)=>{
      const s=line.trim();
      if (s.startsWith('@result ')) add(parse(s.slice(8)),'line='+(i+1));
      else check(!s.startsWith('@result'),'bad result marker at line '+(i+1));
    });
  }
  return rows;
}

// Identity is explicit. One key names one result; two aliases may not inflate counts.
function unclear(row) {
  const needed = sampling.some(k=>row[k]!==undefined) ? axes.concat(sampling) : axes;
  return needed.concat('unit').filter(k=>unknown(row[k]) || (k==='origin' && !origins.includes(row[k])));
}
function summarize(baseline) {
  const groups = new Map(), identities=new Set(), specimens=new Set();
  let ungrouped=0;
  for (const r of baseline.values()) {
    if (unclear(r).length) continue;
    const signature = JSON.stringify([...axes,...sampling].map(k=>r[k]));
    check(!identities.has(signature),'duplicate result dimensions at '+r.locator);
    identities.add(signature);
    if (!r.sample) { ungrouped++; continue; }
    const {origin,version,condition,metric,point,reference,sample,stage}=r;
    const fields={origin,version,condition,metric,point,reference};
    const id=JSON.stringify(fields);
    if (!groups.has(id)) groups.set(id,{fields,samples:new Map(),records:0});
    const g=groups.get(id);
    g.records++;
    if (!g.samples.has(sample)) g.samples.set(sample,new Map());
    const stages=g.samples.get(sample);
    stages.set(stage,(stages.get(stage)||0)+1);
    if (origin==='measured') specimens.add(sample);
  }
  return {
    measuredSampleIds:specimens.size, independenceVerified:false, ungrouped,
    groups:[...groups.values()].map(g=>{
      const samples=[...g.samples].map(([id,stages])=>({id,stages:Object.fromEntries(stages)}));
      const sampleStages=samples.reduce((n,s)=>n+Object.keys(s.stages).length,0);
      return {...g.fields,records:g.records,distinctSamples:samples.length,sampleStages,
        repeatedReadings:g.records-sampleStages,samples};
    })
  };
}

function reconcile(plan,loaded) {
  const results=[], baseline=new Map(), invalid=new Set();
  for (const src of plan.sources) {
    const rows=loaded.get(src.path);
    if (!rows) continue;
    const keys=new Set(src.keys);
    for (const key of keys) {
      const r=rows.get(key);
      if (!r) { results.push({key,status:'missing-source-record',path:src.path}); continue; }
      const fields=unclear(r);
      if (fields.length || r.origin!==src.origin) {
        invalid.add(key);
        results.push({key,status:fields.length?'unverified-source':'source-origin-conflict',
          fields,declared:src.origin,actual:r.origin,baseline:r.locator});
      } else baseline.set(key,r);
    }
    for (const [key,row] of rows) {
      if (!keys.has(key)) results.push({key,status:'unexpected-source-record',baseline:row.locator});
    }
  }
  for (const doc of plan.documents) {
    const rows=loaded.get(doc.path);
    if (!rows) continue;
    const required=new Set(doc.expects);
    for (const key of required) {
      const b=baseline.get(key), r=rows.get(key);
      const hit={key,path:doc.path,baseline:b && b.locator,observed:r && r.locator};
      if (!r) { results.push({...hit,status:'missing'}); continue; }
      if (!b) { results.push({...hit,status:invalid.has(key)?'invalid-baseline':'unavailable-baseline'}); continue; }
      const fields=unclear(r);
      if (fields.length) { results.push({...hit,status:'unverified',fields}); continue; }
      const differences=[...axes,...sampling].filter(f=>b[f]!==r[f])
        .map(field=>({field,expected:b[field],actual:r[field]}));
      if (differences.length) {
        results.push({...hit,status:b.origin!==r.origin?'origin-conflict':'context-conflict',differences});
        continue;
      }
      const [out]=compare({baseline:[b],observed:[r],conversions:plan.conversions});
      results.push({...hit,...out});
    }
    for (const [key,row] of rows) {
      if (!required.has(key)) results.push({key,status:'extra',path:doc.path,observed:row.locator});
    }
  }
  return {results,counts:summarize(baseline)};
}
module.exports={records,parse,object,origins,reconcile};
