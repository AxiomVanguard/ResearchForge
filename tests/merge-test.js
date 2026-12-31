'use strict';
const fs=require('fs'),path=require('path'),os=require('os'),assert=require('assert'),cp=require('child_process');
const cli=path.join(__dirname,'..','toolbox.js'),root=fs.mkdtempSync(path.join(os.tmpdir(),'rf-merge-'));
const f=n=>path.join(root,n),w=(n,d)=>fs.writeFileSync(f(n),JSON.stringify(d));
function invoke(code,...args){const p=cp.spawnSync(process.execPath,[cli,...args],{encoding:'utf8'});assert.strictEqual(p.status,code,p.stderr||p.stdout);return code===2?null:JSON.parse(p.stdout);}
let count=0;function test(n,fn){fn();console.log('PASS merge '+(++count)+' '+n);}
try{
  test('context equality and mismatched condition/source',()=>{
    const row={key:'sensor',value:12,unit:'ms',locator:'note',context:{modelVersion:'r1',loadCase:'warm',signConvention:'positive',dataType:'simulation'}};
    w('check.json',{baseline:[row],observed:[row],strictContext:true});assert(invoke(0,'check',f('check.json')).groups.length===1);
    w('check.json',{baseline:[row],observed:[{...row,context:{...row.context,loadCase:'cold'}}]});assert.strictEqual(invoke(1,'check',f('check.json')).results[0].status,'context-mismatch');
    w('check.json',{baseline:[row],observed:[{...row,context:{...row.context,dataType:'measured'}}]});assert.strictEqual(invoke(1,'check',f('check.json')).results[0].status,'source-type-conflict');
    w('check.json',{baseline:[row],observed:[{...row,context:{loadCase:'warm'}}]});assert(invoke(1,'check',f('check.json')).results[0].contextMismatches.length>0);
  });
  test('source labels, blank rows and suspected known-value conflict',()=>{
    const schema={columns:[{name:'id',type:'string',required:true},{name:'reading',type:'number',required:false},{name:'source',type:'string',required:true}],provenance:{sourceColumn:'source',specimenColumn:'id',measuredColumns:['reading'],knownRecords:[{column:'reading',value:7.125,actualSource:'simulation',abs_tol:0.01,specimen:'a'}]}};
    w('schema.json',schema);fs.writeFileSync(f('data.csv'),'id,reading,source\nb,,blank-form\nc,4,measured\n');const r=invoke(0,'data','prepare',f('data.csv'),f('schema.json'));assert.strictEqual(r.provenance.measuredSampleCount,1);assert.strictEqual(r.provenance.blankRows,1);
    fs.writeFileSync(f('data.csv'),'id,reading,source\na,7.125,measured\n');assert(invoke(1,'data','prepare',f('data.csv'),f('schema.json')).issues.some(x=>x.issue==='source-conflict'));
    schema.provenance.knownRecords[0].abs_tol=-1;w('schema.json',schema);invoke(2,'data','prepare',f('data.csv'),f('schema.json'));
  });
  test('distinct specimen IDs and repeated readings',()=>{
    const cfg={specimenField:'id',stepField:'step',groupField:'group',phaseField:'phase',loadField:'value',claimedSampleSize:2};
    w('steps.json',cfg);fs.writeFileSync(f('steps.csv'),'id,step,group,phase,value\na,0,z,zero,0\na,1,z,loading,2\na,1,z,loading,2\na,2,z,unloading,1\nb,1,y,loading,2\n');
    const r=invoke(0,'design','steps',f('steps.json'),f('steps.csv'));assert.deepStrictEqual([r.distinctSpecimenIds,r.nonZeroLoadingPoints,r.zeroBaselinePoints,r.unloadingPoints,r.repeatReadings],[2,2,1,1,1]);assert(!r.independenceVerified);
    cfg.claimedSampleSize=5;w('steps.json',cfg);assert(invoke(1,'design','steps',f('steps.json'),f('steps.csv')).issues.length);
    fs.writeFileSync(f('steps.csv'),'id,step,group,phase,value\nb,1,y,loading,2,extra\n');invoke(2,'design','steps',f('steps.json'),f('steps.csv'));
  });
  test('declared dependency graph and cycle rejection',()=>{
    const g={version:1,nodes:[{id:'a',path:'a.txt',kind:'data',locator:'row1'},{id:'b',path:'b.txt',kind:'figure',locator:'panel1'},{id:'c',path:'c.txt',kind:'note',locator:'p1'}],edges:[{from:'a',to:'b',action:'replot',items:['panel1']}]};
    for(const n of ['a.txt','b.txt','c.txt'])fs.writeFileSync(f(n),'synthetic');
    w('g.json',g);w('baseline.json',invoke(0,'context','capture-graph',root,f('g.json')));
    assert.strictEqual(invoke(0,'context','impact',root,f('g.json'),f('baseline.json')).recheckRequired,false);
    fs.appendFileSync(f('a.txt'),' change');const r=invoke(0,'context','impact',root,f('g.json'),f('baseline.json'));assert.deepStrictEqual(r.affectedDownstream.map(x=>x.id),['b']);assert.strictEqual(r.unaffectedNodesCount,1);
    g.edges.push({from:'a',to:'c',action:'recheck'});w('g.json',g);invoke(2,'context','impact',root,f('g.json'),f('baseline.json'));g.edges.push({from:'b',to:'a',action:'recheck'});w('g.json',g);invoke(2,'context','capture-graph',root,f('g.json'));
  });
  test('revision page allowance cannot bypass protected object',()=>{
    const a={id:'slide1#caption',page:'slide1',object:'caption',kind:'text',value:'first'};
    const b={id:'slide2#caption',page:'slide2',object:'caption',kind:'text',value:'second'};
    const allowedPages=[{page:'slide1',reason:'requested',kinds:['text'],operations:['change']}];
    w('contract.json',{before:[a,b],after:[{...a,value:'new'},b],allowedPages});assert.strictEqual(invoke(0,'revision',f('contract.json')).violations.length,0);
    w('contract.json',{before:[a,b],after:[{...a,value:'new'},{...b,value:'bad'}],allowedPages});assert.strictEqual(invoke(1,'revision',f('contract.json')).violations[0].page,'slide2');
    w('contract.json',{before:[a,b],after:[{...a,value:'new'},b],allowedPages,protectedIds:[a.id]});assert(invoke(1,'revision',f('contract.json')).violations.length);
    w('contract.json',{before:[a,b],after:[a,{...b,page:'slide1',value:'bad'}],allowedPages});assert(invoke(1,'revision',f('contract.json')).violations.length);
  });
  test('repeat handoff checks, decision-only change and missing evidence',()=>{
    const files=['decision.txt','result.txt'];
    w('files.json',files);
    fs.writeFileSync(f('decision.txt'),'Compare A and B at 20 C');
    fs.writeFileSync(f('result.txt'),'A 14 ms, B 16 ms');
    const capture=()=>invoke(0,'context','snapshot',root,f('files.json'));
    const baseline=capture();
    w('saved.json',baseline);
    const compare=()=>{
      w('candidate.json',capture());
      return invoke(0,'context','diff',f('saved.json'),f('candidate.json'));
    };
    const before=files.map(n=>fs.statSync(f(n)).mtimeMs);
    for(let i=0;i<2;i++){
      assert.deepStrictEqual(compare(),{added:[],removed:[],changed:[],unchanged:files,missing:[]});
    }
    assert.deepStrictEqual(files.map(n=>fs.statSync(f(n)).mtimeMs),before);
    fs.writeFileSync(f('decision.txt'),'Restrict the report to A at 20 C');
    const change=compare();
    assert.deepStrictEqual(change.changed,['decision.txt']);
    assert.deepStrictEqual(change.unchanged,['result.txt']);
    const reviewed=capture();
    w('saved.json',reviewed);
    assert.deepStrictEqual(compare().changed,[]);
    fs.unlinkSync(f('result.txt'));
    assert.deepStrictEqual(compare().missing,['result.txt']);
    assert.deepStrictEqual(JSON.parse(fs.readFileSync(f('saved.json'),'utf8')),reviewed);
  });
  test('note-only edit must be used and preserve same-slide manual text',()=>{
    const note={id:'slide3#note',kind:'text',value:'Trial A'};
    const body={id:'slide3#body',kind:'text',value:'Trial A at 20 C'};
    const allowed=[{id:note.id,operation:'change',reason:'Expand the note only'}];
    function check(after,code){
      w('notes.json',{before:[note,body],after,allowed,protectedIds:[body.id]});
      return invoke(code,'revision',f('notes.json'));
    }
    const revised={...note,value:'Trial A took 14 ms at 20 C.'};
    assert.deepStrictEqual(check([note,body],0).unusedPermissions,[note.id]);
    const result=check([revised,body],0);
    assert.deepStrictEqual(result.unusedPermissions,[]);
    assert.deepStrictEqual(result.changes.map(x=>x.id),[note.id]);
    assert.deepStrictEqual(check([revised,{...body,value:'Trial A'}],1).violations.map(x=>x.id),[body.id]);
    assert.strictEqual(check([revised],1).violations[0].operation,'remove');
  });
  console.log(count+' merge groups passed');
}finally{for(const n of fs.readdirSync(root))fs.unlinkSync(f(n));fs.rmdirSync(root);}
