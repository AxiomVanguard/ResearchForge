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
  const [root,file]=process.argv.slice(2);assert(root&&file,'usage: trace ROOT REGISTER');
  const claims=keyed(read(file).claims,'id','claims');assert(claims.size>0,'claims required');
  const checks=[];
  for(const c of claims.values()){
    assert(str(c.claim)&&['direct','conditional','derived','assumption','contradicted','unknown'].includes(c.status),'invalid claim '+c.id);
    const sources=arr(c.sources,'sources');
    assert(!['direct','conditional','derived'].includes(c.status)||sources.length>0,'supported claim requires source');
    for(const s of sources){
      assert(obj(s)&&str(s.locator),'source locator required');
      assert((str(s.path)?1:0)+(str(s.url)?1:0)===1,'provide exactly one path or url');
      if(s.url){assert(/^https?:\/\//i.test(s.url),'invalid URL');checks.push({claim:c.id,locator:s.locator,status:'unchecked-external'});continue;}
      if(s.sha256!==undefined)assert(typeof s.sha256==='string'&&/^[a-f0-9]{64}$/.test(s.sha256),'invalid hash');
      if(s.quote!==undefined)assert(str(s.quote),'quote must be nonempty');
      const p=safeFile(root,s.path), base={claim:c.id,path:s.path,locator:s.locator};
      if(!p){checks.push({...base,status:'missing'});continue;}
      assert(fs.statSync(p).size<=8*1024*1024,'plain-text source exceeds 8 MiB');
      const bytes=fs.readFileSync(p), hash=sha(bytes);
      if(s.sha256&&hash!==s.sha256){checks.push({...base,status:'hash-mismatch',actualSha256:hash});continue;}
      if(!s.quote){checks.push({...base,status:'unchecked-quote',actualSha256:hash});continue;}
      const text=new (require('util').TextDecoder)('utf-8',{fatal:true}).decode(bytes).replace(/\r\n/g,'\n');
      checks.push({...base,status:text.includes(s.quote.replace(/\r\n/g,'\n'))?'quote-found':'quote-missing',actualSha256:hash});
    }
    if(!sources.length)checks.push({claim:c.id,status:'unchecked-no-source'});
  }
  output({checks},checks.some(x=>['missing','hash-mismatch','quote-missing'].includes(x.status))?1:0);
});
