'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const read = p => JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
const assert = (ok, message) => { if (!ok) throw new Error(message); };
const str = x => typeof x === 'string' && x.trim().length > 0;
const arr = (x, label) => { assert(Array.isArray(x), label + ' must be an array'); return x; };
const obj = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const keyed = (items, key, label) => {
  const m = new Map();
  for (const x of arr(items,label)) {
    assert(obj(x) && str(x[key]), label + ': invalid ' + key);
    assert(!m.has(x[key]), label + ': duplicate ' + x[key]);
    m.set(x[key],x);
  }
  return m;
};
const output = (x, code=0) => { console.log(JSON.stringify(x,null,2)); process.exitCode=code; };
function run(fn) {
  try { fn(); } catch (e) { console.error('Invalid input: ' + e.message); process.exitCode=2; }
}
function safeFile(root, relative) {
  assert(str(relative) && !path.isAbsolute(relative) && !/^[A-Za-z]:/.test(relative), 'relative path required');
  const parts=relative.replace(/\\/g,'/').split('/');
  assert(parts.every(p=>p && p!=='.' && p!=='..' && !p.includes(':')), 'invalid relative path: '+relative);
  let current=fs.realpathSync(root);
  assert(fs.statSync(current).isDirectory(),'root must be a directory');
  for(let i=0;i<parts.length;i++){
    current=path.join(current,parts[i]);
    let stat;
    try { stat=fs.lstatSync(current); } catch(e) { if(e.code==='ENOENT') return null; throw e; }
    assert(!stat.isSymbolicLink(),'symlinks not allowed: '+relative);
    assert(i===parts.length-1 ? stat.isFile() && stat.nlink===1 : stat.isDirectory(),'not a regular file or directory: '+relative);
  }
  return current;
}
function hashFileStable(file, keyLabel) {
  const before=fs.statSync(file);
  const hash=crypto.createHash('sha256');
  const fd=fs.openSync(file,'r');
  try {
    const buffer=Buffer.alloc(65536);
    let n;
    while((n=fs.readSync(fd,buffer,0,buffer.length,null))>0) hash.update(buffer.subarray(0,n));
  } finally { fs.closeSync(fd); }
  const after=fs.statSync(file);
  assert(before.size===after.size&&before.mtimeMs===after.mtimeMs,'file changed while hashing: '+keyLabel);
  return {status:'present', bytes:after.size, sha256:hash.digest('hex')};
}
function snapshotPaths(root, paths) {
  const seen=new Set(), records=[];
  for(const relative of arr(paths,'allowlist')){
    assert(str(relative),'invalid path');
    const key=relative.replace(/\\/g,'/');
    const uniq=process.platform==='win32'?key.toLowerCase():key;
    assert(!seen.has(uniq),'duplicate path: '+key); seen.add(uniq);
    const file=safeFile(root,key);
    if(!file){records.push({path:key,status:'missing'});continue;}
    records.push({path:key, ...hashFileStable(file, key)});
  }
  return {version:1, files:records.sort((a,b)=>a.path.localeCompare(b.path))};
}
function validateSnapshot(p) {
  const d=read(p); assert(d.version===1,'unsupported snapshot version');
  const m=keyed(d.files,'path','snapshot');
  for(const x of m.values()) assert(x.status==='missing'||(x.status==='present'&&/^[a-f0-9]{64}$/.test(x.sha256)&&Number.isSafeInteger(x.bytes)&&x.bytes>=0),'invalid snapshot entry');
  return m;
}
function validateGraph(g) {
  assert(obj(g)&&g.version===1,'graph version 1 required');
  const nodes=keyed(g.nodes,'id','nodes');
  assert(nodes.size>0,'nodes required');
  const uniquePaths=new Map();
  for(const n of nodes.values()){
    assert(str(n.path)&&str(n.kind)&&str(n.locator),'node requires path, kind and locator: '+n.id);
    const normP=n.path.replace(/\\/g,'/');
    n._normPath=normP;
    const pk=process.platform==='win32'?normP.toLowerCase():normP;
    if(!uniquePaths.has(pk)) uniquePaths.set(pk, normP);
  }
  const adj=new Map();
  for(const id of nodes.keys()) adj.set(id, []);
  for(const e of arr(g.edges,'edges')){
    assert(obj(e)&&str(e.from)&&str(e.to)&&e.from!==e.to,'invalid edge');
    assert(nodes.has(e.from)&&nodes.has(e.to),'edge references unknown node: '+e.from+' -> '+e.to);
    assert(['recompute','replot','recheck','regenerate'].includes(e.action),'invalid edge action: '+e.action);
    const items=arr(e.items??[],'edge.items');
    assert(items.every(str),'edge.items must be strings');
    adj.get(e.from).push({to:e.to, action:e.action, items});
  }
  const active=new Set(), done=new Set();
  function visit(id){assert(!active.has(id),'cyclic graph');if(done.has(id))return;active.add(id);for(const e of adj.get(id))visit(e.to);active.delete(id);done.add(id);}
  for(const id of nodes.keys())visit(id);
  return {nodes, adj, paths:[...uniquePaths.values()]};
}
run(()=>{
  const [op,a,b,c,...rest]=process.argv.slice(2);
  assert(rest.length===0,'unexpected extra arguments');
  if(op==='snapshot'){
    assert(a && b && !c,'usage: snapshot ROOT ALLOWLIST');
    output(snapshotPaths(a, read(b)));
  } else if(op==='diff'){
    assert(a && b && !c,'usage: diff OLD NEW');
    const old=validateSnapshot(a), now=validateSnapshot(b);
    const result={added:[],removed:[],changed:[],unchanged:[],missing:[]};
    for(const [k,r] of now){
      if(r.status==='missing') result.missing.push(k);
      const p=old.get(k);
      if(!p)result.added.push(k);
      else if(r.status===p.status&&r.sha256===p.sha256&&r.bytes===p.bytes)result.unchanged.push(k);
      else result.changed.push(k);
    }
    for(const k of old.keys()) if(!now.has(k))result.removed.push(k);
    output(result);
  } else if(op==='capture-graph'){
    assert(a && b && !c,'usage: capture-graph ROOT GRAPH');
    const graph=read(b),graphHash=crypto.createHash('sha256').update(JSON.stringify(graph)).digest('hex');
    const {paths}=validateGraph(graph);
    output({...snapshotPaths(a, paths),graphHash});
  } else if(op==='impact'){
    assert(a && b && c,'usage: impact ROOT GRAPH BASELINE_SNAPSHOT');
    const graph=read(b),graphHash=crypto.createHash('sha256').update(JSON.stringify(graph)).digest('hex');
    assert(read(c).graphHash===graphHash,'baseline graph differs; capture a reviewed baseline');
    const {nodes, adj, paths}=validateGraph(graph);
    const baseMap=validateSnapshot(c);
    const baseByKey=new Map();
    for(const [p,rec] of baseMap) baseByKey.set(process.platform==='win32'?p.toLowerCase():p, rec);
    const curSnap=snapshotPaths(a, paths);
    const changedFiles=[], missingFiles=[];
    const changedPathKeys=new Set();
    for(const rec of curSnap.files){
      const pk=process.platform==='win32'?rec.path.toLowerCase():rec.path;
      const prev=baseByKey.get(pk);
      if(rec.status==='missing') missingFiles.push(rec.path);
      if(!prev || prev.status!==rec.status || prev.sha256!==rec.sha256 || prev.bytes!==rec.bytes){
        changedFiles.push(rec.path);
        changedPathKeys.add(pk);
      }
    }
    const directIds=[];
    for(const [id,n] of nodes){
      const pk=process.platform==='win32'?n._normPath.toLowerCase():n._normPath;
      if(changedPathKeys.has(pk)||missingFiles.some(p=>(process.platform==='win32'?p.toLowerCase():p)===pk)) directIds.push(id);
    }
    // BFS downstream impact propagation
    const queue=[...directIds], visited=new Set(directIds);
    const impactMap=new Map();
    while(queue.length){
      const cur=queue.shift();
      for(const edge of adj.get(cur)){
        if(!impactMap.has(edge.to)){
          const tn=nodes.get(edge.to);
          impactMap.set(edge.to,{
            id:tn.id,
            path:tn._normPath,
            kind:tn.kind,
            locator:tn.locator,
            actions:new Set(),
            items:new Set(),
            triggeredBy:new Set()
          });
        }
        const entry=impactMap.get(edge.to);
        entry.actions.add(edge.action);
        for(const it of edge.items) entry.items.add(it);
        entry.triggeredBy.add(cur);
        if(!visited.has(edge.to)){
          visited.add(edge.to);
          queue.push(edge.to);
        }
      }
    }
    const affected=[...impactMap.values()].map(e=>({
      id:e.id,
      path:e.path,
      kind:e.kind,
      locator:e.locator,
      actions:[...e.actions],
      items:[...e.items],
      triggeredBy:[...e.triggeredBy]
    }));
    const unaffectedCount = nodes.size - new Set([...directIds, ...impactMap.keys()]).size;
    output({
      changedFiles,
      missingFiles,
      recomputeRequired: affected.some(x=>x.actions.includes('recompute')||x.actions.includes('replot')||x.actions.includes('regenerate')),
      recheckRequired: affected.length > 0 || changedFiles.length > 0 || missingFiles.length > 0,
      directlyChangedNodes: directIds,
      affectedDownstream: affected,
      unaffectedNodesCount: unaffectedCount
    });
  } else throw new Error('usage: snapshot ROOT ALLOWLIST | diff OLD NEW | capture-graph ROOT GRAPH | impact ROOT GRAPH BASELINE_SNAPSHOT');
});
