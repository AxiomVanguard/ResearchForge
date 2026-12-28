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
function compare(d) {
  const base=keyed(d.baseline,'key','baseline'), obs=keyed(d.observed,'key','observed');
  assert(base.size>0,'baseline required');
  for(const x of [...base.values(),...obs.values()])assert(Number.isFinite(x.value)&&str(x.unit)&&str(x.locator),'invalid value/unit/locator for '+x.key);
  const conversions=new Map();
  for(const c of arr(d.conversions===undefined?[]:d.conversions,'conversions')){
    assert(obj(c)&&str(c.from)&&str(c.to)&&c.from!==c.to&&Number.isFinite(c.scale)&&c.scale>0&&Number.isFinite(c.offset),'invalid conversion');
    const key=JSON.stringify([c.from,c.to]);assert(!conversions.has(key),'duplicate conversion');conversions.set(key,c);
  }
  const results=[];
  for(const [k,b] of base){
    const a=b.abs_tol===undefined?0:b.abs_tol,r=b.rel_tol===undefined?0:b.rel_tol;
    assert(Number.isFinite(a)&&a>=0&&Number.isFinite(r)&&r>=0,'invalid tolerance '+k);
    const o=obs.get(k);
    if(!o){results.push({key:k,status:'missing',baseline:b.locator});continue;}
    let actual=o.value;
    if(o.unit!==b.unit){
      const c=conversions.get(JSON.stringify([o.unit,b.unit]));
      if(!c){results.push({key:k,status:'incompatible-unit',expectedUnit:b.unit,actualUnit:o.unit});continue;}
      actual=actual*c.scale+c.offset;
    }
    const tolerance=Math.max(a,Math.abs(b.value)*r),difference=actual-b.value;
    assert(Number.isFinite(actual)&&Number.isFinite(difference)&&Number.isFinite(tolerance),'numeric overflow');
    results.push({key:k,status:Math.abs(difference)<=tolerance?'match':'mismatch',expected:b.value,actual,unit:b.unit,difference,tolerance,baseline:b.locator,observed:o.locator});
  }
  for(const [k,o] of obs)if(!base.has(k))results.push({key:k,status:'extra',observed:o.locator});
  return results;
}
module.exports = {compare};
if (require.main === module) run(()=>{
  const [file]=process.argv.slice(2);assert(file,'usage: compare RECORDS');
  const results=compare(read(file));
  output({results},results.some(x=>x.status!=='match')?1:0);
});
