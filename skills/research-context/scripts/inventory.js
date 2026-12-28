'use strict';
const fs = require('fs');
const path = require('path');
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
const crypto = require('crypto');
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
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
    assert(i===parts.length-1 ? stat.isFile() : stat.isDirectory(),'not a regular file or directory: '+relative);
  }
  return current;
}
run(()=>{
  const [op,a,b]=process.argv.slice(2);
  assert(a && b,'usage: snapshot ROOT ALLOWLIST | diff OLD NEW');
  if(op==='snapshot'){
    const seen=new Set(), records=[];
    for(const relative of arr(read(b),'allowlist')){
      assert(str(relative),'invalid path');
      const key=relative.replace(/\\/g,'/');
      const uniq=process.platform==='win32'?key.toLowerCase():key;
      assert(!seen.has(uniq),'duplicate path: '+key); seen.add(uniq);
      const file=safeFile(a,key);
      if(!file){records.push({path:key,status:'missing'});continue;}
      const before=fs.statSync(file);
      const hash=crypto.createHash('sha256');
      const fd=fs.openSync(file,'r');
      try {const buffer=Buffer.alloc(65536);let n;while((n=fs.readSync(fd,buffer,0,buffer.length,null))>0)hash.update(buffer.subarray(0,n));}finally{fs.closeSync(fd);}
      const after=fs.statSync(file);
      assert(before.size===after.size&&before.mtimeMs===after.mtimeMs,'file changed while hashing: '+key);
      records.push({path:key,status:'present',bytes:after.size,sha256:hash.digest('hex')});
    }
    output({version:1,files:records.sort((a,b)=>a.path.localeCompare(b.path))});
  } else if(op==='diff'){
    function validate(p){
      const d=read(p);assert(d.version===1,'unsupported snapshot version');
      const m=keyed(d.files,'path','snapshot');
      for(const x of m.values())assert(x.status==='missing'||(x.status==='present'&&/^[a-f0-9]{64}$/.test(x.sha256)&&Number.isSafeInteger(x.bytes)&&x.bytes>=0),'invalid snapshot entry');
      return m;
    }
    const old=validate(a), now=validate(b);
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
  } else throw new Error('unknown operation');
});
