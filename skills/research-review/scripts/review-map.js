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
  const [file]=process.argv.slice(2);assert(file,'usage: review-map MAP');const d=read(file);
  const questions=keyed(d.questions,'id','questions'), methods=keyed(d.methods,'id','methods'), evidence=keyed(d.evidence,'id','evidence'), validations=keyed(d.validations,'id','validations'), claims=keyed(d.claims,'id','claims');
  assert(questions.size&&claims.size,'questions and claims required');
  for(const x of questions.values())assert(str(x.text),'question text required');
  for(const x of [...methods.values(),...evidence.values(),...validations.values()])assert(str(x.locator),'locator required: '+x.id);
  for(const v of validations.values()){
    assert(['passed','failed','pending','not-applicable'].includes(v.status),'invalid validation status');
    assert(v.status!=='not-applicable'||str(v.reason),'not-applicable needs reason');
  }
  const findings=[], addressed=new Set();
  for(const c of claims.values()){
    assert(str(c.text),'claim text required');
    const flag=(issue,ref)=>findings.push({claim:c.id,issue,ref});
    if(!questions.has(c.question))flag('missing-question',c.question);else addressed.add(c.question);
    if(!str(c.analysis))flag('missing-analysis');
    for(const [field,map] of [['methods',methods],['evidence',evidence],['validation',validations]]){
      const links=arr(c[field],field+' for '+c.id);
      if(!links.length)flag('empty-'+field);
      assert(links.every(str)&&new Set(links).size===links.length,'invalid/duplicate link');
      for(const id of links){
        if(!map.has(id))flag('dangling-'+field,id);
        else if(field==='validation'&&['failed','pending'].includes(map.get(id).status))flag('validation-'+map.get(id).status,id);
      }
    }
  }
  for(const id of questions.keys()) if(!addressed.has(id)) findings.push({issue:'question-without-claim',ref:id});
  output({findings,structurallyComplete:findings.length===0},findings.length?1:0);
});
