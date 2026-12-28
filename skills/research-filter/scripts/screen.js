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
run(()=>{
  const [file]=process.argv.slice(2);assert(file,'usage: screen REGISTER');
  const d=read(file), gates=keyed(d.gates,'id','gates'), candidates=keyed(d.candidates,'id','candidates');
  assert(gates.size>0&&candidates.size>0,'gates and candidates required');
  assert([...gates.values()].some(g=>g.hard===true),'at least one hard gate required');
  for(const g of gates.values())assert(typeof g.hard==='boolean','hard must be boolean');
  const results=[];
  for(const c of candidates.values()){
    const checks=keyed(c.checks,'gate','checks of '+c.id);
    for(const [k,v] of checks){
      assert(gates.has(k),'unknown gate '+k);
      assert(['pass','fail','unknown'].includes(v.status)&&str(v.reason),'invalid status/reason');
      const ev=arr(v.evidence,'evidence');assert(ev.every(str),'invalid evidence locator');
      assert(v.status==='unknown'||ev.length>0,'pass/fail requires evidence');
    }
    const hardFail=[],hardUnknown=[],softFail=[],softUnknown=[];
    for(const g of gates.values()){
      const s=checks.has(g.id)?checks.get(g.id).status:'unknown';
      if(s==='fail')(g.hard?hardFail:softFail).push(g.id);
      if(s==='unknown')(g.hard?hardUnknown:softUnknown).push(g.id);
    }
    results.push({id:c.id,status:hardFail.length?'rejected':hardUnknown.length?'blocked':'eligible',hardFail,hardUnknown,softFail,softUnknown});
  }
  output({results},results.some(r=>r.status==='eligible')?0:1);
});
