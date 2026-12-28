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
function canonical(x){
  if(Array.isArray(x)) return '['+x.map(canonical).join(',')+']';
  if(obj(x)) return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}';
  return JSON.stringify(x);
}
run(()=>{
  const [file]=process.argv.slice(2);assert(file,'usage: revision CONTRACT');const d=read(file);
  const before=keyed(d.before,'id','before'),after=keyed(d.after,'id','after'),allowed=keyed(d.allowed,'id','allowed');
  assert(before.size>0||after.size>0,'empty inventories');
  for(const x of [...before.values(),...after.values()])assert(str(x.kind)&&Object.prototype.hasOwnProperty.call(x,'value'),'kind/value required');
  for(const a of allowed.values())assert(['add','remove','change'].includes(a.operation)&&str(a.reason),'invalid allowed operation');
  const changes=[],used=new Set();
  for(const id of new Set([...before.keys(),...after.keys()])){
    const b=before.get(id),a=after.get(id);
    const operation=!b?'add':!a?'remove':(b.kind!==a.kind||canonical(b.value)!==canonical(a.value))?'change':null;
    if(!operation)continue;
    const permitted=allowed.has(id)&&allowed.get(id).operation===operation;
    if(permitted)used.add(id);
    changes.push({id,operation,permitted});
  }
  const unused=[...allowed.keys()].filter(id=>!used.has(id));
  output({changes,unusedPermissions:unused,violations:changes.filter(c=>!c.permitted)},changes.some(c=>!c.permitted)?1:0);
});
