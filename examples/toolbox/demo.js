'use strict';
const fs=require('fs'),path=require('path'),os=require('os'),cp=require('child_process'),assert=require('assert');
const source=__dirname,repo=path.resolve(__dirname,'../..'),args=process.argv.slice(2);
let dir,temp=false;
const results=[];
try{
  assert(args.length<=1,'usage: toolbox.js demo [NEW_OUTPUT_DIRECTORY]');
  if(args[0]){dir=path.resolve(args[0]);fs.mkdirSync(dir);}else{dir=fs.mkdtempSync(path.join(os.tmpdir(),'researchforge-demo-'));temp=true;}
  const p=x=>path.join(dir,x);
  const save=(x,d)=>fs.writeFileSync(p(x),typeof d==='string'?d:JSON.stringify(d,null,2)+'\n');
  const fixtures=['measurements.csv','schema.json','bibliography.json','citations.json','sensitivity.json','protocol.txt'];
  for(const file of fixtures)fs.copyFileSync(path.join(source,file),p(file),fs.constants.COPYFILE_EXCL);
  // Preserve the exact executable code and fixture bytes used by the example.
  const codeFiles=['toolbox.js','examples/toolbox/demo.js',...fixtures.map(f=>'examples/toolbox/'+f)];
  for(const name of fs.readdirSync(path.join(repo,'skills'))){
    const scripts=path.join(repo,'skills',name,'scripts');
    if(fs.existsSync(scripts))for(const file of fs.readdirSync(scripts))if(file.endsWith('.js'))codeFiles.push('skills/'+name+'/scripts/'+file);
  }
  for(const file of codeFiles){const target=p('code/'+file);fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(path.join(repo,file),target,fs.constants.COPYFILE_EXCL);}
  const cli=p('code/toolbox.js');
  function run(label,expected,argv,file,raw=false){
    const r=cp.spawnSync(process.execPath,[cli,...argv],{encoding:'utf8',maxBuffer:8*1024*1024});
    assert.strictEqual(r.status,expected,label+': '+r.stderr+'\n'+r.stdout);
    const value=raw?r.stdout:JSON.parse(r.stdout);
    if(file)save(file,value);
    results.push({step:label,exitCode:r.status,expectedExit:expected,artifact:file||null});
    return value;
  }
  run('literature citation reconciliation',0,['literature','audit',p('bibliography.json'),p('citations.json')],'bibliography-audit.json');
  save('bad-citations.json',['synthetic-protocol','missing-key']);
  const bib=run('missing citation detection',1,['literature','audit',p('bibliography.json'),p('bad-citations.json')],'missing-citation.json');
  assert(bib.findings.some(x=>x.issue==='unresolved-citation'));
  const prepared=run('typed data preparation',0,['data','prepare',p('measurements.csv'),p('schema.json')],'prepared.json');
  assert.strictEqual(prepared.rows.length,6);
  save('bad-data.csv',fs.readFileSync(p('measurements.csv'),'utf8')+'C1,1,control,10,broken\n');
  const invalid=run('duplicate sample and invalid number detection',1,['data','prepare',p('bad-data.csv'),p('schema.json')],'bad-data-report.json');
  assert(invalid.issues.some(x=>x.issue==='duplicate-key')&&invalid.issues.some(x=>x.issue==='invalid-value')&&!invalid.rows);
  const summary=run('grouped descriptive statistics',0,['analysis','summary',p('prepared.json'),'response','group'],'summary.json');
  const control=summary.groups.find(x=>x.group==='control'),treatment=summary.groups.find(x=>x.group==='treatment');
  assert(Math.abs(control.mean-2)<1e-12&&Math.abs(treatment.mean-3)<1e-12&&Math.abs(control.sampleSD-0.2)<1e-12);
  const svg=run('labeled scatter figure',0,['analysis','plot',p('prepared.json'),'load','response','Load (N)','Response (mm)'],'scatter.svg',true);
  assert.strictEqual((svg.match(/<circle /g)||[]).length,6);
  const sensitivity=run('isolated parameter sensitivity',0,['analysis','sensitivity',p('sensitivity.json')],'sensitivity-report.json');
  assert.strictEqual(sensitivity.results[0].normalizedSensitivity,1);
  save('trace.json',{claims:[{id:'protocol-1',claim:'Response unit is mm',status:'direct',sources:[{path:'protocol.txt',locator:'line 1',quote:'Response is measured in millimetres and load in newtons.'}]}]});
  run('source passage check',0,['trace',dir,p('trace.json')],'trace-report.json');
  const comparison={baseline:[{key:'treatment-mean',value:treatment.mean,unit:'mm',locator:'summary.json groups.treatment',abs_tol:0.00001}],observed:[{key:'treatment-mean',value:2.9,unit:'mm',locator:'draft, Table 1'}]};
  save('comparison.json',comparison);
  run('stale manuscript value detection',1,['check',p('comparison.json')],'stale-draft.json');
  comparison.observed[0].value=treatment.mean;save('comparison-fixed.json',comparison);
  run('corrected manuscript value check',0,['check',p('comparison-fixed.json')],'corrected-draft.json');
  save('review.json',{questions:[{id:'q1',text:'Compare mean response under two load conditions'}],methods:[{id:'m1',locator:'summary command'}],evidence:[{id:'e1',locator:'prepared.json'}],validations:[{id:'v1',locator:'independent experimental validation',status:'pending'}],claims:[{id:'c1',text:'The synthetic treatment mean exceeds control',question:'q1',methods:['m1'],evidence:['e1'],validation:['v1'],analysis:'Descriptive comparison only'}]});
  run('pending independent validation detection',1,['review',p('review.json')],'review-report.json');
  save('revision.json',{before:[{id:'response-unit',kind:'text',value:'mm'},{id:'summary-note',kind:'text',value:'old wording'}],after:[{id:'response-unit',kind:'text',value:'mm'},{id:'summary-note',kind:'text',value:'descriptive comparison only'}],allowed:[{id:'summary-note',operation:'change',reason:'clarify description'}]});
  run('protected unit preservation',0,['revision',p('revision.json')],'revision-report.json');
  save('filter.json',{gates:[{id:'data',hard:true},{id:'validation',hard:true}],candidates:[{id:'descriptive',checks:[{gate:'data',status:'pass',reason:'six typed synthetic rows',evidence:['prepared.json']},{gate:'validation',status:'pass',reason:'arithmetic checked',evidence:['summary.json']}]},{id:'generalized-claim',checks:[{gate:'data',status:'pass',reason:'synthetic rows only',evidence:['prepared.json']},{gate:'validation',status:'unknown',reason:'independent validation absent',evidence:[]}]}]});
  run('research scope screening',0,['filter',p('filter.json')],'screening.json');
  save('allowlist.json',['measurements.csv','schema.json','summary.json']);
  run('project context snapshot',0,['context','snapshot',dir,p('allowlist.json')],'inventory.json');
  save('plan.json',{runId:'synthetic-displacement-demo',command:['node','code/toolbox.js','demo'],environment:{node:process.version,description:'synthetic fixture, no external experiments'},files:[{path:'measurements.csv',role:'input'},{path:'schema.json',role:'config'},...codeFiles.map(f=>({path:'code/'+f,role:f.startsWith('examples/toolbox/')&&!f.endsWith('.js')?'input':'code'})),{path:'summary.json',role:'output'},{path:'scatter.svg',role:'output'}]});
  run('run manifest capture',0,['reproduce','capture',dir,p('plan.json')],'manifest.json');
  run('manifest baseline verification',0,['reproduce','verify',dir,p('manifest.json')],'verify-report.json');
  const original=fs.readFileSync(p('summary.json'));
  fs.appendFileSync(p('summary.json'),'\n');
  run('artifact drift detection',1,['reproduce','verify',dir,p('manifest.json')],'drift-report.json');
  fs.writeFileSync(p('summary.json'),original);
  run('restored manifest verification',0,['reproduce','verify',dir,p('manifest.json')],'restored-report.json');
  console.log(JSON.stringify({synthetic:true,passed:results.length,results,outputDirectory:temp?null:dir,note:'Expected nonzero findings demonstrate detection, not a failed demo. This is not an AI behavior or scientific-validity benchmark.'},null,2));
}catch(e){console.error(e.message);process.exitCode=2;}
finally{if(temp&&dir){function removeTree(d){for(const f of fs.readdirSync(d)){const x=path.join(d,f);if(fs.lstatSync(x).isDirectory())removeTree(x);else fs.unlinkSync(x);}fs.rmdirSync(d);}removeTree(dir);}}
