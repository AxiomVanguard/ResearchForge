'use strict';
const fs = require('fs');
const assert = (ok,msg) => { if (!ok) throw new Error(msg); };
const str = x => typeof x === 'string' && x.trim().length > 0;
const obj = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const read = f => JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));
function parseCsv(text, sep) {
  text=text.replace(/^\uFEFF/,'');
  const rows=[]; let row=[], cell='', state='start';
  function field(){row.push(cell);cell='';state='start';}
  function line(){field();rows.push(row);row=[];}
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(state==='quoted'){
      if(c==='"'){if(text[i+1]==='"'){cell+='"';i++;} else state='closed';}else cell+=c;
    }else if(c===sep){field();}
    else if(c==='\r'||c==='\n'){if(c==='\r'&&text[i+1]==='\n')i++;line();}
    else if(state==='closed')throw Error('unexpected character after closing quote at offset '+i);
    else if(c==='"'){assert(state==='start','unexpected quote at offset '+i);state='quoted';}
    else {state='unquoted';cell+=c;}
  }
  assert(state!=='quoted','unterminated quoted field');
  if(row.length||cell.length||state!=='start')line();
  assert(rows.length,'empty CSV');
  return rows;
}
const SOURCE_ALIASES = new Map([
  ['simulation','simulation'],['模拟','simulation'],['有限元','simulation'],
  ['rehearsal','rehearsal'],['数值演练','rehearsal'],['演练','rehearsal'],
  ['planned','planned'],['试验计划','planned'],['计划','planned'],
  ['blank-form','blank-form'],['现场空表','blank-form'],['空表','blank-form'],
  ['measured','measured'],['实测','measured'],['实测结果','measured']
]);
function validIsoDate(value){const m=/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T ].*)?$/.exec(value);if(!m)return false;const y=+m[1],mo=+m[2],d=+m[3];if(y<1000||mo<1||mo>12||d<1)return false;const days=[31,((y%4===0&&y%100!==0)||y%400===0)?29:28,31,30,31,30,31,31,30,31,30,31];return d<=days[mo-1];}
function normSource(v){
  assert(str(v),'source type must be nonempty text');
  const t=v.trim();
  const m=SOURCE_ALIASES.get(t.toLowerCase())||SOURCE_ALIASES.get(t);
  assert(m,'unsupported source type: '+v);
  return m;
}
const numberPattern=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
function run(){
  const [op,file,schemaFile,...extra]=process.argv.slice(2);
  assert(['profile','prepare'].includes(op)&&file&&schemaFile&&!extra.length,'usage: data profile|prepare CSV SCHEMA');
  const schema=read(schemaFile);
  assert(schema&&Array.isArray(schema.columns)&&schema.columns.length,'schema.columns required');
  const sep=schema.delimiter??',';
  assert([',','\t',';'].includes(sep),'delimiter must be comma, tab or semicolon');
  const keys=schema.key??[];
  assert(Array.isArray(keys)&&keys.every(str)&&new Set(keys).size===keys.length,'invalid key');
  const missing=schema.missingTokens??[''];
  assert(Array.isArray(missing)&&missing.every(x=>typeof x==='string'),'invalid missingTokens');
  const fields=new Map();
  for(const c of schema.columns){
    assert(c&&str(c.name)&&['number','integer','string','boolean'].includes(c.type)&&typeof c.required==='boolean','invalid column definition');
    assert(!fields.has(c.name),'duplicate schema column: '+c.name);
    assert(c.trim===undefined||typeof c.trim==='boolean','invalid trim');
    if(c.min!==undefined||c.max!==undefined){
      assert(['number','integer'].includes(c.type),'range valid only for numeric columns');
      assert((c.min===undefined||Number.isFinite(c.min))&&(c.max===undefined||Number.isFinite(c.max))&&(c.min===undefined||c.max===undefined||c.min<=c.max),'invalid range');
    }
    assert(c.unit===undefined||str(c.unit),'invalid unit');
    fields.set(c.name,c);
  }
  assert(keys.every(k=>fields.has(k)&&fields.get(k).required),'key columns must be declared and required');

  const prov=schema.provenance;
  let provCfg=null;
  if(prov!==undefined){
    assert(!fields.has('_provenance'),'reserved provenance output column');
    assert(obj(prov),'provenance must be an object');
    const declared=prov.declaredSource!==undefined?normSource(prov.declaredSource):null;
    assert(declared!==null||str(prov.sourceColumn),'provenance requires declaredSource or sourceColumn');
    const srcCol=prov.sourceColumn??null;
    if(srcCol!==null)assert(fields.has(srcCol),'unknown provenance.sourceColumn: '+srcCol);
    const specCol=prov.specimenColumn??null;
    if(specCol!==null)assert(fields.has(specCol),'unknown provenance.specimenColumn: '+specCol);
    const dateCol=prov.dateColumn??null;
    if(dateCol!==null)assert(fields.has(dateCol),'unknown provenance.dateColumn: '+dateCol);
    assert(prov.requireDateForMeasured!==true||dateCol!==null,'measured-date check requires dateColumn');
    const measCols=prov.measuredColumns??[];
    assert(Array.isArray(measCols)&&measCols.every(m=>fields.has(m)),'invalid provenance.measuredColumns');
    const dateRx=prov.datePattern!==undefined?new RegExp(prov.datePattern):/^\d{4}[-/.]\d{1,2}[-/.]\d{1,2}/;
    const rehearsalRx=prov.rehearsalTokenPattern!==undefined?new RegExp(prov.rehearsalTokenPattern):null;
    const known=(prov.knownRecords??[]).map(kr=>{
      assert(obj(kr)&&str(kr.actualSource)&&str(kr.column)&&fields.has(kr.column)&&Number.isFinite(kr.value),'invalid provenance.knownRecords item');
      assert(kr.abs_tol===undefined||(Number.isFinite(kr.abs_tol)&&kr.abs_tol>=0),'invalid known-record tolerance');
      assert(kr.specimen===undefined||kr.specimen===null||specCol!==null,'specimen-specific record requires specimenColumn');
      return {column:kr.column,value:kr.value,tol:kr.abs_tol??0,actualSource:normSource(kr.actualSource),specimen:kr.specimen??null,locator:kr.locator??null};
    });
    provCfg={declared,srcCol,specCol,dateCol,measCols,requireDate:prov.requireDateForMeasured===true,rejectBlankAsMeasured:prov.rejectBlankAsMeasured!==false,dateRx,rehearsalRx,known,customDatePattern:prov.datePattern!==undefined};
  }

  const bytes=fs.readFileSync(file);
  assert(bytes.length<=32*1024*1024,'CSV exceeds 32 MiB limit');
  const text=new (require('util').TextDecoder)('utf-8',{fatal:true}).decode(bytes);
  const [headers,...rows]=parseCsv(text,sep);
  assert(headers.every(str)&&new Set(headers).size===headers.length,'empty or duplicate CSV header');
  const issues=[], stats=[], data=[], seen=new Map();
  for(const name of headers) if(!fields.has(name))issues.push({issue:'undeclared-column',column:name});
  for(const [name,c] of fields){
    if(!headers.includes(name))issues.push({issue:'missing-column',column:name});
    stats.push({name,type:c.type,unit:c.unit??null,missing:0,invalid:0,valid:0,min:null,max:null});
  }
  const ix=new Map(headers.map((h,i)=>[h,i]));
  const provStats={blankRows:0,measuredRows:0,simulationRows:0,rehearsalRows:0,plannedRows:0,measuredSpecimens:new Set()};
  for(let i=0;i<rows.length;i++){
    const row=rows[i], rec=Object.create(null), n=i+2; // logical record, not physical line
    if(row.length!==headers.length){issues.push({issue:'ragged-record',record:n,expected:headers.length,actual:row.length});continue;}
    let j=0;
    for(const [name,c] of fields){
      const s=stats[j++], raw=ix.has(name)?row[ix.get(name)]:null, val=raw===null?null:c.trim?raw.trim():raw;
      if(val===null||missing.includes(val)){s.missing++;rec[name]=null;if(c.required)issues.push({issue:'missing-value',record:n,column:name});continue;}
      let parsed=val, ok=true;
      if(c.type==='number'||c.type==='integer'){parsed=Number(val);ok=numberPattern.test(val)&&Number.isFinite(parsed)&&(c.type!=='integer'||Number.isSafeInteger(parsed));if(ok&&(c.min!==undefined&&parsed<c.min||c.max!==undefined&&parsed>c.max))ok=false;}
      else if(c.type==='boolean'){ok=['true','false'].includes(val);parsed=val==='true';}
      if(!ok){s.invalid++;rec[name]=null;issues.push({issue:'invalid-value',record:n,column:name});continue;}
      s.valid++;rec[name]=parsed;
      if(typeof parsed==='number'){s.min=s.min===null?parsed:Math.min(s.min,parsed);s.max=s.max===null?parsed:Math.max(s.max,parsed);}
    }
    if(keys.length&&keys.every(k=>rec[k]!==null)){
      const key=JSON.stringify(keys.map(k=>rec[k]));
      if(seen.has(key))issues.push({issue:'duplicate-key',record:n,firstRecord:seen.get(key)});else seen.set(key,n);
    }
    if(provCfg){
      const isBlank=provCfg.measCols.length>0&&provCfg.measCols.every(m=>rec[m]===null);
      let rowSrc=provCfg.declared;
      if(provCfg.srcCol&&rec[provCfg.srcCol]!==null){
        try{rowSrc=normSource(String(rec[provCfg.srcCol]));}catch(_){issues.push({issue:'invalid-source-type',record:n,value:rec[provCfg.srcCol]});rowSrc=null;}
      }
      if(!isBlank&&rowSrc===null)issues.push({issue:'missing-source-type',record:n});
      if(isBlank){
        provStats.blankRows++;
        if(rowSrc==='measured'&&provCfg.rejectBlankAsMeasured)issues.push({issue:'blank-form-claimed-as-measured',record:n});
      }else if(rowSrc==='measured'){
        const beforeIssues=issues.length;
        if(provCfg.requireDate&&provCfg.dateCol){
          const dv=rec[provCfg.dateCol];
          if(dv===null||!provCfg.dateRx.test(String(dv))||(!provCfg.customDatePattern&&!validIsoDate(String(dv))))issues.push({issue:'missing-or-invalid-measured-date',record:n,column:provCfg.dateCol,value:dv});
        }
        if(provCfg.rehearsalRx&&provCfg.dateCol&&rec[provCfg.dateCol]!==null&&provCfg.rehearsalRx.test(String(rec[provCfg.dateCol]))){
          issues.push({issue:'rehearsal-claimed-as-measured',record:n,column:provCfg.dateCol,value:rec[provCfg.dateCol]});
        }
        let conflicted=false;
        for(const kr of provCfg.known){
          if(kr.actualSource==='measured')continue;
          if(kr.specimen!==null&&provCfg.specCol&&rec[provCfg.specCol]!==kr.specimen)continue;
          const v=rec[kr.column];
          if(typeof v==='number'&&Math.abs(v-kr.value)<=kr.tol){
            conflicted=true;
            issues.push({issue:'source-conflict',record:n,column:kr.column,value:v,claimedSource:'measured',actualSource:kr.actualSource,locator:kr.locator});
          }
        }
        if(!conflicted&&issues.length===beforeIssues&&!issues.some(x=>x.record===n)){
          provStats.measuredRows++;
          if(provCfg.specCol&&rec[provCfg.specCol]!==null)provStats.measuredSpecimens.add(String(rec[provCfg.specCol]));
        }
      }else if(rowSrc==='simulation')provStats.simulationRows++;
      else if(rowSrc==='rehearsal')provStats.rehearsalRows++;
      else if(rowSrc==='planned'||rowSrc==='blank-form')provStats.plannedRows++;
      if(rowSrc)rec._provenance=isBlank?'blank-form':rowSrc;
    }
    data.push(rec);
  }
  const result={sourceRecords:rows.length,columns:stats,issues,valid:issues.length===0};
  if(provCfg){
    result.provenance={
      blankRows:provStats.blankRows,
      measuredRows:provStats.measuredRows,
      measuredSampleCount:provStats.measuredSpecimens.size,
      simulationRows:provStats.simulationRows,
      rehearsalRows:provStats.rehearsalRows,
      plannedRows:provStats.plannedRows
    };
  }
  // No partial cleaned dataset on failure; original data never changed.
  if(op==='prepare'&&result.valid)result.rows=data;
  console.log(JSON.stringify(result,null,2));process.exitCode=result.valid?0:1;
}
try{run();}catch(e){console.error('Invalid input: '+e.message);process.exitCode=2;}
