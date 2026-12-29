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
const CONTEXT_FIELDS = ['chapter', 'modelVersion', 'loadCase', 'point', 'signConvention', 'dataType'];
const DATA_TYPE_ALIASES = new Map([
  ['simulation', 'simulation'], ['模拟', 'simulation'], ['有限元', 'simulation'],
  ['rehearsal', 'rehearsal'], ['数值演练', 'rehearsal'], ['演练', 'rehearsal'],
  ['planned', 'planned'], ['试验计划', 'planned'], ['计划', 'planned'],
  ['blank-form', 'blank-form'], ['现场空表', 'blank-form'], ['空表', 'blank-form'],
  ['measured', 'measured'], ['实测', 'measured'], ['实测结果', 'measured'],
  ['derived', 'derived'], ['推算', 'derived'], ['公式计算', 'derived'],
  ['literature', 'literature'], ['文献', 'literature']
]);
function normalizeDataType(v, keyLabel) {
  assert(str(v), 'invalid dataType for ' + keyLabel);
  const t = v.trim();
  const mapped = DATA_TYPE_ALIASES.get(t.toLowerCase()) || DATA_TYPE_ALIASES.get(t);
  assert(mapped, 'unsupported dataType "' + v + '" for ' + keyLabel);
  return mapped;
}
function extractContext(rec, label) {
  const src = rec.context !== undefined ? (assert(obj(rec.context), 'context must be an object for ' + label), rec.context) : rec;
  const ctx = Object.create(null);
  let hasAny = false;
  for (const f of CONTEXT_FIELDS) {
    if(src!==rec && src[f]!==undefined && rec[f]!==undefined) assert(src[f]===rec[f], 'conflicting '+f+' declarations for '+label);
    const raw = src[f] !== undefined ? src[f] : rec[f];
    if (raw === undefined) continue;
    assert(str(raw) && !/^(unknown|unspecified|n\/?a|tbd|未知|未注明)$/i.test(raw.trim()), 'invalid or unknown ' + f + ' for ' + label);
    ctx[f] = f === 'dataType' ? normalizeDataType(raw, label) : raw.trim();
    hasAny = true;
  }
  return hasAny ? ctx : null;
}
function groupLabel(ctx) {
  if (!ctx) return 'ungrouped';
  return [ctx.chapter, ctx.modelVersion, ctx.loadCase].filter(Boolean).join(' | ') || 'ungrouped';
}
const output = (x, code=0) => { console.log(JSON.stringify(x,null,2)); process.exitCode=code; };
function run(fn) {
  try { fn(); } catch (e) { console.error('Invalid input: ' + e.message); process.exitCode=2; }
}
function comparePayload(d) {
  const base=keyed(d.baseline,'key','baseline'), obs=keyed(d.observed,'key','observed');
  assert(base.size>0,'baseline required');
  const strictContext = d.strictContext === true;
  const baseCtx = new Map(), obsCtx = new Map();
  let anyContext = false;
  for(const x of base.values()){
    assert(Number.isFinite(x.value)&&str(x.unit)&&str(x.locator),'invalid value/unit/locator for '+x.key);
    const c = extractContext(x, 'baseline:'+x.key);
    if (strictContext) assert(c && str(c.loadCase), 'strictContext requires context.loadCase on baseline '+x.key);
    if (c) { baseCtx.set(x.key, c); anyContext = true; }
  }
  for(const x of obs.values()){
    assert(Number.isFinite(x.value)&&str(x.unit)&&str(x.locator),'invalid value/unit/locator for '+x.key);
    const c = extractContext(x, 'observed:'+x.key);
    if (c) { obsCtx.set(x.key, c); anyContext = true; }
  }
  const conversions=new Map();
  for(const c of arr(d.conversions===undefined?[]:d.conversions,'conversions')){
    assert(obj(c)&&str(c.from)&&str(c.to)&&c.from!==c.to&&Number.isFinite(c.scale)&&c.scale>0&&Number.isFinite(c.offset),'invalid conversion');
    const key=JSON.stringify([c.from,c.to]);assert(!conversions.has(key),'duplicate conversion');conversions.set(key,c);
  }
  const results=[], groupMap=new Map();
  const bumpGroup = (gName, status) => {
    if (!groupMap.has(gName)) groupMap.set(gName, {group:gName, total:0, matched:0, issues:0});
    const g = groupMap.get(gName);
    g.total++;
    if (status === 'match') g.matched++; else g.issues++;
  };
  for(const [k,b] of base){
    const a=b.abs_tol===undefined?0:b.abs_tol,r=b.rel_tol===undefined?0:b.rel_tol;
    assert(Number.isFinite(a)&&a>=0&&Number.isFinite(r)&&r>=0,'invalid tolerance '+k);
    const bc = baseCtx.get(k) || null;
    const gName = groupLabel(bc);
    const o=obs.get(k);
    if(!o){results.push({key:k,status:'missing',baseline:b.locator,...(bc?{group:gName}:{})});bumpGroup(gName,'missing');continue;}
    let actual=o.value;
    if(o.unit!==b.unit){
      const c=conversions.get(JSON.stringify([o.unit,b.unit]));
      if(!c){results.push({key:k,status:'incompatible-unit',expectedUnit:b.unit,actualUnit:o.unit});bumpGroup(gName,'incompatible-unit');continue;}
      actual=actual*c.scale+c.offset;
    }
    const tolerance=Math.max(a,Math.abs(b.value)*r),difference=actual-b.value;
    assert(Number.isFinite(actual)&&Number.isFinite(difference)&&Number.isFinite(tolerance),'numeric overflow');
    const valueMatches = Math.abs(difference) <= tolerance;
    const oc = obsCtx.get(k) || null;
    const contextDiffs = [];
    let sourceConflict = null;
    if (bc) {
      for (const f of CONTEXT_FIELDS) {
        if (bc[f] === undefined) continue;
        const ov = oc ? oc[f] : undefined;
        if (ov === undefined) {
          contextDiffs.push({field:f, expected:bc[f], actual:null});
        } else if (ov !== bc[f]) {
          if (f === 'dataType') sourceConflict = {expectedDataType:bc.dataType, actualDataType:ov};
          contextDiffs.push({field:f, expected:bc[f], actual:ov});
        }
      }
    }
    let status = valueMatches ? 'match' : 'mismatch';
    if (sourceConflict) status = 'source-type-conflict';
    else if (contextDiffs.length) status = valueMatches ? 'context-mismatch' : 'mismatch';
    const entry = {key:k,status,expected:b.value,actual,unit:b.unit,difference,tolerance,baseline:b.locator,observed:o.locator};
    if (bc || oc) entry.group = gName;
    if (sourceConflict) Object.assign(entry, sourceConflict);
    if (contextDiffs.length) entry.contextMismatches = contextDiffs;
    results.push(entry);
    bumpGroup(gName, status);
  }
  for(const [k,o] of obs)if(!base.has(k)){
    const oc = obsCtx.get(k) || null;
    const gName = groupLabel(oc);
    results.push({key:k,status:'extra',observed:o.locator,...(oc?{group:gName}:{})});
    bumpGroup(gName,'extra');
  }
  const payload = anyContext ? {results, groups:[...groupMap.values()]} : {results};
  return payload;
}
module.exports = {compare: d => comparePayload(d).results, comparePayload};
if(require.main===module) run(()=>{
  const [file]=process.argv.slice(2);assert(file,'usage: compare RECORDS');
  const payload=comparePayload(read(file));
  output(payload,payload.results.some(x=>x.status!=='match')?1:0);
});
