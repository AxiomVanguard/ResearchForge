'use strict';
// The doctor reads only explicitly authorized, stationary regular files.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),os=require('os');
const {TextDecoder}=require('util');
const assert=(ok,msg)=>{if(!ok)throw Error(msg);};
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const label=x=>typeof x==='string'&&x.length>0&&x.length<=256&&x.trim()===x&&!/[\u0000-\u001f\u007f]/.test(x);
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const sensitive=/(?:^|[._ -])(?:secrets?|tokens?|passwd|passwords?|credentials?|private|privacy|id_rsa|id_ed25519|id_ecdsa|id_dsa|pem|pfx|api[-_]?key|bearer|cookies?|auth|keychain|personal|confidential|privkey|keyfile|keyring|ssn|login|sessions?|隐私|私人|密码|密钥|凭据|个人信息|ssh|env)(?:$|[._ -])/i;
const reserved=/^(?:con|prn|aux|nul|com[0-9]|lpt[0-9])(?:\.|$)/i;
function relative(p){
  assert(label(p)&&p.split('/').every(q=>q&&!/^[. ]|[. ]$|[\\:*?"<>|%~]/.test(q)&&!reserved.test(q)&&!sensitive.test(q)),'unsafe, hidden or sensitive relative path');
  return p;
}
function canonicalRoot(root){
  assert(typeof root==='string'&&root.trim()&&!/^[\\/]{2}/.test(root),'local root required');
  const base=path.resolve(root);
  assert(!/^[\\/]{2}/.test(base),'network root forbidden');
  let current=path.parse(base).root;
  for(const part of base.slice(current.length).split(path.sep).filter(Boolean)){
    current=path.join(current,part);
    const s=fs.lstatSync(current);
    assert(s.isDirectory()&&!s.isSymbolicLink(),'root must have ordinary directory ancestors');
  }
  return fs.realpathSync.native(base);
}
function openScope(root){
  const base=canonicalRoot(root),seen=new Set(),results=new Map();
  let budget=64*1024*1024;
  function read(name){
    relative(name);
    const key=name.normalize('NFC').toLowerCase();
    assert(!seen.has(key),'duplicate or case-colliding path');
    seen.add(key);
    let current=base,s;
    for(const [i,part] of name.split('/').entries()){
      current=path.join(current,part);
      try{s=fs.lstatSync(current,{bigint:true});}catch(e){if(e.code==='ENOENT'){const result={path:name,status:'missing'};results.set(name,result);return result;}throw e;}
      assert(!s.isSymbolicLink(),'links forbidden');
      assert(i===name.split('/').length-1?s.isFile()&&s.nlink===1n:s.isDirectory(),'expected unlinked regular file or directory');
    }
    assert(path.relative(base,fs.realpathSync.native(current)).split(path.sep).join('/')===name,'path alias or escape');
    const size=Number(s.size);
    assert(size<=16*1024*1024&&size<=budget,'input size budget exceeded');
    budget-=size;
    const fd=fs.openSync(current,fs.constants.O_RDONLY|(fs.constants.O_NOFOLLOW||0));
    try{
      const equal=()=>{const a=fs.fstatSync(fd,{bigint:true});assert(a.isFile()&&a.nlink===1n&&a.dev===s.dev&&a.ino===s.ino&&a.size===s.size&&a.mtimeNs===s.mtimeNs&&a.ctimeNs===s.ctimeNs,'input changed during snapshot');};
      equal();const bytes=Buffer.alloc(size);
      for(let n=0;n<size;){const got=fs.readSync(fd,bytes,n,size-n,null);assert(got>0,'short read');n+=got;}
      equal();
      const result={path:name,status:'present',bytes,sha256:hash(bytes)};
      results.set(name,result);return result;
    }finally{fs.closeSync(fd);}
  }
  return {read,results};
}
function parse(bytes){
  assert(Buffer.isBuffer(bytes)&&bytes.length<=8*1024*1024,'JSON control exceeds 8 MiB');
  const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
  const value=JSON.parse(text);
  // JSON.parse silently accepts duplicate properties. Reject ambiguity including escaped spellings.
  const tokens=/"(?:[^"\\]|\\.)*"|[{}]/g,stack=[];let token;
  while((token=tokens.exec(text))){
    if(token[0]==='{')stack.push(new Set());
    else if(token[0]==='}')stack.pop();
    else{
      let i=tokens.lastIndex;while(i<text.length&&/\s/.test(text[i]))i++;
      if(text[i]===':'){const set=stack[stack.length-1],key=JSON.parse(token[0]);assert(set&&!set.has(key),'duplicate JSON property');set.add(key);}
    }
  }
  return value;
}
// A fresh, private, bounded snapshot; tools get only reviewed input bytes. No user file writes.
function withStage(results,fn){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'researchforge-doctor-'));
  const dirs=new Set([root]),files=[];
  try{
    for(const v of results.values()){
      if(v.status!=='present')continue;
      const name=path.join(root,...v.path.split('/'));
      assert(name.startsWith(root+path.sep),'stage path escaped');
      let d=path.dirname(name);while(d!==root){dirs.add(d);d=path.dirname(d);}
      fs.mkdirSync(path.dirname(name),{recursive:true});
      files.push(name);fs.writeFileSync(name,v.bytes,{flag:'wx',mode:0o600});
    }
    return fn(root);
  }finally{
    for(const f of files.reverse())if(fs.existsSync(f))fs.unlinkSync(f);
    for(const d of [...dirs].sort((a,b)=>b.length-a.length))if(fs.existsSync(d))fs.rmdirSync(d);
  }
}
module.exports={assert,object,label,relative,openScope,parse,withStage};
