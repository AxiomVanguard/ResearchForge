'use strict';
const fs = require('fs');
const assert = (ok,msg) => { if (!ok) throw new Error(msg); };
const str = x => typeof x === 'string' && x.trim().length > 0;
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
    data.push(rec);
  }
  const result={sourceRecords:rows.length,columns:stats,issues,valid:issues.length===0};
  // No partial cleaned dataset on failure; original data never changed.
  if(op==='prepare'&&result.valid)result.rows=data;
  console.log(JSON.stringify(result,null,2));process.exitCode=result.valid?0:1;
}
try{run();}catch(e){console.error('Invalid input: '+e.message);process.exitCode=2;}
