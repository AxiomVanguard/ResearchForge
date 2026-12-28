'use strict';
const fs=require('fs'),path=require('path'),os=require('os'),assert=require('assert'),cp=require('child_process');
const root=path.resolve(__dirname,'..'),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'forge-toolbox-test-'));
const fixture=name=>path.join(root,'examples','toolbox',name);
let passed=0;
const test=(name,f)=>{f();passed++;console.log('PASS '+name);};
const write=(name,data)=>{const p=path.join(tmp,name);fs.writeFileSync(p,typeof data==='string'?data:JSON.stringify(data));return p;};
function cli(args,code=0,raw=false){
  const r=cp.spawnSync(process.execPath,[path.join(root,'toolbox.js'),...args],{encoding:'utf8',maxBuffer:8*1024*1024});
  assert.strictEqual(r.status,code,r.stderr+'\n'+r.stdout);
  return code===2?null:raw?r.stdout:JSON.parse(r.stdout);
}
const schema=JSON.parse(fs.readFileSync(fixture('schema.json'),'utf8'));
const fields=['sample','replicate','group','load','response'];
try{
  for(const name of ['research-literature','research-data','research-analysis','research-reproduce'])test(name+' metadata and standalone helper',()=>{
    const folder=path.join(root,'skills',name),body=fs.readFileSync(path.join(folder,'SKILL.md'),'utf8');
    assert(body.startsWith('---\nname: '+name+'\ndescription: '));
    assert(fs.readFileSync(path.join(folder,'agents','openai.yaml'),'utf8').includes('$'+name));
    for(const m of body.matchAll(/\[[^\]]+\]\((references\/[^)]+)\)/g))assert(fs.statSync(path.join(folder,m[1])).isFile());
    const file=fs.readdirSync(path.join(folder,'scripts')).find(x=>x.endsWith('.js'));
    assert.strictEqual(cp.spawnSync(process.execPath,[path.join(folder,'scripts',file)],{encoding:'utf8'}).status,2);
  });
  test('local bibliography search and exact key resolution',()=>{
    assert.strictEqual(cli(['literature','search',fixture('bibliography.json'),'instrument calibration']).matches[0].id,'synthetic-calibration');
    const r=cli(['literature','audit',fixture('bibliography.json'),write('bad-cites.json',['oops'])],1);
    assert(r.findings.some(x=>x.issue==='unresolved-citation'));assert.strictEqual(r.metadataVerified,false);
    assert.strictEqual(cli(['literature','search',fixture('bibliography.json'),'unrelated']).matches.length,0);
  });
  test('DOI normalization reveals metadata conflicts without claiming verification',()=>{
    const f=write('refs.json',[{id:'r1',title:'First',DOI:'https://doi.org/10.1234/Example'},{id:'r2',title:'Different',doi:'doi:10.1234/example'}]);
    assert(cli(['literature','audit',f],1).findings.some(x=>x.issue==='conflicting-doi-title'));
    cli(['literature','audit',write('duplicate.json',[{id:'same',title:'A'},{id:'same',title:'B'}])],2);
    cli(['literature','audit',write('bad-doi.json',[{id:'r1',title:'A',doi:'not-a-doi'}])],2);
  });
  test('CSV handles BOM, CRLF, escaped quotes, embedded newline and declared trimming',()=>{
    const d=JSON.parse(JSON.stringify(schema));d.columns[2].trim=true;
    const input=write('quoted.csv','\uFEFF'+fields.join(',')+'\r\n" A ""quoted"" ",1," two\nlines ",1e1,2.5\r\n');
    const result=cli(['data','prepare',input,write('trim.json',d)]);
    assert.strictEqual(result.rows[0].sample,' A "quoted" ');
    assert.strictEqual(result.rows[0].group,'two\nlines');
    assert.strictEqual(result.rows[0].load,10);
  });
  test('data validates missing tokens, ranges, duplicate keys and ragged records without partial rows',()=>{
    const input=write('broken.csv',fields.join(',')+'\nA,1,g,10,2\nA,1,g,10,NA\nB,2,g,-1,3\nC,2,g,5\n');
    const r=cli(['data','prepare',input,fixture('schema.json')],1);
    for(const issue of ['duplicate-key','missing-value','invalid-value','ragged-record'])assert(r.issues.some(x=>x.issue===issue),issue);
    assert(!r.rows);
    assert.strictEqual(cli(['data','profile',fixture('measurements.csv'),fixture('schema.json')]).sourceRecords,6);
  });
  test('CSV rejects malformed quotes and duplicate headers; optional missing remains null',()=>{
    cli(['data','profile',write('unterminated.csv',fields.join(',')+'\n"A,1,g,1,2\n'),fixture('schema.json')],2);
    cli(['data','profile',write('closed.csv',fields.join(',')+'\n"A"x,1,g,1,2\n'),fixture('schema.json')],2);
    cli(['data','profile',write('dup-header.csv','sample,sample\na,b\n'),fixture('schema.json')],2);
    const d=JSON.parse(JSON.stringify(schema));d.columns[4].required=false;d.delimiter='\t';
    const r=cli(['data','prepare',write('missing.tsv',fields.join('\t')+'\nA\t1\tg\t10\tNA\n'),write('optional.json',d)]);
    assert.strictEqual(r.rows[0].response,null);
  });
  test('descriptive statistics distinguish missing, sample SD, single and empty groups',()=>{
    const r=cli(['analysis','summary',write('measures.json',[{g:'A',v:1},{g:'A',v:3},{g:'A',v:null},{g:'B',v:2},{g:'C',v:null}]),'v','g']);
    assert.strictEqual(r.groups[0].mean,2);assert.strictEqual(r.groups[0].sampleSD,Math.sqrt(2));assert.strictEqual(r.groups[0].missing,1);
    assert.strictEqual(r.groups[1].sampleSD,null);assert.strictEqual(r.groups[2].mean,null);
    cli(['analysis','summary',write('non-number.json',[{v:'2'}]),'v'],2);
    const e=cli(['analysis','summary',write('empty.json',[]),'v']);assert.strictEqual(e.groups[0].count,0);
  });
  test('OAT checks isolate parameters and avoid zero-baseline percentages',()=>{
    const r=cli(['analysis','sensitivity',fixture('sensitivity.json')]);assert.strictEqual(r.results[0].localSlope,0.2);assert.strictEqual(r.results[0].normalizedSensitivity,1);
    const d={responseUnit:'s',baseline:{parameters:{a:0,b:2},response:0},cases:[{id:'one',parameters:{a:2,b:2},response:4}]};
    const z=cli(['analysis','sensitivity',write('zero.json',d)]).results[0];assert.strictEqual(z.normalizedSensitivity,null);assert.strictEqual(z.responsePercent,null);assert.strictEqual(z.localSlope,2);
    d.cases[0].parameters.b=3;cli(['analysis','sensitivity',write('multi.json',d)],2);
  });
  test('plot escapes XML and rejects nonfinite/missing data',()=>{
    const f=write('points.json',[{x:1,y:2},{x:1,y:3}]);
    const svg=cli(['analysis','plot',f,'x','y','x < &','y "units"'],0,true);
    assert(svg.includes('x &lt; &amp;')&&svg.includes('y &quot;units&quot;'));assert.strictEqual((svg.match(/<circle /g)||[]).length,2);
    cli(['analysis','plot',write('missing-points.json',[{x:1,y:null}]),'x','y','x','y'],2);
  });
  test('manifest detects changes, missing and previously absent artifacts',()=>{
    const f=write('artifact.txt','baseline');
    const plan={runId:'r1',command:['do-not-execute'],environment:{version:'test'},files:[{path:'artifact.txt',role:'input'},{path:'absent.txt',role:'output'}]};
    const m=cli(['reproduce','capture',tmp,write('plan.json',plan)],1);
    assert.strictEqual(m.executionVerified,false);const manifest=write('manifest.json',m);
    let r=cli(['reproduce','verify',tmp,manifest],1);assert.deepStrictEqual(r.results.map(x=>x.status),['match','missing']);
    fs.writeFileSync(f,'changed');write('absent.txt','new');
    r=cli(['reproduce','verify',tmp,manifest],1);assert.deepStrictEqual(r.results.map(x=>x.status),['changed','not-in-baseline']);
    fs.unlinkSync(f);r=cli(['reproduce','verify',tmp,manifest],1);assert.strictEqual(r.results[0].status,'missing');
  });
  test('manifest rejects traversal, absolute paths and case-colliding records',()=>{
    const plan={runId:'r1',command:['ignored'],environment:{},files:[{path:'../secret',role:'input'}]};
    cli(['reproduce','capture',tmp,write('escape.json',plan)],2);
    plan.files[0].path='C:/data';cli(['reproduce','capture',tmp,write('absolute.json',plan)],2);
    plan.files=[{path:'A.txt',role:'input'},{path:'a.txt',role:'output'}];cli(['reproduce','capture',tmp,write('case.json',plan)],2);
  });
  test('integrated synthetic workflow validates all ten tools',()=>{
    const r=cli(['demo']);assert.strictEqual(r.passed,18);assert(r.results.some(x=>x.expectedExit===1));
  });
  console.log('All '+passed+' toolbox test groups passed.');
}finally{for(const f of fs.readdirSync(tmp))fs.unlinkSync(path.join(tmp,f));fs.rmdirSync(tmp);}
