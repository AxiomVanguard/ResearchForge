#!/usr/bin/env node
'use strict';

const {readScope,label,requireValue:check} = require('./scope');
const {records,parse,object,origins,reconcile} = require('./records');

function fields(input,keys) {
  check(object(input) && Object.keys(input).every(k=>keys.includes(k)), 'invalid object or unexpected field');
}
function list(items,max=256,min=1) {
  check(Array.isArray(items) && items.length>=min && items.length<=max,'missing or oversized list');
  return items;
}
function labels(items,max,min) {
  list(items,max,min);
  check(items.every(label) && new Set(items).size===items.length,'invalid or duplicate labels');
  return items;
}

function find(scope,request) {
  fields(request,['files','terms']);
  const terms=labels(request.terms,64);
  labels(request.files).forEach(scope.reserve);
  const seen=new Set();
  let remaining=10000;
  const files=request.files.map(path=>{
    const {status,text}=scope.read(path,['.txt','.md','.csv','.json','.html']);
    const hits=[];
    if (status==='present') {
      let number=0;
      for (const [line] of text.matchAll(/[^\r\n]*(?:\r\n?|\n|$)/g)) {
        check(++number<=250000,'too many lines');
        terms.forEach((term,index)=>{
          if (line.includes(term)) {
            check(remaining-- > 0,'too many hits, narrow the search');
            hits.push({termIndex:index,line:number});
            seen.add(index);
          }
        });
      }
    }
    return {path,status,hits};
  });
  const missingTerms=terms.map((_,i)=>i).filter(i=>!seen.has(i));
  return {valid:!missingTerms.length && files.every(f=>f.status==='present'),
    semanticSupportVerified:false,files,missingTerms};
}

// Resolve every edge before opening data files. Only declared paths can become nodes.
function graph(scope,plan) {
  fields(plan,['sources','documents','conversions']);
  const owners=new Map(), edges=new Map(), docs=new Set();
  let budget=10000;
  for (const s of list(plan.sources)) {
    fields(s,['path','origin','keys']);
    scope.reserve(s.path);
    check(origins.includes(s.origin),'unknown source origin');
    edges.set(s.path,new Set());
    for (const key of labels(s.keys,10000)) {
      check(!owners.has(key),'ambiguous source key');
      owners.set(key,s.path);
      budget--;
    }
  }
  for (const d of list(plan.documents)) {
    fields(d,['path','expects','dependsOn']);
    scope.reserve(d.path);
    docs.add(d.path);
    edges.set(d.path,new Set());
  }
  for (const d of plan.documents) {
    for (const key of labels(d.expects,10000)) {
      check(owners.has(key),'no source declared for expected key');
      edges.get(owners.get(key)).add(d.path);
      budget--;
    }
    if (d.dependsOn!==undefined) for (const p of labels(d.dependsOn,256,0)) {
      check(docs.has(p),'dependency must be a declared document');
      edges.get(p).add(d.path);
    }
  }
  check(budget>=0,'too many keys and expectations');
  const active=new Set(), done=new Set();
  function visit(p) {
    check(!active.has(p),'cyclic dependency');
    if (done.has(p)) return;
    active.add(p);
    for (const child of edges.get(p)) visit(child);
    active.delete(p);
    done.add(p);
  }
  docs.forEach(visit);
  const pairs=new Set();
  if (plan.conversions!==undefined) for (const c of list(plan.conversions,64,0)) {
    fields(c,['from','to','scale','offset']);
    const id=JSON.stringify([c.from,c.to]);
    check(label(c.from) && label(c.to) && c.from!==c.to && Number.isFinite(c.scale) &&
      c.scale>0 && Number.isFinite(c.offset) && !pairs.has(id),'invalid or duplicate conversion');
    pairs.add(id);
  }
  return edges;
}

function impact(now,previous,edges) {
  check(object(previous),'expected previous snapshot');
  const old=previous.snapshot || previous;
  check(object(old) && old.version===1 && old.planHash===now.planHash &&
    Array.isArray(old.files) && old.files.length===now.files.length,'different plan or invalid snapshot');
  const changed=[], unavailable=[];
  now.files.forEach((file,i)=>{
    const before=old.files[i];
    check(object(before) && before.path===file.path &&
      (['present','non-text'].includes(before.status) ?
        typeof before.hash==='string' && /^[a-f0-9]{64}$/.test(before.hash) :
        ['unsupported','missing'].includes(before.status) && before.hash===undefined),
      'invalid snapshot entry');
    if (file.status!==before.status || file.hash!==before.hash) changed.push(file.path);
    if (file.status!=='present') unavailable.push(file.path);
  });
  const affected=new Set(changed.concat(unavailable));
  for (const p of affected) for (const child of edges.get(p)) affected.add(child);
  return {changed,unavailable,affected:[...affected],
    unaffected:now.files.map(f=>f.path).filter(p=>!affected.has(p))};
}

function audit(scope,plan,planHash,previous) {
  const edges=graph(scope,plan);
  const files=[], loaded=new Map();
  let remaining=20000;
  function load(path,source) {
    const {status,text,hash}=scope.read(path,source?['.json']:['.json','.md','.txt']);
    files.push({path,status,hash});
    if (status==='present') {
      const rows=records(path,text,source);
      remaining-=rows.size;
      check(remaining>=0,'too many records');
      loaded.set(path,rows);
    }
  }
  plan.sources.forEach(s=>load(s.path,true));
  plan.documents.forEach(d=>load(d.path,false));
  const snapshot={version:1,planHash,files};
  const changes=previous===undefined ? null : impact(snapshot,previous,edges);
  const {results,counts}=reconcile(plan,loaded);
  const consistent=files.every(f=>f.status==='present') && results.every(r=>r.status==='match');
  return {valid:consistent && (!changes || !changes.changed.length),consistent,
    semanticSupportVerified:false,snapshot,impact:changes,results,counts};
}

function main(args) {
  const [action,root,control,prior]=args;
  check((action==='find' && args.length===3) || (action==='run' && [3,4].includes(args.length)),
    'usage: audit find ROOT REQUEST.json | audit run ROOT PLAN.json [PREVIOUS.json]');
  const scope=readScope(root);
  const {text,hash}=scope.config(control);
  const config=parse(text);
  return action==='find' ? find(scope,config) :
    audit(scope,config,hash,prior===undefined ? undefined : parse(scope.config(prior).text));
}
module.exports={main};
if (require.main===module) {
  try {
    const report=main(process.argv.slice(2));
    console.log(JSON.stringify(report,null,2));
    process.exitCode=report.valid ? 0 : 1;
  } catch (e) {
    console.error('Invalid input: '+(e.audit ? e.message : 'check local files, access and numeric range'));
    process.exitCode=2;
  }
}
