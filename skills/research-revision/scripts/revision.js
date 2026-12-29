'use strict';
const fs = require('fs');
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
function canonical(x){
  if(Array.isArray(x)) return '['+x.map(canonical).join(',')+']';
  if(obj(x)) return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}';
  return JSON.stringify(x);
}
function splitAnchor(item, id){
  const idx=id.indexOf('#');
  return {
    page: item && str(item.page) ? item.page : (idx>0 ? id.slice(0,idx) : null),
    object: item && str(item.object) ? item.object : (idx>0 ? id.slice(idx+1) : id)
  };
}
run(()=>{
  const [file]=process.argv.slice(2);assert(file,'usage: revision CONTRACT');const d=read(file);
  const before=keyed(d.before,'id','before'),after=keyed(d.after,'id','after'),allowed=keyed(d.allowed??[],'id','allowed');
  assert(before.size>0||after.size>0,'empty inventories');
  for(const x of [...before.values(),...after.values()])assert(str(x.kind)&&Object.prototype.hasOwnProperty.call(x,'value'),'kind/value required');
  for(const a of allowed.values())assert(['add','remove','change'].includes(a.operation)&&str(a.reason),'invalid allowed operation');
  const allowedPages=new Map();
  for(const ap of arr(d.allowedPages??[],'allowedPages')){
    assert(obj(ap)&&str(ap.page)&&str(ap.reason),'allowedPages requires page and reason');
    assert(!allowedPages.has(ap.page),'duplicate allowedPage: '+ap.page);
    const kinds=ap.kinds===undefined?null:new Set(arr(ap.kinds,'allowedPages.kinds').map(k=>{assert(str(k),'invalid kind');return k;}));
    const ops=ap.operations===undefined?new Set(['add','remove','change']):new Set(arr(ap.operations,'allowedPages.operations'));
    assert([...ops].every(op=>['add','remove','change'].includes(op)),'invalid page permission operation');
    allowedPages.set(ap.page,{kinds,ops,reason:ap.reason,used:false});
  }
  const protectedIds=new Set(arr(d.protectedIds??[],'protectedIds').map(x=>{assert(str(x),'invalid protectedId');return x;}));
  const changes=[],used=new Set();
  for(const id of new Set([...before.keys(),...after.keys()])){
    const b=before.get(id),a=after.get(id);
    const operation=!b?'add':!a?'remove':(b.kind!==a.kind||canonical(b.value)!==canonical(a.value)||splitAnchor(b,id).page!==splitAnchor(a,id).page||splitAnchor(b,id).object!==splitAnchor(a,id).object)?'change':null;
    if(!operation)continue;
    const refItem=a||b;
    const {page,object}=splitAnchor(refItem,id);
    const anchorChanged=b&&a&&(splitAnchor(b,id).page!==splitAnchor(a,id).page||splitAnchor(b,id).object!==splitAnchor(a,id).object);
    let permitted=false;
    if(!anchorChanged&&allowed.has(id)&&allowed.get(id).operation===operation&&!protectedIds.has(id)){
      permitted=true;used.add(id);
    }else if(!anchorChanged&&!protectedIds.has(id)&&page&&allowedPages.has(page)){
      const rule=allowedPages.get(page);
      if(rule.ops.has(operation)&&(rule.kinds===null||((!a||rule.kinds.has(a.kind))&&(!b||rule.kinds.has(b.kind))))){
        permitted=true;rule.used=true;
      }
    }
    const entry={id,operation,permitted};
    const detailed=!!page||d.allowedPages!==undefined||d.protectedIds!==undefined;
    if(detailed){if(page)entry.page=page;if(object)entry.object=object;entry.kind=refItem.kind;}
    if(!permitted&&detailed){
      entry.beforeValue=b?b.value:null;
      entry.afterValue=a?a.value:null;
    }
    changes.push(entry);
  }
  const unused=[...allowed.keys()].filter(id=>!used.has(id));
  for(const [p,rule] of allowedPages)if(!rule.used)unused.push('page:'+p);
  output({changes,unusedPermissions:unused,violations:changes.filter(c=>!c.permitted)},changes.some(c=>!c.permitted)?1:0);
});
