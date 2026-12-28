'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const assert=(ok,msg)=>{if(!ok)throw Error(msg);};
const str=x=>typeof x==='string'&&x.trim().length>0;
const read=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));
const out=x=>console.log(JSON.stringify(x,null,2));
function validatePath(p){
  assert(str(p)&&!p.includes('\\')&&!p.includes(':')&&!p.startsWith('/')&&!p.includes('\0'),'path must be a portable relative path: '+p);
  const parts=p.split('/');
  assert(parts.every(x=>str(x)&&x!=='.'&&x!=='..'&&!x.endsWith('.')&&!x.endsWith(' ')),'invalid path: '+p);
  // No hidden directory scanning; user must declare each artifact explicitly.
}
function safeFile(root,relative){
  validatePath(relative);
  let cur=root;
  for(const part of relative.split('/')){
    cur=path.join(cur,part);
    let s;try{s=fs.lstatSync(cur);}catch(e){if(e.code==='ENOENT')return null;throw e;}
    assert(!s.isSymbolicLink(),'symlinks not allowed: '+relative);
    if(cur!==path.join(root,relative))assert(s.isDirectory(),'not a directory: '+cur);
    else assert(s.isFile(),'not a regular file: '+relative);
  }
  const resolved=fs.realpathSync(cur),rel=path.relative(root,resolved);
  assert(rel&&!rel.startsWith('..'+path.sep)&&rel!=='..'&&!path.isAbsolute(rel),'path escapes root');
  return resolved;
}
function hash(file){
  const before=fs.statSync(file), h=crypto.createHash('sha256'),buf=Buffer.alloc(65536),fd=fs.openSync(file,'r');
  try{let n;while((n=fs.readSync(fd,buf,0,buf.length,null))>0)h.update(buf.subarray(0,n));}
  finally{fs.closeSync(fd);}
  const after=fs.statSync(file);
  assert(before.size===after.size&&before.mtimeMs===after.mtimeMs,'file changed while hashing: '+file);
  return {bytes:after.size,sha256:h.digest('hex')};
}
function plan(d){
  assert(d&&str(d.runId)&&Array.isArray(d.command)&&d.command.length&&d.command.every(str),'runId and declared command array required');
  assert(d.environment&&typeof d.environment==='object'&&!Array.isArray(d.environment)&&Object.entries(d.environment).every(([k,v])=>str(k)&&str(v)),'environment must be a manually declared string map');
  assert(Array.isArray(d.files)&&d.files.length,'files required');
  const seen=new Set();
  for(const f of d.files){
    assert(f&&['input','output','code','config'].includes(f.role),'invalid file role');
    validatePath(f.path);
    const key=f.path.toLowerCase();assert(!seen.has(key),'duplicate or case-colliding path: '+f.path);seen.add(key);
  }
}
try{
  const [op,rootArg,file,...extra]=process.argv.slice(2);
  assert(['capture','verify'].includes(op)&&rootArg&&file&&!extra.length,'usage: reproduce capture|verify ROOT PLAN_OR_MANIFEST');
  const root=fs.realpathSync(rootArg),d=read(file);assert(fs.statSync(root).isDirectory(),'root must be directory');plan(d);
  if(op==='capture'){
    const files=d.files.map(f=>{const p=safeFile(root,f.path);return p?{path:f.path,role:f.role,status:'present',...hash(p)}:{path:f.path,role:f.role,status:'missing'};});
    const complete=files.every(r=>r.status==='present');
    out({version:1,runId:d.runId,command:d.command,environment:d.environment,executionVerified:false,complete,files});process.exitCode=complete?0:1;
  }else{
    assert(d.version===1,'unsupported manifest version');
    const results=d.files.map(f=>{
      assert(f.status==='missing'||(f.status==='present'&&Number.isSafeInteger(f.bytes)&&f.bytes>=0&&typeof f.sha256==='string'&&/^[a-f0-9]{64}$/.test(f.sha256)),'invalid recorded hash: '+f.path);
      const p=safeFile(root,f.path);
      if(!p)return {path:f.path,role:f.role,status:'missing'};
      const actual=hash(p);
      return {path:f.path,role:f.role,status:f.status==='missing'?'not-in-baseline':f.sha256===actual.sha256&&f.bytes===actual.bytes?'match':'changed',...actual};
    });
    const unchanged=results.every(r=>r.status==='match');
    out({runId:d.runId,unchanged,executionVerified:false,results});process.exitCode=unchanged?0:1;
  }
}catch(e){console.error('Invalid input: '+e.message);process.exitCode=2;}
